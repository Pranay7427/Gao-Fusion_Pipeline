import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_PATH = path.join(DATA_DIR, 'wms.db');

let dbInstance: DatabaseSync | null = null;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'operator')),
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      tote_id TEXT NOT NULL,
      epc TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_threshold INTEGER NOT NULL DEFAULT 10,
      zone TEXT NOT NULL,
      unit_price REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS totes (
      tote_id TEXT PRIMARY KEY,
      epc TEXT UNIQUE NOT NULL,
      ble_id TEXT UNIQUE NOT NULL,
      battery_pct INTEGER NOT NULL DEFAULT 100,
      location TEXT NOT NULL,
      status TEXT NOT NULL,
      slot_index INTEGER NOT NULL DEFAULT 0,
      beacon_model TEXT NOT NULL DEFAULT 'GAO-IMU-B3',
      has_temp_sensor INTEGER NOT NULL DEFAULT 0,
      last_rssi_dbm INTEGER NOT NULL DEFAULT -65,
      last_decision TEXT NOT NULL DEFAULT 'Idle'
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('critical', 'warning', 'info')),
      category TEXT NOT NULL,
      source TEXT NOT NULL,
      acknowledged INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS telemetry_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      epoch_ms INTEGER NOT NULL,
      tote_id TEXT NOT NULL,
      epc TEXT NOT NULL,
      ble_id TEXT NOT NULL,
      antenna TEXT NOT NULL,
      aoa_angle_deg REAL NOT NULL DEFAULT 0,
      rssi_dbm INTEGER NOT NULL,
      read_count INTEGER NOT NULL,
      ble_motion TEXT NOT NULL,
      ir_state TEXT NOT NULL,
      decision TEXT NOT NULL,
      confidence REAL NOT NULL,
      latency_ms INTEGER NOT NULL,
      reason TEXT NOT NULL
    );
  `);

  seedInitialData(db);
  dbInstance = db;
  return db;
}

export function computeInventoryStatus(
  quantity: number,
  minThreshold: number,
  zone: string
): string {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= minThreshold) return 'Low Stock';
  if (zone === 'Moving Cart') return 'In Transit';
  return 'In Stock';
}

function seedInitialData(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();

  // Seed default users if empty
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as {
    cnt: number;
  };
  if (userCount.cnt === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (username, password_hash, role, display_name, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    insertUser.run(
      'admin',
      hashPassword('admin123'),
      'admin',
      'Warehouse Admin',
      nowIso
    );
    insertUser.run(
      'operator',
      hashPassword('operator123'),
      'operator',
      'Dock Operator',
      nowIso
    );
  }

  // Seed totes if empty
  const toteCount = db.prepare('SELECT COUNT(*) as cnt FROM totes').get() as {
    cnt: number;
  };
  if (toteCount.cnt === 0) {
    const insertTote = db.prepare(`
      INSERT INTO totes (
        tote_id, epc, ble_id, battery_pct, location, status,
        slot_index, beacon_model, has_temp_sensor, last_rssi_dbm, last_decision
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedTotes: Array<
      [string, string, string, number, string, string, number, string, number, number, string]
    > = [
      ['TOTE-001', 'EPC1234', 'BLE5678', 94, 'Moving Cart', 'Online', 0, 'GAO-IMU-B3', 0, -62, 'Accepted'],
      ['TOTE-002', 'EPC2345', 'BLE6789', 87, 'Moving Cart', 'Online', 1, 'GAO-IMU-B3', 0, -64, 'Accepted'],
      ['TOTE-003', 'EPC3456', 'BLE7890', 92, 'Moving Cart', 'Online', 2, 'GAO-IMU-B3', 0, -63, 'Accepted'],
      ['TOTE-004', 'EPC4567', 'BLE8901', 78, 'Moving Cart', 'Online', 3, 'GAO-IMU-B3', 0, -65, 'Accepted'],
      ['TOTE-005', 'EPC5678', 'BLE9012', 85, 'Moving Cart', 'Online', 4, 'GAO-IMU-B3', 0, -61, 'Accepted'],
      ['TOTE-006', 'EPC6789', 'BLE0123', 90, 'Moving Cart', 'Online', 5, 'GAO-IMU-B3', 0, -66, 'Accepted'],
      ['TOTE-007', 'EPC9999', 'BLE4101', 91, 'Steel Rack', 'Online', 0, 'GAO-IMU-B3', 0, -74, 'Rejected'],
      ['TOTE-008', 'EPC7890', 'BLE4102', 88, 'Steel Rack', 'Online', 1, 'GAO-IMU-B3', 0, -76, 'Rejected'],
      ['TOTE-009', 'EPC1111', 'BLE4103', 82, 'Steel Rack', 'Online', 2, 'GAO-IMU-B3', 0, -75, 'Rejected'],
      ['TOTE-010', 'EPC8820', 'BLE4104', 95, 'Steel Rack', 'Online', 3, 'GAO-IMU-B3', 0, -77, 'Idle'],
      ['TOTE-011', 'EPC8821', 'BLE4105', 79, 'Steel Rack', 'Online', 4, 'GAO-IMU-B3', 0, -73, 'Rejected'],
      ['TOTE-012', 'EPC8822', 'BLE4106', 84, 'Steel Rack', 'Online', 5, 'GAO-IMU-B3', 0, -78, 'Idle'],
      ['TOTE-013', 'EPC8823', 'BLE4107', 93, 'Steel Rack', 'Online', 6, 'GAO-IMU-B3', 0, -79, 'Idle'],
      ['TOTE-014', 'EPC8824', 'BLE4108', 86, 'Steel Rack', 'Online', 7, 'GAO-IMU-B3', 0, -75, 'Idle'],
      ['TOTE-015', 'EPC8825', 'BLE4109', 89, 'Steel Rack', 'Online', 8, 'GAO-IMU-B3', 0, -76, 'Idle'],
    ];

    for (const row of seedTotes) {
      insertTote.run(...row);
    }
  }

  // Seed inventory items if empty
  const invCount = db
    .prepare('SELECT COUNT(*) as cnt FROM inventory_items')
    .get() as { cnt: number };
  if (invCount.cnt === 0) {
    const insertInv = db.prepare(`
      INSERT INTO inventory_items (
        sku, name, category, tote_id, epc, quantity, min_threshold, zone, unit_price, status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedItems: Array<[string, string, string, string, string, number, number, string, number]> = [
      ['SKU-1001', 'Industrial Barcode Scanners (XR-40)', 'Hardware', 'TOTE-001', 'EPC1234', 42, 12, 'Moving Cart', 185.0],
      ['SKU-1002', 'UHF Gen2 Thermal Labels (Roll 2k)', 'Consumables', 'TOTE-002', 'EPC2345', 120, 30, 'Moving Cart', 24.5],
      ['SKU-1003', 'BLE 5.3 Asset Beacons (GAO-IMU-B3)', 'Sensors', 'TOTE-003', 'EPC3456', 68, 20, 'Moving Cart', 38.0],
      ['SKU-1004', 'PoE+ Managed Switch Modules', 'Networking', 'TOTE-004', 'EPC4567', 16, 8, 'Moving Cart', 290.0],
      ['SKU-1005', 'Shielded Coax RP-TNC Jumpers (3m)', 'Cabling', 'TOTE-005', 'EPC5678', 54, 15, 'Moving Cart', 19.75],
      ['SKU-1006', 'Optical IR Break-Beam Transceivers', 'Sensors', 'TOTE-006', 'EPC6789', 29, 10, 'Moving Cart', 64.0],
      ['SKU-1007', 'Cold-Chain Insulated Liners', 'Packaging', 'TOTE-007', 'EPC9999', 8, 15, 'Steel Rack', 14.25],
      ['SKU-1008', 'Heavy-Duty ESD Tote Dividers', 'Storage', 'TOTE-008', 'EPC7890', 95, 25, 'Steel Rack', 9.5],
      ['SKU-1009', 'AOA Phased-Array Patch Elements', 'RF Hardware', 'TOTE-009', 'EPC1111', 6, 10, 'Steel Rack', 142.0],
      ['SKU-1010', 'Lithium-Thionyl Beacon Cells (3.6V)', 'Power', 'TOTE-010', 'EPC8820', 0, 20, 'Steel Rack', 6.8],
      ['SKU-1011', 'Dock Door Bumper Seals (2.4m)', 'Facility', 'TOTE-011', 'EPC8821', 14, 6, 'Steel Rack', 112.0],
      ['SKU-1012', 'Aluminum Portal Mounting Brackets', 'Hardware', 'TOTE-012', 'EPC8822', 36, 10, 'Staging Bay', 27.5],
    ];

    for (const [sku, name, category, toteId, epc, qty, minTh, zone, price] of seedItems) {
      insertInv.run(
        sku,
        name,
        category,
        toteId,
        epc,
        qty,
        minTh,
        zone,
        price,
        computeInventoryStatus(qty, minTh, zone),
        nowIso
      );
    }
  }

  // Seed initial alerts if empty
  const alertCount = db
    .prepare('SELECT COUNT(*) as cnt FROM alerts')
    .get() as { cnt: number };
  if (alertCount.cnt === 0) {
    const insertAlert = db.prepare(`
      INSERT INTO alerts (title, message, severity, category, source, acknowledged, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const seedAlerts: Array<[string, string, string, string, string, number]> = [
      [
        'Out of Stock: Lithium-Thionyl Beacon Cells',
        'SKU-1010 in TOTE-010 (Steel Rack) reached 0 units (minimum threshold: 20). Replenishment order required.',
        'critical',
        'Inventory',
        'SKU-1010',
        0,
      ],
      [
        'Low Stock: AOA Phased-Array Patch Elements',
        'SKU-1009 has 6 units remaining, below minimum threshold of 10.',
        'warning',
        'Inventory',
        'SKU-1009',
        0,
      ],
      [
        'Low Stock: Cold-Chain Insulated Liners',
        'SKU-1007 has 8 units remaining in Steel Rack (minimum threshold: 15).',
        'warning',
        'Inventory',
        'SKU-1007',
        0,
      ],
      [
        '2-Antenna AO Allocator Array Calibrated',
        'Portal Door 01 calibrated with 2 AO Allocators (P1 Upper-Left, P2 Upper-Right) at 27 dBm.',
        'info',
        'RFID',
        'AOA-1 / AOA-2',
        1,
      ],
      [
        'SQLite Telemetry Store Connected',
        'Local warehouse persistence active at data/wms.db in WAL mode.',
        'info',
        'System',
        'SQLite DB',
        1,
      ],
    ];

    for (const [title, msg, sev, cat, src, ack] of seedAlerts) {
      insertAlert.run(title, msg, sev, cat, src, ack, nowIso);
    }
  }
}
