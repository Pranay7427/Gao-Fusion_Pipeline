import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  computeInventoryStatus,
  DB_PATH,
  getDb,
  verifyPassword,
} from './db.ts';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';

async function startServer() {
  const db = getDb();
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & DB Diagnostics
  app.get('/api/health', (_req, res) => {
    try {
      const invCount = (
        db.prepare('SELECT COUNT(*) as c FROM inventory_items').get() as {
          c: number;
        }
      ).c;
      const toteCount = (
        db.prepare('SELECT COUNT(*) as c FROM totes').get() as { c: number }
      ).c;
      const alertCount = (
        db
          .prepare('SELECT COUNT(*) as c FROM alerts WHERE acknowledged = 0')
          .get() as { c: number }
      ).c;
      const eventCount = (
        db.prepare('SELECT COUNT(*) as c FROM telemetry_logs').get() as {
          c: number;
        }
      ).c;

      res.json({
        ok: true,
        engine: 'SQLite (node:sqlite)',
        dbPath: path.relative(process.cwd(), DB_PATH),
        counts: {
          inventory: invCount,
          totes: toteCount,
          unreadAlerts: alertCount,
          telemetryLogs: eventCount,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  // Authentication
  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username ?? '')
      .trim()
      .toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!username || !password) {
      res.status(400).json({ ok: false, error: 'Username and password are required.' });
      return;
    }

    const user = db
      .prepare(
        'SELECT id, username, password_hash, role, display_name FROM users WHERE username = ?'
      )
      .get(username) as
      | {
          id: number;
          username: string;
          password_hash: string;
          role: 'admin' | 'operator';
          display_name: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ ok: false, error: 'Invalid username or password.' });
      return;
    }

    res.json({
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        displayName: user.display_name,
      },
    });
  });

  // Inventory CRUD (SQLite)
  app.get('/api/inventory', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, sku, name, category, tote_id as toteId, epc, quantity,
                min_threshold as minThreshold, zone, unit_price as unitPrice,
                status, updated_at as updatedAt
         FROM inventory_items
         ORDER BY id DESC`
      )
      .all();
    res.json({ ok: true, items: rows });
  });

  app.post('/api/inventory', (req, res) => {
    try {
      const sku = String(req.body?.sku ?? '')
        .trim()
        .toUpperCase();
      const name = String(req.body?.name ?? '').trim();
      const category = String(req.body?.category ?? 'General').trim();
      const toteId = String(req.body?.toteId ?? 'TOTE-001')
        .trim()
        .toUpperCase();
      const epc = String(req.body?.epc ?? 'EPC0000')
        .trim()
        .toUpperCase();
      const quantity = Math.max(0, Math.round(Number(req.body?.quantity ?? 0)));
      const minThreshold = Math.max(
        0,
        Math.round(Number(req.body?.minThreshold ?? 10))
      );
      const zone = String(req.body?.zone ?? 'Steel Rack').trim();
      const unitPrice = Math.max(0, Number(req.body?.unitPrice ?? 0));

      if (!sku || !name) {
        res.status(400).json({ ok: false, error: 'SKU and Item Name are required.' });
        return;
      }

      const existing = db
        .prepare('SELECT id FROM inventory_items WHERE sku = ?')
        .get(sku);
      if (existing) {
        res.status(409).json({ ok: false, error: `SKU ${sku} already exists.` });
        return;
      }

      const status = computeInventoryStatus(quantity, minThreshold, zone);
      const nowIso = new Date().toISOString();

      const result = db
        .prepare(
          `INSERT INTO inventory_items (
            sku, name, category, tote_id, epc, quantity, min_threshold, zone, unit_price, status, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          sku,
          name,
          category,
          toteId,
          epc,
          quantity,
          minThreshold,
          zone,
          unitPrice,
          status,
          nowIso
        );

      if (status === 'Low Stock' || status === 'Out of Stock') {
        db.prepare(
          `INSERT INTO alerts (title, message, severity, category, source, acknowledged, created_at)
           VALUES (?, ?, ?, 'Inventory', ?, 0, ?)`
        ).run(
          `${status}: ${name}`,
          `${sku} (${toteId}) has ${quantity} units remaining (threshold: ${minThreshold}).`,
          status === 'Out of Stock' ? 'critical' : 'warning',
          sku,
          nowIso
        );
      }

      const created = db
        .prepare(
          `SELECT id, sku, name, category, tote_id as toteId, epc, quantity,
                  min_threshold as minThreshold, zone, unit_price as unitPrice,
                  status, updated_at as updatedAt
           FROM inventory_items WHERE id = ?`
        )
        .get(result.lastInsertRowid);

      res.status(201).json({ ok: true, item: created });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  app.put('/api/inventory/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = db
        .prepare('SELECT * FROM inventory_items WHERE id = ?')
        .get(id) as Record<string, unknown> | undefined;

      if (!existing) {
        res.status(404).json({ ok: false, error: 'Inventory item not found.' });
        return;
      }

      const sku = String(req.body?.sku ?? existing.sku)
        .trim()
        .toUpperCase();
      const name = String(req.body?.name ?? existing.name).trim();
      const category = String(req.body?.category ?? existing.category).trim();
      const toteId = String(req.body?.toteId ?? existing.tote_id)
        .trim()
        .toUpperCase();
      const epc = String(req.body?.epc ?? existing.epc)
        .trim()
        .toUpperCase();
      const quantity = Math.max(
        0,
        Math.round(Number(req.body?.quantity ?? existing.quantity))
      );
      const minThreshold = Math.max(
        0,
        Math.round(Number(req.body?.minThreshold ?? existing.min_threshold))
      );
      const zone = String(req.body?.zone ?? existing.zone).trim();
      const unitPrice = Math.max(
        0,
        Number(req.body?.unitPrice ?? existing.unit_price)
      );

      const status = computeInventoryStatus(quantity, minThreshold, zone);
      const nowIso = new Date().toISOString();

      db.prepare(
        `UPDATE inventory_items
         SET sku = ?, name = ?, category = ?, tote_id = ?, epc = ?,
             quantity = ?, min_threshold = ?, zone = ?, unit_price = ?,
             status = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        sku,
        name,
        category,
        toteId,
        epc,
        quantity,
        minThreshold,
        zone,
        unitPrice,
        status,
        nowIso,
        id
      );

      if (
        (status === 'Low Stock' || status === 'Out of Stock') &&
        existing.status !== status
      ) {
        db.prepare(
          `INSERT INTO alerts (title, message, severity, category, source, acknowledged, created_at)
           VALUES (?, ?, ?, 'Inventory', ?, 0, ?)`
        ).run(
          `${status}: ${name}`,
          `${sku} (${toteId}) updated to ${quantity} units (threshold: ${minThreshold}).`,
          status === 'Out of Stock' ? 'critical' : 'warning',
          sku,
          nowIso
        );
      }

      const updated = db
        .prepare(
          `SELECT id, sku, name, category, tote_id as toteId, epc, quantity,
                  min_threshold as minThreshold, zone, unit_price as unitPrice,
                  status, updated_at as updatedAt
           FROM inventory_items WHERE id = ?`
        )
        .get(id);

      res.json({ ok: true, item: updated });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  app.delete('/api/inventory/:id', (req, res) => {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM inventory_items WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ ok: false, error: 'Inventory item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Totes Persistence (SQLite)
  app.get('/api/totes', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT tote_id as toteId, epc, ble_id as bleId, battery_pct as batteryPct,
                location, status, slot_index as slotIndex, beacon_model as beaconModel,
                has_temp_sensor as hasTempSensor, last_rssi_dbm as lastRssiDbm,
                last_decision as lastDecision
         FROM totes
         ORDER BY tote_id ASC`
      )
      .all()
      .map((r: Record<string, unknown>) => ({
        ...r,
        hasTempSensor: Boolean(r.hasTempSensor),
      }));
    res.json({ ok: true, totes: rows });
  });

  app.post('/api/totes', (req, res) => {
    try {
      const toteId = String(req.body?.toteId ?? '')
        .trim()
        .toUpperCase();
      const epc = String(req.body?.epc ?? '')
        .trim()
        .toUpperCase();
      const bleId = String(req.body?.bleId ?? '')
        .trim()
        .toUpperCase();
      const location = String(req.body?.location ?? 'Steel Rack');
      const hasTempSensor = req.body?.hasTempSensor ? 1 : 0;

      if (!toteId || !epc || !bleId) {
        res.status(400).json({ ok: false, error: 'All fields are required.' });
        return;
      }

      const dup = db
        .prepare(
          'SELECT tote_id FROM totes WHERE tote_id = ? OR epc = ? OR ble_id = ?'
        )
        .get(toteId, epc, bleId);
      if (dup) {
        res.status(409).json({
          ok: false,
          error: 'Tote ID, EPC, and BLE ID must each be unique.',
        });
        return;
      }

      const countRow = db
        .prepare('SELECT COUNT(*) as c FROM totes WHERE location = ?')
        .get(location) as { c: number };

      const lastRssi = location === 'Moving Cart' ? -63 : -75;

      db.prepare(
        `INSERT INTO totes (
          tote_id, epc, ble_id, battery_pct, location, status,
          slot_index, beacon_model, has_temp_sensor, last_rssi_dbm, last_decision
        ) VALUES (?, ?, ?, 100, ?, 'Online', ?, 'GAO-IMU-B3', ?, ?, 'Idle')`
      ).run(toteId, epc, bleId, location, countRow.c, hasTempSensor, lastRssi);

      res.status(201).json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  app.patch('/api/totes/:toteId/location', (req, res) => {
    const toteId = String(req.params.toteId ?? '').toUpperCase();
    const location = String(req.body?.location ?? '');
    if (location !== 'Moving Cart' && location !== 'Steel Rack') {
      res.status(400).json({ ok: false, error: 'Invalid location.' });
      return;
    }
    db.prepare('UPDATE totes SET location = ? WHERE tote_id = ?').run(
      location,
      toteId
    );
    res.json({ ok: true });
  });

  // Alerts CRUD (SQLite)
  app.get('/api/alerts', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, title, message, severity, category, source,
                acknowledged, created_at as createdAt
         FROM alerts
         ORDER BY acknowledged ASC, id DESC`
      )
      .all()
      .map((r: Record<string, unknown>) => ({
        ...r,
        acknowledged: Boolean(r.acknowledged),
      }));
    res.json({ ok: true, alerts: rows });
  });

  app.post('/api/alerts', (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    const severity = ['critical', 'warning', 'info'].includes(req.body?.severity)
      ? String(req.body.severity)
      : 'warning';
    const category = String(req.body?.category ?? 'System').trim();
    const source = String(req.body?.source ?? 'Portal Door 01').trim();
    if (!title || !message) {
      res.status(400).json({ ok: false, error: 'Title and message are required.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO alerts (title, message, severity, category, source, acknowledged, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      )
      .run(title, message, severity, category, source, nowIso);
    const created = db
      .prepare(
        `SELECT id, title, message, severity, category, source, acknowledged, created_at as createdAt
         FROM alerts WHERE id = ?`
      )
      .get(info.lastInsertRowid) as Record<string, unknown>;
    res.status(201).json({
      ok: true,
      alert: { ...created, acknowledged: Boolean(created.acknowledged) },
    });
  });

  app.patch('/api/alerts/:id/ack', (req, res) => {
    const id = Number(req.params.id);
    const ack = req.body?.acknowledged === false ? 0 : 1;
    db.prepare('UPDATE alerts SET acknowledged = ? WHERE id = ?').run(ack, id);
    res.json({ ok: true });
  });

  app.post('/api/alerts/ack-all', (_req, res) => {
    db.prepare('UPDATE alerts SET acknowledged = 1 WHERE acknowledged = 0').run();
    res.json({ ok: true });
  });

  app.delete('/api/alerts/:id', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM alerts WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Telemetry Logs (SQLite)
  app.get('/api/telemetry', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, timestamp, epoch_ms as epochMs, tote_id as toteId, epc, ble_id as bleId,
                antenna, aoa_angle_deg as aoaAngleDeg, rssi_dbm as rssiDbm,
                read_count as readCount, ble_motion as bleMotion, ir_state as irState,
                decision, confidence, latency_ms as latencyMs, reason
         FROM telemetry_logs
         ORDER BY epoch_ms DESC
         LIMIT 100`
      )
      .all();
    res.json({ ok: true, logs: rows });
  });

  app.post('/api/telemetry', (req, res) => {
    const evt = req.body;
    if (!evt?.id || !evt?.toteId) {
      res.status(400).json({ ok: false, error: 'Invalid telemetry payload.' });
      return;
    }
    db.prepare(
      `INSERT OR IGNORE INTO telemetry_logs (
        id, timestamp, epoch_ms, tote_id, epc, ble_id, antenna, aoa_angle_deg,
        rssi_dbm, read_count, ble_motion, ir_state, decision, confidence, latency_ms, reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      String(evt.id),
      String(evt.timestamp ?? ''),
      Number(evt.epochMs ?? Date.now()),
      String(evt.toteId),
      String(evt.epc ?? ''),
      String(evt.bleId ?? ''),
      String(evt.antenna ?? 'P1'),
      Number(evt.aoaAngleDeg ?? 0),
      Number(evt.rssiDbm ?? -65),
      Number(evt.readCount ?? 1),
      String(evt.bleMotion ?? 'Unknown'),
      String(evt.irState ?? 'Idle'),
      String(evt.decision ?? 'Rejected'),
      Number(evt.confidence ?? 0.5),
      Number(evt.latencyMs ?? 45),
      String(evt.reason ?? '')
    );
    res.status(201).json({ ok: true });
  });

  // Frontend serving: Vite middleware in dev, dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`WMS server running at http://localhost:${PORT}/ (SQLite: ${DB_PATH})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WMS server:', err);
  process.exit(1);
});
