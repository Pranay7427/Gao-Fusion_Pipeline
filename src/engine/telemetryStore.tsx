import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AntennaId,
  CameraPreset,
  CartDirection,
  CartSpeedMode,
  DecisionType,
  HardwareSubsystem,
  LiveKinematicsState,
  NavView,
  RssiSample,
  SessionSummaryMetrics,
  SimulationControls,
  TelemetryEvent,
  ToteLocation,
  ToteRecord,
} from '../types/telemetry';

const STORAGE_KEY_TOTES = 'docksense_tote_registry_v1';

export const ANTENNA_COORDS: Record<AntennaId, [number, number, number]> = {
  P1: [-0.96, 2.02, 0.08], // Upper Left
  P2: [0.96, 2.02, 0.08], // Upper Right
  P3: [-0.96, 0.92, 0.08], // Lower Left
  P4: [0.96, 0.92, 0.08], // Lower Right
};

export const INITIAL_TOTES: ToteRecord[] = [
  {
    toteId: 'TOTE-001',
    epc: 'EPC1234',
    bleId: 'BLE5678',
    batteryPct: 94,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 0,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -62,
    lastDecision: 'Accepted',
  },
  {
    toteId: 'TOTE-002',
    epc: 'EPC2345',
    bleId: 'BLE6789',
    batteryPct: 87,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 1,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -64,
    lastDecision: 'Accepted',
  },
  {
    toteId: 'TOTE-003',
    epc: 'EPC3456',
    bleId: 'BLE7890',
    batteryPct: 92,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 2,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -63,
    lastDecision: 'Accepted',
  },
  {
    toteId: 'TOTE-004',
    epc: 'EPC4567',
    bleId: 'BLE8901',
    batteryPct: 78,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 3,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -65,
    lastDecision: 'Accepted',
  },
  {
    toteId: 'TOTE-005',
    epc: 'EPC5678',
    bleId: 'BLE9012',
    batteryPct: 85,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 4,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -61,
    lastDecision: 'Accepted',
  },
  {
    toteId: 'TOTE-006',
    epc: 'EPC6789',
    bleId: 'BLE0123',
    batteryPct: 90,
    location: 'Moving Cart',
    status: 'Online',
    slotIndex: 5,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -66,
    lastDecision: 'Accepted',
  },
  // 9 Stationary totes on Steel Rack (~2.5m offset)
  {
    toteId: 'TOTE-007',
    epc: 'EPC9999',
    bleId: 'BLE4101',
    batteryPct: 91,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 0,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -74,
    lastDecision: 'Rejected',
  },
  {
    toteId: 'TOTE-008',
    epc: 'EPC7890',
    bleId: 'BLE4102',
    batteryPct: 88,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 1,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -76,
    lastDecision: 'Rejected',
  },
  {
    toteId: 'TOTE-009',
    epc: 'EPC1111',
    bleId: 'BLE4103',
    batteryPct: 82,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 2,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -75,
    lastDecision: 'Rejected',
  },
  {
    toteId: 'TOTE-010',
    epc: 'EPC8820',
    bleId: 'BLE4104',
    batteryPct: 95,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 3,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -77,
    lastDecision: 'Idle',
  },
  {
    toteId: 'TOTE-011',
    epc: 'EPC8821',
    bleId: 'BLE4105',
    batteryPct: 79,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 4,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -73,
    lastDecision: 'Rejected',
  },
  {
    toteId: 'TOTE-012',
    epc: 'EPC8822',
    bleId: 'BLE4106',
    batteryPct: 84,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 5,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -78,
    lastDecision: 'Idle',
  },
  {
    toteId: 'TOTE-013',
    epc: 'EPC8823',
    bleId: 'BLE4107',
    batteryPct: 93,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 6,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -79,
    lastDecision: 'Idle',
  },
  {
    toteId: 'TOTE-014',
    epc: 'EPC8824',
    bleId: 'BLE4108',
    batteryPct: 86,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 7,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -75,
    lastDecision: 'Idle',
  },
  {
    toteId: 'TOTE-015',
    epc: 'EPC8825',
    bleId: 'BLE4109',
    batteryPct: 89,
    location: 'Steel Rack',
    status: 'Online',
    slotIndex: 8,
    beaconModel: 'GAO-IMU-B3',
    hasTempSensor: false,
    lastRssiDbm: -76,
    lastDecision: 'Idle',
  },
];

const INITIAL_SUBSYSTEMS: HardwareSubsystem[] = [
  {
    id: 'uhf-reader',
    name: 'RFID Reader (4 Ports)',
    detail: 'EPC Gen2 · 902–928 MHz · 27 dBm',
    status: 'Online',
    ipAddress: '10.40.0.11',
    clockOffsetMs: 1.2,
    portInfo: 'Switch Port 1 (Ethernet)',
  },
  {
    id: 'antennas',
    name: '4 Antennas (P1–P4)',
    detail: 'Circularly Polarized · 8.5 dBiC',
    status: 'Online',
    ipAddress: 'RF Ports 1–4',
    clockOffsetMs: 0.0,
    portInfo: '4× Low-Loss Coax',
  },
  {
    id: 'ble-gateway',
    name: 'BLE Gateway',
    detail: '15 Beacons · 3-Axis IMU · 10 Hz',
    status: 'Online',
    ipAddress: '10.40.0.12',
    clockOffsetMs: 2.4,
    portInfo: 'Switch Port 2 (Ethernet)',
  },
  {
    id: 'ir-gates',
    name: '2 IR Optical Gates',
    detail: 'Gate A / Gate B · Direction Truth',
    status: 'Online',
    ipAddress: 'GPIO / Edge DI 0–1',
    clockOffsetMs: 0.4,
    portInfo: 'Digital Acquisition',
  },
  {
    id: 'edge-pc',
    name: 'Edge PC (AI Fusion)',
    detail: 'GBDT Fusion + Rule Baseline · MQTT',
    status: 'Online',
    ipAddress: '10.40.0.10',
    clockOffsetMs: 0.0,
    portInfo: 'Switch Port 4 (1 GbE)',
  },
  {
    id: 'poe-switch',
    name: 'Ethernet Switch',
    detail: 'Isolated Test VLAN · PoE Managed',
    status: 'Online',
    ipAddress: '10.40.0.1',
    clockOffsetMs: 0.3,
    portInfo: '8-Port Managed',
  },
];

export function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function buildSeedRssiTrend(baseRssi: number, baseTimeMs: number, moving: boolean): RssiSample[] {
  const offsets = moving ? [-9, -5, -1, 3, -2, -6] : [-2, 1, -1, 0, -2, 1];
  return offsets.map((delta, idx) => ({
    time: formatClockTime(new Date(baseTimeMs - (5 - idx) * 2000)),
    rssi: Math.max(-85, Math.min(-42, baseRssi + delta)),
  }));
}

function createInitialEvents(): TelemetryEvent[] {
  const now = Date.now();
  const seeds: Array<{
    secAgo: number;
    tote: ToteRecord;
    antenna: AntennaId;
    rssi: number;
    reads: number;
    moving: boolean;
    decision: DecisionType;
    confidence: number;
    latency: number;
    seq: AntennaId[];
    reason: string;
  }> = [
    {
      secAgo: 4,
      tote: INITIAL_TOTES[0],
      antenna: 'P1',
      rssi: -62,
      reads: 5,
      moving: true,
      decision: 'Accepted',
      confidence: 0.96,
      latency: 48,
      seq: ['P1', 'P2', 'P3', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active + peak RSSI progression',
    },
    {
      secAgo: 9,
      tote: INITIAL_TOTES[6],
      antenna: 'P4',
      rssi: -73,
      reads: 1,
      moving: false,
      decision: 'Rejected',
      confidence: 0.94,
      latency: 42,
      seq: ['P4'],
      reason: 'Stationary rack stray read (BLE stationary, IR idle)',
    },
    {
      secAgo: 15,
      tote: INITIAL_TOTES[1],
      antenna: 'P2',
      rssi: -64,
      reads: 4,
      moving: true,
      decision: 'Accepted',
      confidence: 0.95,
      latency: 51,
      seq: ['P1', 'P2', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active + multi-antenna sequence',
    },
    {
      secAgo: 21,
      tote: INITIAL_TOTES[2],
      antenna: 'P3',
      rssi: -63,
      reads: 4,
      moving: true,
      decision: 'Accepted',
      confidence: 0.94,
      latency: 46,
      seq: ['P1', 'P3', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active + high read count',
    },
    {
      secAgo: 28,
      tote: INITIAL_TOTES[7],
      antenna: 'P2',
      rssi: -75,
      reads: 1,
      moving: false,
      decision: 'Rejected',
      confidence: 0.93,
      latency: 44,
      seq: ['P2'],
      reason: 'Stationary rack multipath reflection (BLE idle)',
    },
    {
      secAgo: 34,
      tote: INITIAL_TOTES[4],
      antenna: 'P1',
      rssi: -61,
      reads: 5,
      moving: true,
      decision: 'Accepted',
      confidence: 0.97,
      latency: 49,
      seq: ['P1', 'P2', 'P3', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active + full portal sequence',
    },
    {
      secAgo: 42,
      tote: INITIAL_TOTES[8],
      antenna: 'P4',
      rssi: -74,
      reads: 2,
      moving: false,
      decision: 'Rejected',
      confidence: 0.91,
      latency: 53,
      seq: ['P2', 'P4'],
      reason: 'Stationary rack stray read (no IR trigger)',
    },
    {
      secAgo: 50,
      tote: INITIAL_TOTES[3],
      antenna: 'P3',
      rssi: -65,
      reads: 3,
      moving: true,
      decision: 'Accepted',
      confidence: 0.93,
      latency: 55,
      seq: ['P1', 'P3', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active',
    },
    {
      secAgo: 58,
      tote: INITIAL_TOTES[5],
      antenna: 'P2',
      rssi: -66,
      reads: 3,
      moving: true,
      decision: 'Accepted',
      confidence: 0.92,
      latency: 62,
      seq: ['P2', 'P3', 'P4'],
      reason: 'IR Gate A→B + BLE IMU active',
    },
  ];

  return seeds.map((s, idx) => {
    const epochMs = now - s.secAgo * 1000;
    return {
      id: `evt-seed-${idx + 1}`,
      timestamp: formatClockTime(new Date(epochMs)),
      epochMs,
      toteId: s.tote.toteId,
      epc: s.tote.epc,
      bleId: s.tote.bleId,
      antenna: s.antenna,
      rssiDbm: s.rssi,
      readCount: s.reads,
      bleMotion: s.moving ? 'Moving' : 'Stationary',
      imuAccelG: s.moving ? 0.38 : 0.02,
      irState: s.moving ? 'Triggered' : 'Idle',
      irDirection: s.moving ? 'Inbound' : 'None',
      classification: s.moving ? 'Crossing' : 'Stationary',
      decision: s.decision,
      confidence: s.confidence,
      latencyMs: s.latency,
      dropoutActive: false,
      tagRotated: false,
      isGroundTruthCrossing: s.moving,
      antennaSequence: s.seq,
      rssiTrend: buildSeedRssiTrend(s.rssi, epochMs, s.moving),
      reason: s.reason,
    };
  });
}

export const HISTORICAL_SESSIONS: Record<string, SessionSummaryMetrics> = {
  'dec-8-2026': {
    sessionId: 'dec-8-2026',
    label: 'Dec 8, 2026 (Baseline)',
    precision: 95.2,
    precisionDelta: 0.3,
    recall: 93.7,
    recallDelta: 0.1,
    falsePositivesRate: 0.8,
    p50LatencyMs: 48,
    p95LatencyMs: 82,
    p99LatencyMs: 120,
    irConfirmedPassages: 120,
    modelAcceptedEvents: 118,
    falsePositivesCount: 1,
    missedCrossings: 1,
    timeSeries: [
      { time: '15:00', accepted: 10, rejected: 1 },
      { time: '15:15', accepted: 11, rejected: 1 },
      { time: '15:30', accepted: 12, rejected: 2 },
      { time: '15:45', accepted: 11, rejected: 1 },
      { time: '16:00', accepted: 13, rejected: 1 },
      { time: '16:15', accepted: 14, rejected: 2 },
      { time: '16:30', accepted: 13, rejected: 1 },
    ],
    dropoutSeries: [
      { time: '15:00', normal: 97, withDropout: 84 },
      { time: '15:15', normal: 96, withDropout: 85 },
      { time: '15:30', normal: 97, withDropout: 83 },
      { time: '15:45', normal: 95, withDropout: 76 },
      { time: '16:00', normal: 97, withDropout: 86 },
      { time: '16:15', normal: 96, withDropout: 85 },
      { time: '16:30', normal: 96, withDropout: 84 },
    ],
  },
  'dec-7-2026': {
    sessionId: 'dec-7-2026',
    label: 'Dec 7, 2026 (Dropout Stress)',
    precision: 91.8,
    precisionDelta: -1.4,
    recall: 89.5,
    recallDelta: -2.1,
    falsePositivesRate: 1.4,
    p50LatencyMs: 54,
    p95LatencyMs: 94,
    p99LatencyMs: 138,
    irConfirmedPassages: 96,
    modelAcceptedEvents: 92,
    falsePositivesCount: 3,
    missedCrossings: 4,
    timeSeries: [
      { time: '13:00', accepted: 8, rejected: 2 },
      { time: '13:15', accepted: 9, rejected: 3 },
      { time: '13:30', accepted: 11, rejected: 2 },
      { time: '13:45', accepted: 10, rejected: 4 },
      { time: '14:00', accepted: 12, rejected: 2 },
      { time: '14:15', accepted: 11, rejected: 3 },
      { time: '14:30', accepted: 9, rejected: 2 },
    ],
    dropoutSeries: [
      { time: '13:00', normal: 95, withDropout: 80 },
      { time: '13:15', normal: 94, withDropout: 78 },
      { time: '13:30', normal: 95, withDropout: 82 },
      { time: '13:45', normal: 93, withDropout: 74 },
      { time: '14:00', normal: 95, withDropout: 81 },
      { time: '14:15', normal: 94, withDropout: 79 },
      { time: '14:30', normal: 94, withDropout: 80 },
    ],
  },
};

function loadInitialTotes(): ToteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TOTES);
    if (raw) {
      const parsed = JSON.parse(raw) as ToteRecord[];
      if (Array.isArray(parsed) && parsed.length >= 6) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial totes
  }
  return INITIAL_TOTES.map((t) => ({ ...t }));
}

interface TelemetryContextValue {
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  clockText: string;
  totes: ToteRecord[];
  events: TelemetryEvent[];
  subsystems: HardwareSubsystem[];
  controls: SimulationControls;
  kinematicsRef: React.MutableRefObject<LiveKinematicsState>;
  // Actions
  triggerCrossing: (direction?: CartDirection) => void;
  setDirection: (direction: CartDirection) => void;
  setSpeedMode: (speed: CartSpeedMode) => void;
  toggleAutoLoop: () => void;
  toggleBleDropout: () => void;
  toggleTagRotated: () => void;
  togglePhaseDoppler: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  selectTote: (toteId: string | null) => void;
  selectAntenna: (antennaId: AntennaId | null) => void;
  overrideEventDecision: (eventId: string, decision: DecisionType) => void;
  registerTote: (payload: {
    toteId: string;
    epc: string;
    bleId: string;
    location: ToteLocation;
    hasTempSensor: boolean;
  }) => { ok: boolean; error?: string };
  toggleToteLocation: (toteId: string) => void;
  syncClocks: () => void;
  resetDemo: () => void;
  stepSimulation: (dt: number) => void;
  liveSessionMetrics: SessionSummaryMetrics;
  eventFilterToteId: string;
  setEventFilterToteId: (toteId: string) => void;
  jumpToToteEvents: (toteId: string) => void;
  lastClockSyncTime: string;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

const SPEED_MPS: Record<CartSpeedMode, number> = {
  slow: 0.9,
  normal: 1.6,
  fast: 2.6,
};

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [activeView, setActiveView] = useState<NavView>('live');
  const [clockText, setClockText] = useState(() => formatClockTime(new Date()));
  const [totes, setTotes] = useState<ToteRecord[]>(loadInitialTotes);
  const [events, setEvents] = useState<TelemetryEvent[]>(createInitialEvents);
  const [subsystems, setSubsystems] = useState<HardwareSubsystem[]>(INITIAL_SUBSYSTEMS);
  const [eventFilterToteId, setEventFilterToteId] = useState<string>('All');
  const [lastClockSyncTime, setLastClockSyncTime] = useState<string>(() =>
    formatClockTime(new Date())
  );

  const [controls, setControls] = useState<SimulationControls>({
    direction: 'inbound',
    speedMode: 'normal',
    isRunning: true,
    autoLoop: true,
    bleDropout: false,
    tagRotated: false,
    cameraPreset: 'isometric',
    phaseDopplerEnabled: false,
    selectedToteId: null,
    selectedAntennaId: null,
  });

  const controlsRef = useRef(controls);
  controlsRef.current = controls;

  const totesRef = useRef(totes);
  totesRef.current = totes;

  const kinematicsRef = useRef<LiveKinematicsState>({
    cartZ: -2.9,
    cartVelocity: 0,
    wheelAngle: 0,
    irGateABroken: false,
    irGateBBroken: false,
    passagePhase: 'crossing',
    activeDirection: 'inbound',
    antennaActivity: { P1: 0, P2: 0, P3: 0, P4: 0 },
    pulses: [],
    lastStrayReadMs: Date.now(),
    toteWorldPositions: {},
  });

  const cooldownTimerRef = useRef(0);
  const crossedThisPassRef = useRef<Set<string>>(new Set());
  const eventCounterRef = useRef(100);

  // Live clock tick (1s)
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatClockTime(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Persist tote registry locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TOTES, JSON.stringify(totes));
    } catch {
      // Ignore storage quota errors
    }
  }, [totes]);

  // Reflect BLE dropout in subsystem status
  useEffect(() => {
    setSubsystems((prev) =>
      prev.map((sub) =>
        sub.id === 'ble-gateway'
          ? {
              ...sub,
              status: controls.bleDropout ? 'Degraded' : 'Online',
              detail: controls.bleDropout
                ? 'Gateway #1 Disconnected · Fallback Active'
                : '15 Beacons · 3-Axis IMU · 10 Hz',
            }
          : sub
      )
    );
  }, [controls.bleDropout]);

  const emitTelemetryEvent = useCallback(
    (
      tote: ToteRecord,
      antenna: AntennaId,
      distanceMeters: number,
      isCrossing: boolean,
      direction: CartDirection
    ) => {
      const ctrl = controlsRef.current;
      const nowMs = Date.now();

      // Inverse-square RSSI physics approximation + tag orientation loss
      const baseRssi = -48 - 18 * Math.log10(Math.max(0.75, distanceMeters));
      const orientationPenalty =
        ctrl.tagRotated && tote.location === 'Moving Cart' ? 8.5 : 0;
      const multipathNoise = (Math.random() - 0.5) * 4.5;
      const rssiDbm = Math.round(
        Math.max(-84, Math.min(-45, baseRssi - orientationPenalty + multipathNoise))
      );

      const bleDropout = ctrl.bleDropout;
      const bleMotion = bleDropout
        ? 'Unknown'
        : isCrossing
          ? 'Moving'
          : 'Stationary';
      const imuAccelG = bleDropout
        ? 0.0
        : isCrossing
          ? Number((0.28 + Math.random() * 0.25).toFixed(2))
          : Number((0.01 + Math.random() * 0.03).toFixed(2));

      const irState = isCrossing ? 'Triggered' : 'Idle';
      const readCount = isCrossing
        ? ctrl.speedMode === 'fast'
          ? 2 + Math.floor(Math.random() * 2)
          : 4 + Math.floor(Math.random() * 3)
        : 1 + (Math.random() < 0.25 ? 1 : 0);

      // Fusion Classifier Score
      let score = 0.08;
      if (irState === 'Triggered') score += 0.44;
      if (bleMotion === 'Moving') score += 0.34;
      else if (bleMotion === 'Unknown') score += 0.14; // degraded uncertainty
      if (rssiDbm > -69) score += 0.12;
      if (readCount >= 3) score += 0.08;
      if (ctrl.tagRotated && isCrossing) score -= 0.14;

      // Occasional realistic false positive or missed crossing under stress
      if (!isCrossing && bleDropout && rssiDbm > -72 && Math.random() < 0.22) {
        score = 0.62;
      }

      const clampedConf = Number(
        Math.max(0.52, Math.min(0.99, score > 0.55 ? score : 1 - score)).toFixed(2)
      );
      const decision: DecisionType = score >= 0.56 ? 'Accepted' : 'Rejected';
      const classification =
        decision === 'Accepted'
          ? 'Crossing'
          : bleDropout && isCrossing
            ? 'Uncertain'
            : 'Stationary';

      const latencyMs = Math.round(
        38 +
          Math.random() * 26 +
          (bleDropout ? 22 : 0) +
          (ctrl.speedMode === 'fast' ? 8 : 0)
      );

      const antennaSequence: AntennaId[] = isCrossing
        ? direction === 'inbound'
          ? ['P1', 'P2', 'P3', 'P4']
          : ['P4', 'P3', 'P2', 'P1']
        : [antenna];

      const reason =
        decision === 'Accepted'
          ? bleDropout
            ? 'Accepted on IR Gate + RSSI (BLE degraded)'
            : `IR ${direction === 'inbound' ? 'A→B' : 'B→A'} + BLE IMU active + RSSI peak`
          : isCrossing
            ? 'Missed under tag rotation / BLE dropout'
            : 'Rejected stationary rack stray read (IR idle)';

      eventCounterRef.current += 1;
      const evt: TelemetryEvent = {
        id: `evt-${nowMs}-${eventCounterRef.current}`,
        timestamp: formatClockTime(new Date(nowMs)),
        epochMs: nowMs,
        toteId: tote.toteId,
        epc: tote.epc,
        bleId: tote.bleId,
        antenna,
        rssiDbm,
        readCount,
        bleMotion,
        imuAccelG,
        irState,
        irDirection: isCrossing
          ? direction === 'inbound'
            ? 'Inbound'
            : 'Outbound'
          : 'None',
        classification,
        decision,
        confidence: clampedConf,
        latencyMs,
        dropoutActive: bleDropout,
        tagRotated: ctrl.tagRotated && isCrossing,
        isGroundTruthCrossing: isCrossing,
        antennaSequence,
        rssiTrend: buildSeedRssiTrend(rssiDbm, nowMs, isCrossing),
        reason,
      };

      setEvents((prev) => [evt, ...prev].slice(0, 120));
      setTotes((prev) =>
        prev.map((item) =>
          item.toteId === tote.toteId
            ? { ...item, lastRssiDbm: rssiDbm, lastDecision: decision }
            : item
        )
      );
    },
    []
  );

  // Called by the 3D render loop (or fallback timer when on non-3D views)
  const stepSimulation = useCallback(
    (dtRaw: number) => {
      const dt = Math.min(dtRaw, 0.1);
      const k = kinematicsRef.current;
      const ctrl = controlsRef.current;
      const nowMs = Date.now();

      // Decay antenna glow
      (['P1', 'P2', 'P3', 'P4'] as AntennaId[]).forEach((ant) => {
        k.antennaActivity[ant] = Math.max(0, k.antennaActivity[ant] - dt * 2.2);
      });

      // Prune expired RF pulses
      if (k.pulses.length > 0) {
        k.pulses = k.pulses.filter((p) => p.expiresAt > nowMs);
      }

      const speed = SPEED_MPS[ctrl.speedMode];

      if (k.passagePhase === 'crossing') {
        const dirSign = k.activeDirection === 'inbound' ? 1 : -1;
        k.cartVelocity = dirSign * speed;
        k.cartZ += k.cartVelocity * dt;
        k.wheelAngle += (k.cartVelocity * dt) / 0.08;

        // IR Gate A at Z = -0.36m, IR Gate B at Z = +0.36m (cart length ~1.1m)
        const cartHalfLen = 0.55;
        k.irGateABroken = Math.abs(k.cartZ - -0.36) < cartHalfLen;
        k.irGateBBroken = Math.abs(k.cartZ - 0.36) < cartHalfLen;

        // Trigger UHF antenna detection when cart totes cross portal zone (-0.9m to +0.9m)
        const movingTotes = totesRef.current.filter(
          (t) => t.location === 'Moving Cart'
        );

        movingTotes.forEach((tote, idx) => {
          const row = Math.floor(idx / 2); // 0, 1, 2 along cart
          const col = idx % 2; // left / right
          const toteZ = k.cartZ + (row - 1) * 0.34;
          const toteX = col === 0 ? -0.26 : 0.26;
          const toteY = 0.52 + (idx >= 4 ? 0.36 : 0);

          if (Math.abs(toteZ) < 0.24 && !crossedThisPassRef.current.has(tote.toteId)) {
            crossedThisPassRef.current.add(tote.toteId);
            const ant: AntennaId =
              col === 0 ? (toteY > 0.7 ? 'P1' : 'P3') : toteY > 0.7 ? 'P2' : 'P4';
            const antPos = ANTENNA_COORDS[ant];
            const dist = Math.hypot(
              toteX - antPos[0],
              toteY - antPos[1],
              toteZ - antPos[2]
            );

            k.antennaActivity[ant] = 1.0;
            k.antennaActivity[col === 0 ? 'P1' : 'P2'] = Math.max(
              k.antennaActivity[col === 0 ? 'P1' : 'P2'],
              0.85
            );
            k.pulses.push({
              antenna: ant,
              toteId: tote.toteId,
              isStray: false,
              strength: 1,
              expiresAt: nowMs + 650,
            });

            emitTelemetryEvent(tote, ant, dist, true, k.activeDirection);
          }
        });

        // Finish pass at boundary
        if (
          (k.activeDirection === 'inbound' && k.cartZ >= 3.0) ||
          (k.activeDirection === 'outbound' && k.cartZ <= -3.0)
        ) {
          k.cartVelocity = 0;
          k.irGateABroken = false;
          k.irGateBBroken = false;
          k.passagePhase = 'cooldown';
          cooldownTimerRef.current = 2.0;
        }
      } else if (k.passagePhase === 'cooldown') {
        k.cartVelocity = 0;
        k.irGateABroken = false;
        k.irGateBBroken = false;
        cooldownTimerRef.current -= dt;
        if (cooldownTimerRef.current <= 0) {
          if (ctrl.autoLoop) {
            // Flip or repeat according to selected direction
            const nextDir: CartDirection =
              k.cartZ > 0 ? 'outbound' : 'inbound';
            k.activeDirection = nextDir;
            k.passagePhase = 'crossing';
            crossedThisPassRef.current.clear();
          } else {
            k.passagePhase = 'idle';
          }
        }
      } else {
        k.cartVelocity = 0;
        k.irGateABroken = false;
        k.irGateBBroken = false;
      }

      // Periodic realistic stray read from stationary steel rack (~every 3.4s)
      if (nowMs - k.lastStrayReadMs > 3400) {
        k.lastStrayReadMs = nowMs;
        const rackTotes = totesRef.current.filter(
          (t) => t.location === 'Steel Rack'
        );
        if (rackTotes.length > 0) {
          const picked =
            rackTotes[Math.floor(Math.random() * rackTotes.length)];
          const ant: AntennaId = Math.random() < 0.55 ? 'P4' : 'P2';
          k.antennaActivity[ant] = Math.max(k.antennaActivity[ant], 0.72);
          k.pulses.push({
            antenna: ant,
            toteId: picked.toteId,
            isStray: true,
            strength: 0.75,
            expiresAt: nowMs + 750,
          });
          emitTelemetryEvent(picked, ant, 2.55 + Math.random() * 0.45, false, ctrl.direction);
        }
      }
    },
    [emitTelemetryEvent]
  );

  // Keep simulation ticking even when user switches away from Live 3D tab
  useEffect(() => {
    if (activeView === 'live') return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      stepSimulation((now - last) / 1000);
      last = now;
    }, 120);
    return () => window.clearInterval(id);
  }, [activeView, stepSimulation]);

  const triggerCrossing = useCallback((dir?: CartDirection) => {
    const k = kinematicsRef.current;
    const chosenDir = dir ?? controlsRef.current.direction;
    setControls((prev) => ({ ...prev, direction: chosenDir, isRunning: true }));
    k.activeDirection = chosenDir;
    k.cartZ = chosenDir === 'inbound' ? -3.0 : 3.0;
    k.passagePhase = 'crossing';
    crossedThisPassRef.current.clear();
  }, []);

  const setDirection = useCallback((direction: CartDirection) => {
    setControls((prev) => ({ ...prev, direction }));
  }, []);

  const setSpeedMode = useCallback((speedMode: CartSpeedMode) => {
    setControls((prev) => ({ ...prev, speedMode }));
  }, []);

  const toggleAutoLoop = useCallback(() => {
    setControls((prev) => {
      const nextAuto = !prev.autoLoop;
      if (nextAuto && kinematicsRef.current.passagePhase === 'idle') {
        kinematicsRef.current.passagePhase = 'cooldown';
        cooldownTimerRef.current = 0.25;
      }
      return { ...prev, autoLoop: nextAuto };
    });
  }, []);

  const toggleBleDropout = useCallback(() => {
    setControls((prev) => ({ ...prev, bleDropout: !prev.bleDropout }));
  }, []);

  const toggleTagRotated = useCallback(() => {
    setControls((prev) => ({ ...prev, tagRotated: !prev.tagRotated }));
  }, []);

  const togglePhaseDoppler = useCallback(() => {
    setControls((prev) => ({
      ...prev,
      phaseDopplerEnabled: !prev.phaseDopplerEnabled,
    }));
  }, []);

  const setCameraPreset = useCallback((cameraPreset: CameraPreset) => {
    setControls((prev) => ({ ...prev, cameraPreset }));
  }, []);

  const selectTote = useCallback((selectedToteId: string | null) => {
    setControls((prev) => ({
      ...prev,
      selectedToteId,
      selectedAntennaId: selectedToteId ? null : prev.selectedAntennaId,
    }));
  }, []);

  const selectAntenna = useCallback((selectedAntennaId: AntennaId | null) => {
    setControls((prev) => ({
      ...prev,
      selectedAntennaId,
      selectedToteId: selectedAntennaId ? null : prev.selectedToteId,
    }));
  }, []);

  const overrideEventDecision = useCallback(
    (eventId: string, decision: DecisionType) => {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? {
                ...e,
                decision,
                manualOverride: decision,
                classification: decision === 'Accepted' ? 'Crossing' : 'Stationary',
                reason: `Operator override → ${decision}`,
              }
            : e
        )
      );
    },
    []
  );

  const registerTote = useCallback(
    (payload: {
      toteId: string;
      epc: string;
      bleId: string;
      location: ToteLocation;
      hasTempSensor: boolean;
    }): { ok: boolean; error?: string } => {
      const toteId = payload.toteId.trim().toUpperCase();
      const epc = payload.epc.trim().toUpperCase();
      const bleId = payload.bleId.trim().toUpperCase();

      if (!toteId || !epc || !bleId) {
        return { ok: false, error: 'All fields are required.' };
      }

      const duplicate = totesRef.current.find(
        (t) => t.toteId === toteId || t.epc === epc || t.bleId === bleId
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'Tote ID, EPC, and BLE ID must each be unique.',
        };
      }

      const sameLocationCount = totesRef.current.filter(
        (t) => t.location === payload.location
      ).length;

      const nextRecord: ToteRecord = {
        toteId,
        epc,
        bleId,
        batteryPct: 100,
        location: payload.location,
        status: 'Online',
        slotIndex: sameLocationCount,
        beaconModel: 'GAO-IMU-B3',
        hasTempSensor: payload.hasTempSensor,
        lastRssiDbm: payload.location === 'Moving Cart' ? -63 : -75,
        lastDecision: 'Idle',
      };

      setTotes((prev) => [...prev, nextRecord]);
      return { ok: true };
    },
    []
  );

  const toggleToteLocation = useCallback((toteId: string) => {
    setTotes((prev) =>
      prev.map((t) =>
        t.toteId === toteId
          ? {
              ...t,
              location:
                t.location === 'Moving Cart' ? 'Steel Rack' : 'Moving Cart',
            }
          : t
      )
    );
  }, []);

  const syncClocks = useCallback(() => {
    setSubsystems((prev) =>
      prev.map((s) => ({
        ...s,
        clockOffsetMs: Number((Math.random() * 0.4).toFixed(1)),
      }))
    );
    setLastClockSyncTime(formatClockTime(new Date()));
  }, []);

  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY_TOTES);
    } catch {
      // ignore
    }
    setTotes(INITIAL_TOTES.map((t) => ({ ...t })));
    setEvents(createInitialEvents());
    setSubsystems(INITIAL_SUBSYSTEMS.map((s) => ({ ...s })));
    setEventFilterToteId('All');
    setControls({
      direction: 'inbound',
      speedMode: 'normal',
      isRunning: true,
      autoLoop: true,
      bleDropout: false,
      tagRotated: false,
      cameraPreset: 'isometric',
      phaseDopplerEnabled: false,
      selectedToteId: null,
      selectedAntennaId: null,
    });
    const k = kinematicsRef.current;
    k.cartZ = -2.9;
    k.activeDirection = 'inbound';
    k.passagePhase = 'crossing';
    k.pulses = [];
    crossedThisPassRef.current.clear();
  }, []);

  const jumpToToteEvents = useCallback((toteId: string) => {
    setEventFilterToteId(toteId);
    setActiveView('events');
  }, []);

  // Compute live session analytics from real captured events
  const liveSessionMetrics = useMemo<SessionSummaryMetrics>(() => {
    const tp = events.filter(
      (e) => e.decision === 'Accepted' && e.isGroundTruthCrossing
    ).length;
    const fp = events.filter(
      (e) => e.decision === 'Accepted' && !e.isGroundTruthCrossing
    ).length;
    const fn = events.filter(
      (e) => e.decision === 'Rejected' && e.isGroundTruthCrossing
    ).length;
    const irConfirmed = tp + fn;
    const modelAccepted = tp + fp;

    const precision =
      tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(1)) : 95.2;
    const recall =
      tp + fn > 0 ? Number(((tp / (tp + fn)) * 100).toFixed(1)) : 93.7;

    const sortedLat = [...events]
      .map((e) => e.latencyMs)
      .sort((a, b) => a - b);
    const pct = (p: number, fallback: number) =>
      sortedLat.length > 0
        ? sortedLat[Math.min(sortedLat.length - 1, Math.floor(sortedLat.length * p))]
        : fallback;

    // Group events into 7 chronological buckets for Events Over Time
    const bucketSize = Math.max(1, Math.ceil(events.length / 7));
    const ordered = [...events].reverse();
    const timeSeries: Array<{ time: string; accepted: number; rejected: number }> = [];
    for (let i = 0; i < 7; i++) {
      const slice = ordered.slice(i * bucketSize, (i + 1) * bucketSize);
      const label =
        slice.length > 0 ? slice[slice.length - 1].timestamp.slice(0, 5) : `T-${7 - i}`;
      timeSeries.push({
        time: label,
        accepted: slice.filter((e) => e.decision === 'Accepted').length,
        rejected: slice.filter((e) => e.decision === 'Rejected').length,
      });
    }

    const dropoutSeries = HISTORICAL_SESSIONS['dec-8-2026'].dropoutSeries.map(
      (pt, idx) => ({
        time: timeSeries[idx]?.time ?? pt.time,
        normal: Math.min(99, Math.max(91, Math.round(precision))),
        withDropout: controls.bleDropout
          ? Math.max(72, Math.round(precision - 12 - (idx % 3) * 2))
          : pt.withDropout,
      })
    );

    return {
      sessionId: 'live',
      label: 'Live Session (Active)',
      precision,
      precisionDelta: controls.bleDropout ? -1.8 : 0.4,
      recall,
      recallDelta: controls.tagRotated ? -1.2 : 0.2,
      falsePositivesRate: Number((fp * 0.4 + 0.4).toFixed(1)),
      p50LatencyMs: pct(0.5, 48),
      p95LatencyMs: pct(0.95, 82),
      p99LatencyMs: pct(0.99, 118),
      irConfirmedPassages: irConfirmed,
      modelAcceptedEvents: modelAccepted,
      falsePositivesCount: fp,
      missedCrossings: fn,
      timeSeries,
      dropoutSeries,
    };
  }, [events, controls.bleDropout, controls.tagRotated]);

  const value: TelemetryContextValue = {
    activeView,
    setActiveView,
    clockText,
    totes,
    events,
    subsystems,
    controls,
    kinematicsRef,
    triggerCrossing,
    setDirection,
    setSpeedMode,
    toggleAutoLoop,
    toggleBleDropout,
    toggleTagRotated,
    togglePhaseDoppler,
    setCameraPreset,
    selectTote,
    selectAntenna,
    overrideEventDecision,
    registerTote,
    toggleToteLocation,
    syncClocks,
    resetDemo,
    stepSimulation,
    liveSessionMetrics,
    eventFilterToteId,
    setEventFilterToteId,
    jumpToToteEvents,
    lastClockSyncTime,
  };

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
};

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error('useTelemetry must be used within TelemetryProvider');
  }
  return ctx;
}
