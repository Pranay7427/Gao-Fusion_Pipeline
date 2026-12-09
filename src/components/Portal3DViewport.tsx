import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useTelemetry } from '../engine/telemetryStore';
import {
  buildPortalScene,
  type BuiltPortalScene,
} from '../scene/portalSceneBuilder';
import type { AntennaId, CameraPreset } from '../types/telemetry';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  isometric: { pos: [-3.9, 3.3, 4.9], target: [0.55, 1.0, 0.0] },
  portal: { pos: [0.0, 1.55, 4.4], target: [0.0, 1.1, 0.0] },
  rack: { pos: [1.1, 2.2, 4.2], target: [2.05, 1.05, -0.1] },
  top: { pos: [0.5, 7.6, 1.8], target: [0.65, 0.4, 0.0] },
};

interface SceneLabelSpec {
  id: string;
  text: string;
  accent: 'blue' | 'emerald' | 'amber' | 'slate';
  worldPos: [number, number, number];
  trackCart?: boolean;
}

const SCENE_LABELS: SceneLabelSpec[] = [
  {
    id: 'rfid-reader',
    text: 'RFID Reader',
    accent: 'blue',
    worldPos: [-1.72, 1.72, 0.04],
  },
  {
    id: 'ant-p1',
    text: 'Antenna P1',
    accent: 'blue',
    worldPos: [-1.02, 2.26, 0.1],
  },
  {
    id: 'ant-p2',
    text: 'Antenna P2',
    accent: 'blue',
    worldPos: [1.02, 2.26, 0.1],
  },
  {
    id: 'ant-p3',
    text: 'Antenna P3',
    accent: 'blue',
    worldPos: [-1.06, 1.15, 0.12],
  },
  {
    id: 'ant-p4',
    text: 'Antenna P4',
    accent: 'blue',
    worldPos: [1.06, 1.15, 0.12],
  },
  {
    id: 'ble-anchor',
    text: 'BLE Anchor',
    accent: 'amber',
    worldPos: [1.28, 1.74, 0.18],
  },
  {
    id: 'ir-sensors',
    text: 'IR Sensors',
    accent: 'emerald',
    worldPos: [-1.06, 0.72, 0.42],
  },
  {
    id: 'cart-tags',
    text: 'BLE + RFID',
    accent: 'blue',
    worldPos: [0.0, 0.98, 0.0],
    trackCart: true,
  },
  {
    id: 'rack-static',
    text: 'RFID Rack (Static)',
    accent: 'slate',
    worldPos: [2.88, 2.22, -0.15],
  },
];

// Pre-allocated vectors outside animation loop (zero GC)
const _targetCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _toteWorldPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Portal3DViewport: React.FC = () => {
  const {
    totes,
    controls,
    kinematicsRef,
    stepSimulation,
    selectTote,
    selectAntenna,
  } = useTelemetry();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [contextLost, setContextLost] = useState(false);

  const controlsStateRef = useRef(controls);
  controlsStateRef.current = controls;

  const totesRef = useRef(totes);
  totesRef.current = totes;

  const stepSimRef = useRef(stepSimulation);
  stepSimRef.current = stepSimulation;

  const selectToteRef = useRef(selectTote);
  selectToteRef.current = selectTote;

  const selectAntennaRef = useRef(selectAntenna);
  selectAntennaRef.current = selectAntenna;

  const activePresetTransitionRef = useRef<CameraPreset | null>(null);

  useEffect(() => {
    activePresetTransitionRef.current = controls.cameraPreset;
  }, [controls.cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let viewWidth = Math.max(container.clientWidth, 320);
    let viewHeight = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EBF0F6');
    scene.fog = new THREE.Fog('#EBF0F6', 13, 32);

    const camera = new THREE.PerspectiveCamera(
      42,
      viewWidth / viewHeight,
      0.1,
      80
    );
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(viewWidth, viewHeight, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced 3-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xe0ecff, 0xcbd5e1, 0.9);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.55);
    keyLight.position.set(-5.5, 9.5, 6.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    rimLight.position.set(6, 5, -6);
    scene.add(rimLight);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(...CAMERA_PRESETS.isometric.target);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.07;
    orbit.minDistance = 2.4;
    orbit.maxDistance = 14.5;
    orbit.maxPolarAngle = Math.PI / 2 - 0.04;
    orbit.update();

    const onOrbitStart = () => {
      activePresetTransitionRef.current = null;
    };
    orbit.addEventListener('start', onOrbitStart);

    // Build modular procedural PBR scene
    const built: BuiltPortalScene = buildPortalScene(
      scene,
      totesRef.current,
      isSoftwareGl,
      renderer.capabilities.getMaxAnisotropy()
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pre-allocated pool of RF pulse beams (zero allocations per frame)
    const MAX_PULSES = 8;
    const pulsePool: Array<{
      line: THREE.Line;
      positions: Float32Array;
      mat: THREE.LineBasicMaterial;
    }> = [];
    for (let i = 0; i < MAX_PULSES; i++) {
      const positions = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      built.pulseLinesGroup.add(line);
      pulsePool.push({ line, positions, mat });
    }

    // Raycasting for clicking totes / antennas
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(built.clickableObjects, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj) {
          if (obj.userData?.type === 'tote') {
            selectToteRef.current(obj.userData.toteId as string);
            return;
          }
          if (obj.userData?.type === 'antenna') {
            selectAntennaRef.current(obj.userData.antennaId as AntennaId);
            return;
          }
          obj = obj.parent;
        }
      } else {
        selectToteRef.current(null);
        selectAntennaRef.current(null);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 75) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(built.clickableObjects, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    // ResizeObserver deferred to rAF + updateStyle=false to prevent layout loops
    let resizeRafId = 0;
    let lastWidth = Math.round(viewWidth);
    let lastHeight = Math.round(viewHeight);
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const cw = Math.max(Math.round(entry.contentRect.width), 200);
      const ch = Math.max(Math.round(entry.contentRect.height), 200);
      if (cw === lastWidth && ch === lastHeight) return;
      lastWidth = cw;
      lastHeight = ch;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        viewWidth = cw;
        viewHeight = ch;
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch, false);
      });
    });
    resizeObserver.observe(container);

    // Continuous render loop with software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function updateProjectedLabels(cartZ: number) {
      for (let i = 0; i < SCENE_LABELS.length; i++) {
        const spec = SCENE_LABELS[i];
        const el = labelRefs.current[spec.id];
        if (!el) continue;

        _projVec.set(
          spec.worldPos[0],
          spec.worldPos[1],
          spec.trackCart ? cartZ : spec.worldPos[2]
        );
        _projVec.project(camera);

        const inFront = _projVec.z >= -1 && _projVec.z <= 1;
        const sx = (_projVec.x * 0.5 + 0.5) * viewWidth;
        const sy = (-_projVec.y * 0.5 + 0.5) * viewHeight;
        const inBounds =
          sx > 18 && sx < viewWidth - 18 && sy > 18 && sy < viewHeight - 18;

        if (inFront && inBounds) {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        } else {
          el.style.opacity = '0';
        }
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      stepSimRef.current(dt);
      const k = kinematicsRef.current;
      const ctrl = controlsStateRef.current;

      // Update rolling cart & wheel spin
      built.cartGroup.position.z = k.cartZ;
      for (let i = 0; i < built.cartWheels.length; i++) {
        built.cartWheels[i].rotation.x = k.wheelAngle;
      }

      // Update IR optical gate beam colors
      if (k.irGateABroken) {
        built.irBeamAMat.color.setHex(0xef4444);
        built.irBeamAMat.opacity = 0.95;
      } else {
        built.irBeamAMat.color.setHex(0x16a34a);
        built.irBeamAMat.opacity = 0.65;
      }
      if (k.irGateBBroken) {
        built.irBeamBMat.color.setHex(0xef4444);
        built.irBeamBMat.opacity = 0.95;
      } else {
        built.irBeamBMat.color.setHex(0x16a34a);
        built.irBeamBMat.opacity = 0.65;
      }

      // BLE Gateway & Portal LED feedback for dropout
      if (ctrl.bleDropout) {
        built.bleGatewayLedMat.color.setHex(0xdc2626);
        built.bleGatewayLedMat.emissive.setHex(0xdc2626);
        built.portalLedBarMat.color.setHex(0xd97706);
        built.portalLedBarMat.emissive.setHex(0xd97706);
      } else {
        built.bleGatewayLedMat.color.setHex(0x16a34a);
        built.bleGatewayLedMat.emissive.setHex(0x16a34a);
        const crossingActive = k.irGateABroken || k.irGateBBroken;
        built.portalLedBarMat.color.setHex(
          crossingActive ? 0x16a34a : 0x2563eb
        );
        built.portalLedBarMat.emissive.setHex(
          crossingActive ? 0x16a34a : 0x2563eb
        );
      }

      // Antenna cone glow + selection highlight
      (['P1', 'P2', 'P3', 'P4'] as AntennaId[]).forEach((antId) => {
        const rig = built.antennas[antId];
        const act = k.antennaActivity[antId];
        const isSelected = ctrl.selectedAntennaId === antId;
        rig.coneMat.opacity = isSelected ? 0.24 : 0.05 + act * 0.2;
        rig.coneMat.color.setHex(isSelected ? 0x0284c7 : 0x3b82f6);
        rig.ledMat.emissiveIntensity = isSelected ? 1.2 : 0.3 + act * 1.1;
      });

      // Tote highlights + simulated tag rotation visual on TOTE-001
      built.toteMap.forEach((entry, id) => {
        entry.highlightMesh.visible = ctrl.selectedToteId === id;
        const targetRot =
          ctrl.tagRotated && id === 'TOTE-001' ? Math.PI * 0.42 : 0;
        entry.group.rotation.y = THREE.MathUtils.damp(
          entry.group.rotation.y,
          targetRot,
          7,
          dt
        );
        if (ctrl.bleDropout) {
          entry.beaconLedMat.color.setHex(0xd97706);
          entry.beaconLedMat.emissive.setHex(0xd97706);
        } else {
          entry.beaconLedMat.color.setHex(0x16a34a);
          entry.beaconLedMat.emissive.setHex(0x16a34a);
        }
      });

      // Update live RF ray lines
      for (let i = 0; i < MAX_PULSES; i++) {
        const slot = pulsePool[i];
        const pulse = k.pulses[i];
        if (pulse) {
          const antRig = built.antennas[pulse.antenna];
          const toteEntry = built.toteMap.get(pulse.toteId);
          if (antRig && toteEntry) {
            toteEntry.group.getWorldPosition(_toteWorldPos);
            slot.positions[0] = antRig.worldPos.x;
            slot.positions[1] = antRig.worldPos.y;
            slot.positions[2] = antRig.worldPos.z;
            slot.positions[3] = _toteWorldPos.x;
            slot.positions[4] = _toteWorldPos.y + 0.16;
            slot.positions[5] = _toteWorldPos.z;
            slot.line.geometry.attributes.position.needsUpdate = true;
            slot.mat.color.setHex(pulse.isStray ? 0xdc2626 : 0x2563eb);
            slot.mat.opacity = pulse.isStray ? 0.72 : 0.85;
            slot.line.visible = true;
            continue;
          }
        }
        slot.line.visible = false;
      }

      // Smooth damped camera preset transitions
      const targetPreset = activePresetTransitionRef.current;
      if (targetPreset) {
        const cfg = CAMERA_PRESETS[targetPreset];
        _targetCamPos.set(...cfg.pos);
        _targetLook.set(...cfg.target);
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _targetCamPos.x,
          5.5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _targetCamPos.y,
          5.5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _targetCamPos.z,
          5.5,
          dt
        );
        orbit.target.x = THREE.MathUtils.damp(
          orbit.target.x,
          _targetLook.x,
          5.5,
          dt
        );
        orbit.target.y = THREE.MathUtils.damp(
          orbit.target.y,
          _targetLook.y,
          5.5,
          dt
        );
        orbit.target.z = THREE.MathUtils.damp(
          orbit.target.z,
          _targetLook.z,
          5.5,
          dt
        );
        if (
          camera.position.distanceTo(_targetCamPos) < 0.04 &&
          orbit.target.distanceTo(_targetLook) < 0.04
        ) {
          activePresetTransitionRef.current = null;
        }
      }

      orbit.update();
      camera.updateMatrixWorld();
      updateProjectedLabels(k.cartZ);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRafId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      orbit.removeEventListener('start', onOrbitStart);
      orbit.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      pulsePool.forEach((p) => {
        p.line.geometry.dispose();
        p.mat.dispose();
      });
      built.disposables.forEach((dObj) => dObj.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [kinematicsRef]);

  const accentDotClass: Record<SceneLabelSpec['accent'], string> = {
    blue: 'bg-blue-600',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-600',
    slate: 'bg-slate-600',
  };

  return (
    <div className="relative w-full h-full min-h-[430px] rounded-xl overflow-hidden border border-slate-200 bg-[#EBF0F6] select-none">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Real-Time 3D-Anchored Hardware Labels (Zero controls overlaid on image) */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {SCENE_LABELS.map((lbl) => (
          <div
            key={lbl.id}
            ref={(el) => {
              labelRefs.current[lbl.id] = el;
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="absolute top-0 left-0 flex flex-col items-center"
          >
            <div className="px-2 py-0.5 rounded bg-white/95 border border-slate-300/90 shadow-xs text-[10px] font-semibold text-slate-800 whitespace-nowrap leading-tight tracking-tight">
              {lbl.text}
            </div>
            <div className="w-px h-2 bg-slate-400/80" />
            <div
              className={`w-1.5 h-1.5 rounded-full ring-1 ring-white ${accentDotClass[lbl.accent]}`}
            />
          </div>
        ))}
      </div>

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-100/95 text-slate-700 gap-2">
          <p className="text-sm font-semibold">3D viewport paused</p>
          <p className="text-xs text-slate-500">
            WebGL context lost — restoring renderer
          </p>
        </div>
      )}
    </div>
  );
};
