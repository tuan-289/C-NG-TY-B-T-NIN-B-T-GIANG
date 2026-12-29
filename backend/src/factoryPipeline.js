import { db } from './db.js';

export const PRODUCTION_STEPS = [
  { step: 1, name: 'Tiếp nhận đơn sản xuất', workshop: 'Trung tâm Điều hành Sản xuất' },
  { step: 2, name: 'Chuẩn bị linh kiện', workshop: 'Kho Linh Kiện EV' },
  { step: 3, name: 'Dập và tạo hình thân xe', workshop: 'Xưởng Dập Thân Xe' },
  { step: 4, name: 'Hàn thân xe', workshop: 'Xưởng Hàn Thân Xe' },
  { step: 5, name: 'Sơn và hoàn thiện', workshop: 'Xưởng Sơn và Hoàn Thiện' },
  { step: 6, name: 'Lắp ráp động cơ điện và pin', workshop: 'Xưởng Lắp Ráp Pin & Động Cơ Điện' },
  { step: 7, name: 'Lắp ráp tổng thể', workshop: 'Xưởng Lắp Ráp Tổng Thể' },
  { step: 8, name: 'Kiểm tra chất lượng', workshop: 'Xưởng Kiểm Tra Chất Lượng' },
  { step: 9, name: 'Nhập kho thành phẩm', workshop: 'Kho Thành Phẩm & Khu Xuất Xưởng' },
  { step: 10, name: 'Điều phối xe vận chuyển', workshop: 'Khu Xuất Xưởng' },
  { step: 11, name: 'Vận chuyển đến trụ sở chính', workshop: 'Đường Vận Chuyển AT' },
  { step: 12, name: 'Tiếp nhận tại showroom', workshop: 'Showroom Tầng 1 – Trụ Sở' }
];

function addEvent(eventType, title, detail, refId = null) {
  db.prepare(`
    INSERT INTO FactoryEvents (eventType, title, detail, refId, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(eventType, title, detail, refId, new Date().toISOString());
}

export function initFactoryPipelineSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS CarrierTrucks (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      status TEXT NOT NULL DEFAULT 'available',
      currentShipmentId TEXT,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS EvShipments (
      id TEXT PRIMARY KEY,
      shipmentCode TEXT NOT NULL UNIQUE,
      truckId TEXT NOT NULL,
      unitIdsJson TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'loading',
      note TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      departedAt TEXT,
      deliveredAt TEXT
    );

    CREATE TABLE IF NOT EXISTS EvUnits (
      id TEXT PRIMARY KEY,
      unitCode TEXT NOT NULL UNIQUE,
      productionOrderId TEXT,
      modelName TEXT NOT NULL,
      colorName TEXT NOT NULL,
      colorHex TEXT NOT NULL,
      currentStep INTEGER NOT NULL DEFAULT 1,
      stepName TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      qcNote TEXT NOT NULL DEFAULT '',
      shipmentId TEXT,
      soldToCustomer TEXT,
      createdAt TEXT NOT NULL,
      completedAt TEXT,
      receivedAt TEXT,
      soldAt TEXT,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS FactoryEvents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      eventType TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      refId TEXT,
      createdAt TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  const truckCount = db.prepare('SELECT COUNT(*) AS c FROM CarrierTrucks').get().c;
  if (truckCount === 0) {
    const ins = db.prepare('INSERT INTO CarrierTrucks VALUES (?, ?, ?, ?, ?, ?, ?)');
    ins.run('TRUCK-01', 'XE-TAI-01', 'Đầu kéo AT Carrier 01 (2 tầng · 4 xe)', 4, 'available', null, now);
    ins.run('TRUCK-02', 'XE-TAI-02', 'Đầu kéo AT Carrier 02 (2 tầng · 4 xe)', 4, 'available', null, now);
    ins.run('TRUCK-03', 'XE-TAI-03', 'Xe vận chuyển nhanh AT 03 (2 xe)', 2, 'available', null, now);
  }

  // Seed realistic initial EV pipeline units ONLY when table is empty (never overwrites user work!)
  const unitCount = db.prepare('SELECT COUNT(*) AS c FROM EvUnits').get().c;
  if (unitCount === 0) {
    const ins = db.prepare(`
      INSERT INTO EvUnits (id, unitCode, productionOrderId, modelName, colorName, colorHex, currentStep, stepName, status, qcNote, shipmentId, soldToCustomer, createdAt, completedAt, receivedAt, soldAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const seeds = [
      ['ev-seed-1', 'AT-2026-0001', 'AT S1', 'Xám Titan', '#64748B', 9, PRODUCTION_STEPS[8].name, 'warehouse', 'Đạt chuẩn 99/100 · pin & điện OK'],
      ['ev-seed-2', 'AT-2026-0002', 'AT X1', 'Xanh Điện AT', '#0284C7', 9, PRODUCTION_STEPS[8].name, 'warehouse', 'Đạt chuẩn 98/100 · sẵn sàng xuất xưởng'],
      ['ev-seed-3', 'AT-2026-0003', 'AT R1', 'Đỏ Thể Thao', '#DC2626', 8, PRODUCTION_STEPS[7].name, 'qc_pending', 'Đang quét thân xe & test phanh điện tử'],
      ['ev-seed-4', 'AT-2026-0004', 'AT M1', 'Bạc Kim Loại', '#CBD5E1', 6, PRODUCTION_STEPS[5].name, 'producing', ''],
      ['ev-seed-5', 'AT-2026-0005', 'AT T1', 'Đen Titanium', '#111827', 4, PRODUCTION_STEPS[3].name, 'producing', ''],
      ['ev-seed-6', 'AT-2026-0006', 'AT S1', 'Trắng Ngọc Trai', '#F8FAFC', 12, PRODUCTION_STEPS[11].name, 'showroom', 'Đã nhập showroom tầng 1']
    ];
    for (const [id, code, model, cName, cHex, step, sName, st, note] of seeds) {
      ins.run(id, code, null, model, cName, cHex, step, sName, st, note, null, null, now, step >= 9 ? now : null, step === 12 ? now : null, null, now);
    }
    addEvent('system', 'Khởi tạo dây chuyền sản xuất EV', 'Sẵn sàng vận hành 8 xưởng sản xuất thuần điện và 3 xe tải chuyên dụng AT Carrier.');
  }
}

function adjustCarInventory(modelName, delta) {
  const car = db.prepare('SELECT id FROM Cars WHERE model = ? LIMIT 1').get(modelName);
  if (!car) return;
  const inv = db.prepare('SELECT id, quantity FROM CarInventory WHERE carId = ? LIMIT 1').get(car.id);
  if (inv) {
    db.prepare('UPDATE CarInventory SET quantity = MAX(0, quantity + ?) WHERE id = ?').run(delta, inv.id);
  }
}

export function registerFactoryPipelineRoutes(app) {
  // === 1. FULL LIVE FACTORY OVERVIEW ===
  app.get('/api/factory/overview', (_req, res) => {
    const units = db.prepare('SELECT * FROM EvUnits ORDER BY updatedAt DESC, unitCode ASC').all();
    const trucks = db.prepare('SELECT * FROM CarrierTrucks ORDER BY code ASC').all();
    const shipments = db.prepare('SELECT * FROM EvShipments ORDER BY createdAt DESC LIMIT 30').all();
    const events = db.prepare('SELECT * FROM FactoryEvents ORDER BY id DESC LIMIT 40').all();

    const stats = {
      pending: 0,
      producing: 0,
      paused: 0,
      qc_pending: 0,
      qc_failed: 0,
      warehouse: 0,
      loading: 0,
      in_transit: 0,
      unloading: 0,
      showroom: 0,
      sold: 0,
      total: units.length
    };
    for (const u of units) {
      if (stats[u.status] !== undefined) stats[u.status] += 1;
    }

    res.json({
      steps: PRODUCTION_STEPS,
      stats,
      units,
      trucks,
      shipments: shipments.map((s) => ({ ...s, unitIds: JSON.parse(s.unitIdsJson || '[]') })),
      events
    });
  });

  // === 2. CREATE REAL PRODUCTION ORDER (spawns individual EvUnits at Step 1!) ===
  app.post('/api/factory/orders', (req, res) => {
    const { modelName = 'AT S1', colorName = 'Xám Titan', colorHex = '#64748B', quantity = 1 } = req.body || {};
    const qty = Math.max(1, Math.min(8, Number(quantity) || 1));
    const allowed = ['AT S1', 'AT X1', 'AT R1', 'AT M1', 'AT T1'];
    if (!allowed.includes(modelName)) {
      return res.status(400).json({ error: 'Mẫu xe không hợp lệ. Chỉ hỗ trợ AT S1, AT X1, AT R1, AT M1, AT T1.' });
    }

    const now = new Date().toISOString();
    const poId = `po-${Date.now()}`;
    const orderCode = `SX-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    db.prepare(`
      INSERT INTO ProductionOrders (id, orderCode, carId, modelName, color, quantity, lineName, stage, progress, status, supervisorId, updatedAt, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(poId, orderCode, null, modelName, colorHex, qty, 'Dây chuyền EV tự động AT', PRODUCTION_STEPS[0].name, 8, 'Chờ bắt đầu', 'emp-07', now, now);

    const baseCnt = db.prepare('SELECT COUNT(*) AS c FROM EvUnits').get().c;
    const insUnit = db.prepare(`
      INSERT INTO EvUnits (id, unitCode, productionOrderId, modelName, colorName, colorHex, currentStep, stepName, status, qcNote, shipmentId, soldToCustomer, createdAt, completedAt, receivedAt, soldAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const createdUnits = [];
    for (let i = 0; i < qty; i++) {
      const uid = `ev-${Date.now()}-${i}`;
      const uCode = `AT-2026-${String(baseCnt + i + 1).padStart(4, '0')}`;
      insUnit.run(uid, uCode, poId, modelName, colorName, colorHex, 1, PRODUCTION_STEPS[0].name, 'pending', '', null, null, now, null, null, null, now);
      createdUnits.push(uCode);
    }

    addEvent('order', `Tạo lệnh sản xuất ${orderCode}`, `${qty} xe ${modelName} (${colorName}): ${createdUnits.join(', ')}`, poId);
    res.status(201).json({ ok: true, orderCode, createdUnits });
  });

  // === 3. START / PAUSE / RESUME / ADVANCE UNIT ===
  app.post('/api/factory/units/:id/start', (req, res) => {
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.status !== 'pending' && u.status !== 'paused') {
      return res.status(400).json({ error: 'Chỉ có thể bắt đầu xe đang chờ hoặc tạm dừng.' });
    }
    const nextStep = u.currentStep < 2 ? 2 : u.currentStep;
    db.prepare('UPDATE EvUnits SET currentStep=?, stepName=?, status=?, updatedAt=? WHERE id=?').run(
      nextStep, PRODUCTION_STEPS[nextStep - 1].name, 'producing', new Date().toISOString(), u.id
    );
    addEvent('start', `Bắt đầu sản xuất ${u.unitCode}`, `${u.modelName} chuyển vào bước ${nextStep}: ${PRODUCTION_STEPS[nextStep - 1].name}`, u.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/units/:id/pause', (req, res) => {
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.status !== 'producing') return res.status(400).json({ error: 'Chỉ tạm dừng được xe đang sản xuất.' });
    db.prepare('UPDATE EvUnits SET status=?, updatedAt=? WHERE id=?').run('paused', new Date().toISOString(), u.id);
    addEvent('pause', `Tạm dừng ${u.unitCode}`, `Dừng tại bước ${u.currentStep}: ${u.stepName}`, u.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/units/:id/resume', (req, res) => {
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.status !== 'paused' && u.status !== 'qc_failed') {
      return res.status(400).json({ error: 'Xe không ở trạng thái tạm dừng hoặc lỗi kiểm định.' });
    }
    const st = u.currentStep === 8 ? 'qc_pending' : 'producing';
    db.prepare('UPDATE EvUnits SET status=?, updatedAt=? WHERE id=?').run(st, new Date().toISOString(), u.id);
    addEvent('resume', `Tiếp tục sản xuất ${u.unitCode}`, `Tiếp tục tại bước ${u.currentStep}: ${u.stepName}`, u.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/units/:id/advance', (req, res) => {
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.status !== 'producing' && u.status !== 'pending') {
      return res.status(400).json({ error: 'Không thể chuyển bước khi xe đang tạm dừng, lỗi QC hoặc đã xuất xưởng.' });
    }
    if (u.currentStep >= 8) {
      return res.status(400).json({ error: 'Xe đang ở bước Kiểm tra chất lượng. Vui lòng dùng nút ĐẠT / LỖI QC.' });
    }
    const nextStep = u.currentStep + 1;
    const nextStatus = nextStep === 8 ? 'qc_pending' : 'producing';
    db.prepare('UPDATE EvUnits SET currentStep=?, stepName=?, status=?, updatedAt=? WHERE id=?').run(
      nextStep, PRODUCTION_STEPS[nextStep - 1].name, nextStatus, new Date().toISOString(), u.id
    );
    addEvent('advance', `${u.unitCode} → Bước ${nextStep}`, `${PRODUCTION_STEPS[nextStep - 1].name} (${PRODUCTION_STEPS[nextStep - 1].workshop})`, u.id);
    res.json({ ok: true, currentStep: nextStep, status: nextStatus });
  });

  // === 4. QUALITY CONTROL (Step 8 → Step 9 Warehouse OR qc_failed!) ===
  app.post('/api/factory/units/:id/qc', (req, res) => {
    const { passed = true, note = '' } = req.body || {};
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.currentStep !== 8 || (u.status !== 'qc_pending' && u.status !== 'qc_failed')) {
      return res.status(400).json({ error: 'Xe chưa đến bước Kiểm tra chất lượng (Bước 8).' });
    }

    const now = new Date().toISOString();
    const checkId = `qc-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
    const checkCode = `QC-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`;
    db.prepare('INSERT INTO QualityChecks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      checkId, checkCode, u.productionOrderId, u.modelName, u.unitCode, 'emp-08',
      passed ? 1 : 0, passed ? 1 : 0, passed ? 1 : 0, passed ? 98 : 68,
      passed ? 'Đạt chuẩn' : 'Cần kiểm tra lại', note || (passed ? 'Đạt mọi tiêu chuẩn pin & an toàn EV' : 'Phát hiện lỗi kiểm định kỹ thuật'), now
    );

    if (passed) {
      db.prepare('UPDATE EvUnits SET currentStep=9, stepName=?, status=?, qcNote=?, completedAt=?, updatedAt=? WHERE id=?').run(
        PRODUCTION_STEPS[8].name, 'warehouse', note || 'Đạt chuẩn QC – sẵn sàng xuất xưởng', now, now, u.id
      );
      addEvent('qc_pass', `Đạt QC & nhập kho ${u.unitCode}`, `${u.modelName} đã vào Kho thành phẩm chờ xe tải.`, u.id);
    } else {
      db.prepare('UPDATE EvUnits SET status=?, qcNote=?, updatedAt=? WHERE id=?').run(
        'qc_failed', note || 'Lỗi QC – tạm khóa xuất xưởng', now, u.id
      );
      addEvent('qc_fail', `Lỗi kiểm định ${u.unitCode}`, note || 'Xe bị giữ lại tại Xưởng Kiểm tra Chất lượng để khắc phục.', u.id);
    }
    res.json({ ok: true, passed });
  });

  // === 5. CREATE TRANSPORT SHIPMENT (STRICT VALIDATION: warehouse ONLY + free truck + capacity!) ===
  app.post('/api/factory/shipments', (req, res) => {
    const { unitIds = [], truckId = 'TRUCK-01', note = '' } = req.body || {};
    if (!Array.isArray(unitIds) || unitIds.length === 0) {
      return res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 xe đạt kiểm định trong kho thành phẩm.' });
    }
    const truck = db.prepare('SELECT * FROM CarrierTrucks WHERE id = ?').get(truckId);
    if (!truck) return res.status(404).json({ error: 'Không tìm thấy xe tải vận chuyển.' });
    if (truck.status !== 'available') {
      return res.status(400).json({ error: `Xe tải ${truck.code} đang bận (${truck.status}). Vui lòng chọn xe khác.` });
    }
    if (unitIds.length > truck.capacity) {
      return res.status(400).json({ error: `Xe tải ${truck.code} chỉ chở tối đa ${truck.capacity} xe.` });
    }

    const placeholders = unitIds.map(() => '?').join(',');
    const units = db.prepare(`SELECT * FROM EvUnits WHERE id IN (${placeholders})`).all(...unitIds);
    if (units.length !== unitIds.length) {
      return res.status(400).json({ error: 'Một số mã xe không tồn tại.' });
    }
    const invalid = units.find((u) => u.status !== 'warehouse');
    if (invalid) {
      return res.status(400).json({ error: `Xe ${invalid.unitCode} chưa đạt kiểm định hoặc không nằm trong kho thành phẩm!` });
    }

    const now = new Date().toISOString();
    const sid = `sh-${Date.now()}`;
    const sCode = `VC-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    db.prepare('INSERT INTO EvShipments VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      sid, sCode, truck.id, JSON.stringify(unitIds), 'loading', note, now, null, null
    );
    db.prepare('UPDATE CarrierTrucks SET status=?, currentShipmentId=?, updatedAt=? WHERE id=?').run('loading', sid, now, truck.id);

    const upd = db.prepare('UPDATE EvUnits SET currentStep=10, stepName=?, status=?, shipmentId=?, updatedAt=? WHERE id=?');
    for (const u of units) {
      upd.run(PRODUCTION_STEPS[9].name, 'loading', sid, now, u.id);
    }

    addEvent('shipment', `Tạo lệnh vận chuyển ${sCode}`, `${truck.code} đang xếp ${units.length} xe: ${units.map((u) => u.unitCode).join(', ')}`, sid);
    res.status(201).json({ ok: true, id: sid, shipmentCode: sCode });
  });

  app.post('/api/factory/shipments/:id/depart', (req, res) => {
    const sh = db.prepare('SELECT * FROM EvShipments WHERE id = ?').get(req.params.id);
    if (!sh) return res.status(404).json({ error: 'Không tìm thấy chuyến vận chuyển.' });
    if (sh.status !== 'loading' && sh.status !== 'interrupted') {
      return res.status(400).json({ error: 'Chuyến xe không ở trạng thái chờ xuất phát.' });
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE EvShipments SET status=?, departedAt=? WHERE id=?').run('in_transit', now, sh.id);
    db.prepare('UPDATE CarrierTrucks SET status=?, updatedAt=? WHERE id=?').run('in_transit', now, sh.truckId);
    for (const uid of JSON.parse(sh.unitIdsJson || '[]')) {
      db.prepare('UPDATE EvUnits SET currentStep=11, stepName=?, status=?, updatedAt=? WHERE id=?').run(
        PRODUCTION_STEPS[10].name, 'in_transit', now, uid
      );
    }
    addEvent('depart', `Xuất phát chuyến ${sh.shipmentCode}`, 'Xe tải AT Carrier đang di chuyển thẳng ngang sang Trụ sở chính.', sh.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/shipments/:id/interrupt', (req, res) => {
    const sh = db.prepare('SELECT * FROM EvShipments WHERE id = ?').get(req.params.id);
    if (!sh) return res.status(404).json({ error: 'Không tìm thấy chuyến hàng.' });
    if (sh.status !== 'in_transit') return res.status(400).json({ error: 'Chỉ tạm gián đoạn chuyến đang di chuyển.' });
    db.prepare('UPDATE EvShipments SET status=? WHERE id=?').run('interrupted', sh.id);
    addEvent('interrupt', `Gián đoạn vận chuyển ${sh.shipmentCode}`, 'Chuyến xe tạm dừng trên tuyến đường nối Nhà máy – Trụ sở.', sh.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/shipments/:id/unload', (req, res) => {
    const sh = db.prepare('SELECT * FROM EvShipments WHERE id = ?').get(req.params.id);
    if (!sh) return res.status(404).json({ error: 'Không tìm thấy chuyến hàng.' });
    if (sh.status !== 'in_transit') return res.status(400).json({ error: 'Xe tải chưa đến trụ sở.' });
    const now = new Date().toISOString();
    db.prepare('UPDATE EvShipments SET status=? WHERE id=?').run('unloading', sh.id);
    db.prepare('UPDATE CarrierTrucks SET status=?, updatedAt=? WHERE id=?').run('unloading', now, sh.truckId);
    for (const uid of JSON.parse(sh.unitIdsJson || '[]')) {
      db.prepare('UPDATE EvUnits SET status=?, updatedAt=? WHERE id=?').run('unloading', now, uid);
    }
    addEvent('unload', `Dỡ xe chuyến ${sh.shipmentCode}`, 'Xe tải hạ dốc thủy lực, dỡ xe điện tại cửa tiếp nhận Showroom.', sh.id);
    res.json({ ok: true });
  });

  app.post('/api/factory/shipments/:id/receive', (req, res) => {
    const sh = db.prepare('SELECT * FROM EvShipments WHERE id = ?').get(req.params.id);
    if (!sh) return res.status(404).json({ error: 'Không tìm thấy chuyến hàng.' });
    if (sh.status === 'delivered') return res.status(400).json({ error: 'Chuyến hàng đã được tiếp nhận trước đó (tránh nhập trùng!).' });
    if (sh.status !== 'unloading' && sh.status !== 'in_transit') {
      return res.status(400).json({ error: 'Xe tải chưa đến trụ sở để tiếp nhận.' });
    }
    const now = new Date().toISOString();
    const ids = JSON.parse(sh.unitIdsJson || '[]');
    db.prepare('UPDATE EvShipments SET status=?, deliveredAt=? WHERE id=?').run('delivered', now, sh.id);
    db.prepare('UPDATE CarrierTrucks SET status=?, currentShipmentId=NULL, updatedAt=? WHERE id=?').run('available', now, sh.truckId);
    for (const uid of ids) {
      const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(uid);
      if (!u || u.status === 'showroom' || u.status === 'sold') continue;
      db.prepare('UPDATE EvUnits SET currentStep=12, stepName=?, status=?, receivedAt=?, updatedAt=? WHERE id=?').run(
        PRODUCTION_STEPS[11].name, 'showroom', now, now, uid
      );
      adjustCarInventory(u.modelName, 1);
    }
    addEvent('receive', `Tiếp nhận thành công ${sh.shipmentCode}`, `Đã đưa ${ids.length} xe điện vào kho Showroom tầng 1!`, sh.id);
    res.json({ ok: true });
  });

  // === 6. SELL SHOWROOM EV UNIT (strict validation: showroom ONLY, prevents double-sell!) ===
  app.post('/api/factory/units/:id/sell', (req, res) => {
    const { customerName = 'Khách hàng VIP AT' } = req.body || {};
    const u = db.prepare('SELECT * FROM EvUnits WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy mã xe.' });
    if (u.status !== 'showroom') {
      return res.status(400).json({ error: 'Không thể bán xe chưa có trong kho Showroom hoặc đã bán trước đó!' });
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE EvUnits SET status=?, soldToCustomer=?, soldAt=?, updatedAt=? WHERE id=?').run(
      'sold', customerName.trim(), now, now, u.id
    );
    adjustCarInventory(u.modelName, -1);
    addEvent('sale', `Đã bán ${u.unitCode}`, `${u.modelName} (${u.colorName}) bàn giao cho ${customerName.trim()}`, u.id);
    res.json({ ok: true });
  });
}
