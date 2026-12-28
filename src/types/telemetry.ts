export type NavView =
  | 'dashboard'
  | 'events'
  | 'inventory'
  | 'registry'
  | 'analytics'
  | 'alerts'
  | 'settings';

export type DashboardTab = 'overview' | 'analytics' | 'data' | 'results';

export type UserRole = 'admin' | 'operator';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  displayName: string;
}

export type AntennaId = 'P1' | 'P2';
export type ToteLocation = 'Moving Cart' | 'Steel Rack';
export type BleMotionState = 'Moving' | 'Stationary' | 'Unknown';
export type IrGateState = 'Triggered' | 'Idle';
export type DecisionType = 'Accepted' | 'Rejected';
export type ClassificationLabel = 'Crossing' | 'Stationary' | 'Uncertain';
export type CartDirection = 'inbound' | 'outbound';
export type CartSpeedMode = 'slow' | 'normal' | 'fast';
export type CameraPreset = 'isometric' | 'portal' | 'rack' | 'top';

export interface ToteRecord {
  toteId: string;
  epc: string;
  bleId: string;
  batteryPct: number;
  location: ToteLocation;
  status: 'Online' | 'Offline';
  slotIndex: number;
  beaconModel: string;
  hasTempSensor: boolean;
  lastRssiDbm: number;
  lastDecision: DecisionType | 'Idle';
}

export interface RssiSample {
  time: string;
  rssi: number;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  epochMs: number;
  toteId: string;
  epc: string;
  bleId: string;
  antenna: AntennaId;
  aoaAngleDeg: number;
  rssiDbm: number;
  readCount: number;
  bleMotion: BleMotionState;
  imuAccelG: number;
  irState: IrGateState;
  irDirection: 'Inbound' | 'Outbound' | 'None';
  classification: ClassificationLabel;
  decision: DecisionType;
  confidence: number;
  latencyMs: number;
  dropoutActive: boolean;
  tagRotated: boolean;
  isGroundTruthCrossing: boolean;
  manualOverride?: DecisionType;
  antennaSequence: AntennaId[];
  rssiTrend: RssiSample[];
  reason: string;
}

export interface HardwareSubsystem {
  id: string;
  name: string;
  detail: string;
  status: 'Online' | 'Degraded' | 'Offline';
  ipAddress: string;
  clockOffsetMs: number;
  portInfo: string;
}

export interface SimulationControls {
  direction: CartDirection;
  speedMode: CartSpeedMode;
  isRunning: boolean;
  autoLoop: boolean;
  bleDropout: boolean;
  tagRotated: boolean;
  cameraPreset: CameraPreset;
  phaseDopplerEnabled: boolean;
  selectedToteId: string | null;
  selectedAntennaId: AntennaId | null;
}

export interface ActiveRfPulse {
  antenna: AntennaId;
  toteId: string;
  isStray: boolean;
  strength: number; // 0..1
  expiresAt: number;
}

export interface LiveKinematicsState {
  cartZ: number; // -3.6 to +3.6 meters through portal at Z = 0
  cartVelocity: number;
  wheelAngle: number;
  irGateABroken: boolean;
  irGateBBroken: boolean;
  passagePhase: 'idle' | 'crossing' | 'cooldown';
  activeDirection: CartDirection;
  antennaActivity: Record<AntennaId, number>; // 0..1 decay
  pulses: ActiveRfPulse[];
  lastStrayReadMs: number;
  toteWorldPositions: Record<string, [number, number, number]>;
}

export interface SessionSummaryMetrics {
  sessionId: string;
  label: string;
  precision: number;
  precisionDelta: number;
  recall: number;
  recallDelta: number;
  falsePositivesRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  irConfirmedPassages: number;
  modelAcceptedEvents: number;
  falsePositivesCount: number;
  missedCrossings: number;
  timeSeries: Array<{
    time: string;
    accepted: number;
    rejected: number;
  }>;
  dropoutSeries: Array<{
    time: string;
    normal: number;
    withDropout: number;
  }>;
}

export type InventoryStatus =
  | 'In Stock'
  | 'Low Stock'
  | 'Out of Stock'
  | 'In Transit';

export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  toteId: string;
  epc: string;
  quantity: number;
  minThreshold: number;
  zone: string;
  unitPrice: number;
  status: InventoryStatus | string;
  updatedAt: string;
}

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface AlertItem {
  id: number;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: string;
  source: string;
  acknowledged: boolean;
  createdAt: string;
}

export interface DbHealthInfo {
  ok: boolean;
  engine: string;
  dbPath: string;
  counts: {
    inventory: number;
    totes: number;
    unreadAlerts: number;
    telemetryLogs: number;
  };
  timestamp: string;
}
