import { db } from './db.js';

function logActivity(actor, action, targetType, targetId, detail) {
  db.prepare(`
    INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actor, action, targetType, targetId || null, detail, new Date().toISOString());
}

export function registerMotorsRoutes(app) {
  // === CHAIRMAN PROFILE (Separate from 41 employees!) ===
  app.get('/api/chairman', (_req, res) => {
    const profile = db.prepare('SELECT * FROM ChairmanProfile WHERE id = 1').get();
    res.json(profile || null);
  });

  // === CORPORATE OVERVIEW EXTENDED STATS ===
  app.get('/api/corporate/summary', (_req, res) => {
    const chairman = db.prepare('SELECT * FROM ChairmanProfile WHERE id = 1').get();
    const empTotal = db.prepare('SELECT COUNT(*) AS c FROM Employees').get().c;
    const hqStaff = db.prepare("SELECT COUNT(*) AS c FROM Employees WHERE roomId NOT LIKE 'room-f%'").get().c;
    const factoryStaff = db.prepare("SELECT COUNT(*) AS c FROM Employees WHERE roomId LIKE 'room-f%'").get().c;
    const prodActive = db.prepare("SELECT COALESCE(SUM(quantity), 0) AS c FROM ProductionOrders WHERE status != 'Đã xuất xưởng'").get().c;
    const qcPass = db.prepare("SELECT COUNT(*) AS c FROM QualityChecks WHERE status = 'Đạt chuẩn'").get().c;
    const qcTotal = db.prepare('SELECT COUNT(*) AS c FROM QualityChecks').get().c;
    const compLow = db.prepare('SELECT COUNT(*) AS c FROM Components WHERE quantity <= minStock').get().c;
    const rdCount = db.prepare('SELECT COUNT(*) AS c FROM RdProjects').get().c;
    const warrantyOpen = db.prepare("SELECT COUNT(*) AS c FROM EvWarranties WHERE status != 'Hoàn thành'").get().c;
    const bevStock = db.prepare('SELECT COALESCE(SUM(quantity), 0) AS c FROM CarInventory').get().c;

    res.json({
      chairman,
      staff: { total: empTotal, hq: hqStaff, factory: factoryStaff },
      factory: { activeUnits: prodActive, qcPass, qcTotal, lowComponents: compLow, rdProjects: rdCount },
      sales: { bevStock, openWarranties: warrantyOpen }
    });
  });

  // === R&D PROJECTS CRUD ===
  app.get('/api/rd-projects', (_req, res) => {
    res.json(db.prepare(`
      SELECT r.*, e.name AS leadName
      FROM RdProjects r
      LEFT JOIN Employees e ON r.leadEmployeeId = e.id
      ORDER BY r.code ASC
    `).all());
  });
  app.post('/api/rd-projects', (req, res) => {
    const now = new Date().toISOString();
    const { name, targetModel = 'AT S1', phase = 'Khởi tạo', leadEmployeeId = 'emp-04', budgetVnd = 500000000, progress = 10, status = 'Đang nghiên cứu', summary = '' } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Vui lòng nhập tên dự án R&D' });
    const id = `rd-${Date.now()}`;
    const code = `RD-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
    db.prepare('INSERT INTO RdProjects VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, code, name.trim(), targetModel, phase, leadEmployeeId, Number(budgetVnd) || 0, Number(progress) || 0, status, summary, now);
    logActivity('Chủ tịch Nguyễn Anh Tuấn', 'Thêm dự án R&D', 'RdProject', id, `${code} · ${name.trim()}`);
    res.status(201).json(db.prepare('SELECT * FROM RdProjects WHERE id = ?').get(id));
  });
  app.patch('/api/rd-projects/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM RdProjects WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy dự án R&D' });
    const { progress = row.progress, status = row.status, phase = row.phase, summary = row.summary } = req.body;
    db.prepare('UPDATE RdProjects SET progress=?, status=?, phase=?, summary=?, updatedAt=? WHERE id=?').run(Number(progress), status, phase, summary, new Date().toISOString(), req.params.id);
    res.json(db.prepare('SELECT * FROM RdProjects WHERE id = ?').get(req.params.id));
  });
  app.delete('/api/rd-projects/:id', (req, res) => {
    db.prepare('DELETE FROM RdProjects WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // === PRODUCTION ORDERS CRUD ===
  app.get('/api/production-orders', (_req, res) => {
    res.json(db.prepare(`
      SELECT p.*, e.name AS supervisorName
      FROM ProductionOrders p
      LEFT JOIN Employees e ON p.supervisorId = e.id
      ORDER BY p.createdAt DESC
    `).all());
  });
  app.post('/api/production-orders', (req, res) => {
    const now = new Date().toISOString();
    const { modelName, color = '#090D14', quantity = 1, lineName = 'Dây chuyền A1 – Sedan', stage = 'Lắp ráp thân xe', supervisorId = 'emp-07' } = req.body;
    if (!modelName?.trim()) return res.status(400).json({ error: 'Vui lòng chọn dòng xe sản xuất' });
    const id = `po-${Date.now()}`;
    const orderCode = `SX-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
    db.prepare('INSERT INTO ProductionOrders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, orderCode, null, modelName.trim(), color, Number(quantity) || 1, lineName, stage, 15, 'Đang sản xuất', supervisorId, now, now);
    logActivity('Nhà máy EV', 'Tạo lệnh sản xuất', 'ProductionOrder', id, `${orderCode} · ${quantity} xe ${modelName}`);
    res.status(201).json(db.prepare('SELECT * FROM ProductionOrders WHERE id = ?').get(id));
  });
  app.patch('/api/production-orders/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM ProductionOrders WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy lệnh sản xuất' });
    const { stage = row.stage, progress = row.progress, status = row.status } = req.body;
    db.prepare('UPDATE ProductionOrders SET stage=?, progress=?, status=?, updatedAt=? WHERE id=?').run(stage, Number(progress), status, new Date().toISOString(), req.params.id);
    res.json(db.prepare('SELECT * FROM ProductionOrders WHERE id = ?').get(req.params.id));
  });
  app.delete('/api/production-orders/:id', (req, res) => {
    db.prepare('DELETE FROM ProductionOrders WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // === QUALITY CHECKS CRUD ===
  app.get('/api/quality-checks', (_req, res) => {
    res.json(db.prepare(`
      SELECT q.*, e.name AS inspectorName
      FROM QualityChecks q
      LEFT JOIN Employees e ON q.inspectorId = e.id
      ORDER BY q.checkedAt DESC
    `).all());
  });
  app.post('/api/quality-checks', (req, res) => {
    const now = new Date().toISOString();
    const { modelName, vin, inspectorId = 'emp-08', score = 98, status = 'Đạt chuẩn', note = '', batteryOk = 1, powertrainOk = 1, safetyOk = 1 } = req.body;
    if (!modelName?.trim() || !vin?.trim()) return res.status(400).json({ error: 'Vui lòng nhập dòng xe và số VIN' });
    const id = `qc-${Date.now()}`;
    const checkCode = `QC-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
    db.prepare('INSERT INTO QualityChecks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, checkCode, null, modelName.trim(), vin.trim().toUpperCase(), inspectorId, batteryOk ? 1 : 0, powertrainOk ? 1 : 0, safetyOk ? 1 : 0, Number(score), status, note, now);
    res.status(201).json(db.prepare('SELECT * FROM QualityChecks WHERE id = ?').get(id));
  });
  app.delete('/api/quality-checks/:id', (req, res) => {
    db.prepare('DELETE FROM QualityChecks WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // === COMPONENTS & PARTS INVENTORY CRUD ===
  app.get('/api/components', (_req, res) => {
    res.json(db.prepare('SELECT * FROM Components ORDER BY category ASC, sku ASC').all());
  });
  app.post('/api/components', (req, res) => {
    const now = new Date().toISOString();
    const { sku, name, category = 'Pin cao áp', quantity = 10, minStock = 10, unitPriceVnd = 1000000, supplier = 'AT Supply', warehouseZone = 'Kho Linh Kiện A' } = req.body;
    if (!sku?.trim() || !name?.trim()) return res.status(400).json({ error: 'Vui lòng nhập mã SKU và tên linh kiện' });
    const id = `cmp-${Date.now()}`;
    db.prepare('INSERT INTO Components VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, sku.trim().toUpperCase(), name.trim(), category, Number(quantity), Number(minStock), Number(unitPriceVnd), supplier, warehouseZone, now);
    res.status(201).json(db.prepare('SELECT * FROM Components WHERE id = ?').get(id));
  });
  app.patch('/api/components/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM Components WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy linh kiện' });
    const { quantity = row.quantity, unitPriceVnd = row.unitPriceVnd, warehouseZone = row.warehouseZone } = req.body;
    db.prepare('UPDATE Components SET quantity=?, unitPriceVnd=?, warehouseZone=?, updatedAt=? WHERE id=?').run(Number(quantity), Number(unitPriceVnd), warehouseZone, new Date().toISOString(), req.params.id);
    res.json(db.prepare('SELECT * FROM Components WHERE id = ?').get(req.params.id));
  });
  app.delete('/api/components/:id', (req, res) => {
    db.prepare('DELETE FROM Components WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // === EV WARRANTIES CRUD ===
  app.get('/api/warranties', (_req, res) => {
    res.json(db.prepare(`
      SELECT w.*, e.name AS assignedName
      FROM EvWarranties w
      LEFT JOIN Employees e ON w.assignedEmployeeId = e.id
      ORDER BY w.updatedAt DESC
    `).all());
  });
  app.post('/api/warranties', (req, res) => {
    const now = new Date().toISOString();
    const { customerName, modelName, vin, warrantyType = 'Bảo hành Pin 10 năm', issue = '', assignedEmployeeId = 'emp-41', expiryDate = '2036-12-31' } = req.body;
    if (!customerName?.trim() || !modelName?.trim()) return res.status(400).json({ error: 'Vui lòng nhập khách hàng và dòng xe' });
    const id = `wr-${Date.now()}`;
    const claimCode = `BH-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
    db.prepare('INSERT INTO EvWarranties VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, claimCode, customerName.trim(), modelName.trim(), vin || 'AT-BEV-VIN', warrantyType, issue, assignedEmployeeId, 'Đang xử lý', expiryDate, now);
    res.status(201).json(db.prepare('SELECT * FROM EvWarranties WHERE id = ?').get(id));
  });
  app.patch('/api/warranties/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM EvWarranties WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy hồ sơ bảo hành' });
    const { status = row.status, issue = row.issue } = req.body;
    db.prepare('UPDATE EvWarranties SET status=?, issue=?, updatedAt=? WHERE id=?').run(status, issue, new Date().toISOString(), req.params.id);
    res.json(db.prepare('SELECT * FROM EvWarranties WHERE id = ?').get(req.params.id));
  });
  app.delete('/api/warranties/:id', (req, res) => {
    db.prepare('DELETE FROM EvWarranties WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });
}
