import { db } from './db.js';

export const VIP_STAGES = [
  { index: 1, key: 'arriving', label: 'Khách hàng đến công ty' },
  { index: 2, key: 'greeting', label: 'Nhân viên tiếp đón' },
  { index: 3, key: 'consulting', label: 'Tư vấn và xem xe' },
  { index: 4, key: 'selecting_car', label: 'Lựa chọn xe' },
  { index: 5, key: 'walking_to_desk', label: 'Đến bàn làm việc' },
  { index: 6, key: 'drinking_and_drafting', label: 'Uống nước và lập hợp đồng' },
  { index: 7, key: 'signing_contract', label: 'Ký hợp đồng' },
  { index: 8, key: 'payment', label: 'Thanh toán' },
  { index: 9, key: 'preparing_delivery', label: 'Chuẩn bị bàn giao' },
  { index: 10, key: 'ceremony_fireworks', label: 'Lễ chúc mừng và pháo hoa' },
  { index: 11, key: 'receiving_car', label: 'Nhận xe' },
  { index: 12, key: 'driving_away', label: 'Lái xe rời công ty' },
  { index: 13, key: 'completed', label: 'Hoàn tất giao dịch' }
];

const ALLOWED_TRANSITIONS = {
  idle: ['arriving'],
  arriving: ['greeting'],
  greeting: ['consulting'],
  consulting: ['selecting_car'],
  selecting_car: ['walking_to_desk'],
  walking_to_desk: ['drinking_and_drafting'],
  drinking_and_drafting: ['signing_contract'],
  signing_contract: ['payment'],
  payment: ['preparing_delivery'],
  preparing_delivery: ['ceremony_fireworks'],
  ceremony_fireworks: ['receiving_car'],
  receiving_car: ['driving_away'],
  driving_away: ['completed'],
  completed: ['idle']
};

const ACTIVE_JOURNEY_ID = 'vip-journey-active';
const VIP_CUSTOMER_ID = 'cus-vip-le-trung-hieu';
const VIP_CUSTOMER_NAME = 'Lê Trung Hiếu';

const formatVnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + ' VNĐ';

function logActivity(actor, action, targetType, targetId, detail) {
  db.prepare(`
    INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actor, action, targetType, targetId || null, detail, new Date().toISOString());
}

function addNotification(level, title, message, source) {
  db.prepare(`
    INSERT INTO Notifications (level, title, message, source, isRead, createdAt)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(level, title, message, source, new Date().toISOString());
}

function addJourneyLog(journeyId, stage, actor, message) {
  db.prepare(`
    INSERT INTO VipJourneyLogs (journeyId, stage, actor, message, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(journeyId, stage, actor, message, new Date().toISOString());
}

export function initVipJourneySchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS VipJourneys (
      id TEXT PRIMARY KEY,
      customerId TEXT NOT NULL,
      customerName TEXT NOT NULL,
      customerPhone TEXT NOT NULL,
      customerEmail TEXT NOT NULL,
      salesEmployeeId TEXT NOT NULL,
      carId TEXT,
      carModel TEXT,
      carVariant TEXT,
      carColor TEXT,
      carHexColor TEXT,
      carPriceVnd INTEGER NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'idle',
      paused INTEGER NOT NULL DEFAULT 0,
      contractId TEXT,
      orderId TEXT,
      paymentMethod TEXT,
      amountPaidVnd INTEGER NOT NULL DEFAULT 0,
      remainingVnd INTEGER NOT NULL DEFAULT 0,
      statusLabel TEXT NOT NULL DEFAULT 'Sẵn sàng khởi hành',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS VipContracts (
      id TEXT PRIMARY KEY,
      contractCode TEXT NOT NULL UNIQUE,
      journeyId TEXT NOT NULL,
      customerId TEXT NOT NULL,
      customerName TEXT NOT NULL,
      salesEmployeeId TEXT NOT NULL,
      salesEmployeeName TEXT NOT NULL,
      carId TEXT NOT NULL,
      carModel TEXT NOT NULL,
      carVariant TEXT NOT NULL,
      carColor TEXT NOT NULL,
      carHexColor TEXT NOT NULL,
      vinCode TEXT NOT NULL UNIQUE,
      priceVnd INTEGER NOT NULL,
      paymentMethod TEXT NOT NULL DEFAULT 'Chuyển khoản ngân hàng',
      amountPaidVnd INTEGER NOT NULL DEFAULT 0,
      remainingVnd INTEGER NOT NULL DEFAULT 0,
      termsText TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      signedAt TEXT,
      paidAt TEXT,
      deliveredAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS VipJourneyLogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      journeyId TEXT NOT NULL,
      stage TEXT NOT NULL,
      actor TEXT NOT NULL,
      message TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  // Ensure VIP Customer Lê Trung Hiếu exists once in Customers (idempotent, zero duplicates)
  db.prepare(`
    INSERT INTO Customers (id, fullName, phone, email, city, interestModel, budgetVnd, stage, assignedEmployeeId, satisfaction, notes, createdAt)
    VALUES (?, ?, '0988 868 686', 'letrunghieu.vip@gmail.com', 'TP. Hồ Chí Minh', 'AT S1 / AT R1 Thuần Điện (BEV)', 5500000000, 'Khách hàng VIP', 'emp-33', 5, 'Khách hàng VIP đặc biệt tham quan và đặt mua ô tô điện tại NGUYỄN ANH TUẤN MOTORS.', ?)
    ON CONFLICT(id) DO UPDATE SET fullName = excluded.fullName
  `).run(VIP_CUSTOMER_ID, VIP_CUSTOMER_NAME, now);

  // Ensure active singleton journey record exists
  const existing = db.prepare('SELECT id FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
  if (!existing) {
    db.prepare(`
      INSERT INTO VipJourneys (
        id, customerId, customerName, customerPhone, customerEmail, salesEmployeeId,
        stage, paused, statusLabel, createdAt, updatedAt
      )
      VALUES (?, ?, ?, '0988 868 686', 'letrunghieu.vip@gmail.com', 'emp-33', 'idle', 0, 'Sẵn sàng khởi hành', ?, ?)
    `).run(ACTIVE_JOURNEY_ID, VIP_CUSTOMER_ID, VIP_CUSTOMER_NAME, now, now);
  }
}

function getShowroomSalesEmployee(preferredId) {
  if (preferredId) {
    const found = db.prepare(`
      SELECT e.*, r.name AS roomName, d.name AS departmentName
      FROM Employees e
      LEFT JOIN Rooms r ON e.roomId = r.id
      LEFT JOIN Departments d ON e.departmentId = d.id
      WHERE e.id = ?
    `).get(preferredId);
    if (found) return found;
  }
  // Pick a real active Showroom sales consultant (emp-33, emp-34, emp-32)
  const showroomEmp = db.prepare(`
    SELECT e.*, r.name AS roomName, d.name AS departmentName
    FROM Employees e
    LEFT JOIN Rooms r ON e.roomId = r.id
    LEFT JOIN Departments d ON e.departmentId = d.id
    WHERE e.id IN ('emp-33', 'emp-34', 'emp-32')
    ORDER BY CASE e.id WHEN 'emp-33' THEN 0 WHEN 'emp-34' THEN 1 ELSE 2 END
    LIMIT 1
  `).get();
  if (showroomEmp) return showroomEmp;
  return db.prepare(`
    SELECT e.*, r.name AS roomName, d.name AS departmentName
    FROM Employees e
    LEFT JOIN Rooms r ON e.roomId = r.id
    LEFT JOIN Departments d ON e.departmentId = d.id
    WHERE e.departmentId = 'dept-sales'
    LIMIT 1
  `).get();
}

function getFullVipState() {
  const journey = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
  const salesEmployee = getShowroomSalesEmployee(journey?.salesEmployeeId);
  const chairman = db.prepare('SELECT id, name, role, roomId FROM Employees WHERE id = \'emp-chairman\'').get();

  const availableCars = db.prepare(`
    SELECT c.*, i.id AS inventoryId, i.vinPrefix, i.warehouseZone, i.quantity, i.reserved,
      MAX(0, i.quantity - i.reserved) AS availableQty, i.status AS stockStatus
    FROM Cars c
    JOIN CarInventory i ON c.id = i.carId
    WHERE c.fuelType LIKE '%điện%' OR c.fuelType LIKE '%BEV%'
    ORDER BY c.featured DESC, c.priceVnd ASC
  `).all();

  const contract = journey?.contractId
    ? db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(journey.contractId)
    : null;

  const contractHistory = db.prepare(`
    SELECT * FROM VipContracts
    ORDER BY createdAt DESC
    LIMIT 20
  `).all();

  const logs = db.prepare(`
    SELECT * FROM VipJourneyLogs
    WHERE journeyId = ?
    ORDER BY id DESC
    LIMIT 40
  `).all(ACTIVE_JOURNEY_ID);

  return {
    journey,
    salesEmployee,
    chairman,
    availableCars,
    contract,
    contractHistory,
    logs,
    stages: VIP_STAGES
  };
}

// === IN-MEMORY LRU CACHE FOR VIETNAMESE TTS AUDIO ===
const ttsCache = new Map();
const MAX_TTS_CACHE = 240;

const AZURE_VOICE_MAP = {
  male_leader: { voice: 'vi-VN-NamMinhNeural', pitch: '-4%', rate: '0%' },
  male_exec: { voice: 'vi-VN-NamMinhNeural', pitch: '-1%', rate: '+2%' },
  male_eng: { voice: 'vi-VN-NamMinhNeural', pitch: '+2%', rate: '+4%' },
  female_clear: { voice: 'vi-VN-HoaiMyNeural', pitch: '0%', rate: '+3%' },
  staff_neutral: { voice: 'vi-VN-HoaiMyNeural', pitch: '-2%', rate: '+2%' }
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function tryAzureNeuralVietnameseMp3(text, voiceKey = 'male_leader') {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) return null;
  const cfg = AZURE_VOICE_MAP[voiceKey] || AZURE_VOICE_MAP.male_leader;
  const ssml = `<speak version='1.0' xml:lang='vi-VN'><voice name='${cfg.voice}'><prosody rate='${cfg.rate}' pitch='${cfg.pitch}'>${escapeXml(text)}</prosody></voice></speak>`;
  const resp = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
      'User-Agent': 'NguyenAnhTuanMotors-3D'
    },
    body: ssml
  });
  if (!resp.ok) return null;
  return Buffer.from(await resp.arrayBuffer());
}

function splitVietnameseChunks(text, maxLen = 175) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const parts = clean.split(/(?<=[.!?;,:])\s+/);
  const chunks = [];
  let cur = '';
  for (const part of parts) {
    if ((cur + ' ' + part).trim().length <= maxLen) {
      cur = (cur + ' ' + part).trim();
    } else {
      if (cur) chunks.push(cur);
      if (part.length <= maxLen) {
        cur = part;
      } else {
        // Hard word wrap if single clause exceeds maxLen
        const words = part.split(' ');
        let buf = '';
        for (const w of words) {
          if ((buf + ' ' + w).trim().length <= maxLen) {
            buf = (buf + ' ' + w).trim();
          } else {
            if (buf) chunks.push(buf);
            buf = w;
          }
        }
        cur = buf;
      }
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function synthesizeVietnameseMp3(text, voiceKey = 'default') {
  const clean = text.trim();
  const cacheKey = `${voiceKey}::${clean}`;
  if (ttsCache.has(cacheKey)) return { buf: ttsCache.get(cacheKey), provider: process.env.AZURE_SPEECH_KEY ? 'azure-neural' : 'server-vi-mp3' };

  // Priority 1: Server-side Azure Neural Vietnamese Voice (vi-VN-NamMinhNeural / vi-VN-HoaiMyNeural) if configured via server env vars
  const azureBuf = await tryAzureNeuralVietnameseMp3(clean, voiceKey).catch(() => null);
  if (azureBuf && azureBuf.length > 512) {
    if (ttsCache.size >= MAX_TTS_CACHE) {
      const firstKey = ttsCache.keys().next().value;
      ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, azureBuf);
    return { buf: azureBuf, provider: 'azure-neural' };
  }

  // Priority 2: Built-in Zero-Key Server Vietnamese MP3 Synthesis (chunked cleanly + auto-retry against transient network hiccups!)
  const chunks = splitVietnameseChunks(clean, 175);
  const buffers = [];
  for (const chunk of chunks) {
    const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=vi&q=${encodeURIComponent(chunk)}`;
    let lastErr = null;
    let chunkBuf = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const resp = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Accept: 'audio/mpeg'
          }
        });
        if (!resp.ok) {
          throw new Error(`Vietnamese TTS upstream HTTP ${resp.status}`);
        }
        const arr = await resp.arrayBuffer();
        chunkBuf = Buffer.from(arr);
        break;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      }
    }
    if (!chunkBuf) {
      throw lastErr || new Error('Vietnamese TTS upstream failed');
    }
    buffers.push(chunkBuf);
  }

  const finalBuf = Buffer.concat(buffers);
  if (ttsCache.size >= MAX_TTS_CACHE) {
    const firstKey = ttsCache.keys().next().value;
    ttsCache.delete(firstKey);
  }
  ttsCache.set(cacheKey, finalBuf);
  return { buf: finalBuf, provider: 'server-vi-mp3' };
}

export function registerVipJourneyRoutes(app) {
  // 1. Get complete synchronized VIP Journey state
  app.get('/api/vip-journey/state', (_req, res) => {
    res.json(getFullVipState());
  });

  // 2. Start VIP Journey (Stage 1: arriving)
  app.post('/api/vip-journey/start', (req, res) => {
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    const salesEmp = getShowroomSalesEmployee(req.body?.salesEmployeeId || 'emp-33');
    const now = new Date().toISOString();

    // Release any previous UNPAID reservation safely (never touches paid/delivered contracts!)
    if (cur?.contractId) {
      const prevContract = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
      if (prevContract && (prevContract.status === 'draft' || prevContract.status === 'signed')) {
        db.prepare('UPDATE CarInventory SET reserved = MAX(0, reserved - 1), lastUpdated = ? WHERE carId = ?')
          .run(now, prevContract.carId);
        db.prepare("UPDATE VipContracts SET status = 'cancelled', updatedAt = ? WHERE id = ?").run(now, prevContract.id);
      }
    }

    db.prepare(`
      UPDATE VipJourneys
      SET salesEmployeeId = ?,
          carId = NULL,
          carModel = NULL,
          carVariant = NULL,
          carColor = NULL,
          carHexColor = NULL,
          carPriceVnd = 0,
          stage = 'arriving',
          paused = 0,
          contractId = NULL,
          orderId = NULL,
          paymentMethod = NULL,
          amountPaidVnd = 0,
          remainingVnd = 0,
          statusLabel = 'Khách hàng VIP Lê Trung Hiếu đang đến cổng chính',
          updatedAt = ?
      WHERE id = ?
    `).run(salesEmp?.id || 'emp-33', now, ACTIVE_JOURNEY_ID);

    addJourneyLog(ACTIVE_JOURNEY_ID, 'arriving', VIP_CUSTOMER_NAME, `Khởi động hành trình Khách hàng VIP Lê Trung Hiếu · Nhân viên phụ trách: ${salesEmp?.name || 'Lưu Xuân Đại'}.`);
    addNotification('info', 'Khách hàng VIP đã đến trụ sở', `Khách hàng VIP Lê Trung Hiếu vừa tới cổng chính NGUYỄN ANH TUẤN MOTORS. Nhân viên ${salesEmp?.name} sẵn sàng đón tiếp.`, 'Showroom VIP');
    logActivity('Showroom VIP', 'Bắt đầu hành trình Khách hàng VIP', 'VipJourney', ACTIVE_JOURNEY_ID, `Khách hàng: ${VIP_CUSTOMER_NAME} · Tư vấn: ${salesEmp?.name}`);

    res.json(getFullVipState());
  });

  // 3. Advance stage strictly along state machine
  app.post('/api/vip-journey/advance', (req, res) => {
    const { nextStage } = req.body || {};
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur) return res.status(404).json({ error: 'Chưa khởi tạo hành trình VIP' });

    const allowed = ALLOWED_TRANSITIONS[cur.stage] || [];
    if (!allowed.includes(nextStage)) {
      return res.status(400).json({
        error: `Không thể chuyển trực tiếp từ bước "${cur.stage}" sang "${nextStage}". Quy trình bắt buộc tuân thủ đúng thứ tự.`
      });
    }

    // Strict business guards so UI/API cannot skip payment or signing!
    if (nextStage === 'walking_to_desk' && !cur.carId) {
      return res.status(400).json({ error: 'Vui lòng chọn xe còn tồn kho trước khi sang bàn làm việc.' });
    }
    if (nextStage === 'payment') {
      const ct = cur.contractId ? db.prepare('SELECT status FROM VipContracts WHERE id = ?').get(cur.contractId) : null;
      if (!ct || ct.status !== 'signed') {
        return res.status(400).json({ error: 'Hợp đồng chưa được xác nhận ký. Không thể chuyển sang bước thanh toán.' });
      }
    }
    if (nextStage === 'preparing_delivery' || nextStage === 'ceremony_fireworks') {
      const ct = cur.contractId ? db.prepare('SELECT status FROM VipContracts WHERE id = ?').get(cur.contractId) : null;
      if (!ct || (ct.status !== 'paid' && ct.status !== 'delivered')) {
        return res.status(400).json({ error: 'Giao dịch chưa được xác nhận thanh toán. Không thể bàn giao xe.' });
      }
    }

    const stageObj = VIP_STAGES.find((s) => s.key === nextStage);
    const now = new Date().toISOString();
    db.prepare('UPDATE VipJourneys SET stage = ?, statusLabel = ?, updatedAt = ? WHERE id = ?')
      .run(nextStage, stageObj?.label || nextStage, now, ACTIVE_JOURNEY_ID);

    addJourneyLog(ACTIVE_JOURNEY_ID, nextStage, 'Hệ thống 3D', `Chuyển sang bước ${stageObj?.index || ''}: ${stageObj?.label || nextStage}.`);
    res.json(getFullVipState());
  });

  // 4. Pause & Resume
  app.post('/api/vip-journey/pause', (_req, res) => {
    db.prepare('UPDATE VipJourneys SET paused = 1, updatedAt = ? WHERE id = ?').run(new Date().toISOString(), ACTIVE_JOURNEY_ID);
    res.json(getFullVipState());
  });

  app.post('/api/vip-journey/resume', (_req, res) => {
    db.prepare('UPDATE VipJourneys SET paused = 0, updatedAt = ? WHERE id = ?').run(new Date().toISOString(), ACTIVE_JOURNEY_ID);
    res.json(getFullVipState());
  });

  // 5. Select EV from real in-stock Showroom inventory & create Draft Contract
  app.post('/api/vip-journey/select-car', (req, res) => {
    const { carId, customColorName, customHexColor } = req.body || {};
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur) return res.status(404).json({ error: 'Không tìm thấy hành trình VIP' });
    if (!['consulting', 'selecting_car'].includes(cur.stage)) {
      return res.status(400).json({ error: `Chỉ được chọn xe ở bước tư vấn/lựa chọn xe (hiện tại: ${cur.stage}).` });
    }
    if (!carId) return res.status(400).json({ error: 'Vui lòng chọn một mẫu xe điện có sẵn trong kho showroom.' });

    const car = db.prepare(`
      SELECT c.*, i.id AS inventoryId, i.vinPrefix, i.quantity, i.reserved
      FROM Cars c
      JOIN CarInventory i ON c.id = i.carId
      WHERE c.id = ?
    `).get(carId);
    if (!car) return res.status(404).json({ error: 'Mẫu xe không tồn tại trong hệ thống' });

    const available = (car.quantity || 0) - (car.reserved || 0);
    if (available <= 0) {
      return res.status(409).json({ error: `Mẫu xe ${car.model} ${car.variant} hiện đã hết xe sẵn sàng trong kho showroom.` });
    }

    const salesEmp = getShowroomSalesEmployee(cur.salesEmployeeId);
    const now = new Date().toISOString();
    const contractId = `vc-${Date.now()}`;
    const randNum = String(Math.floor(1000 + Math.random() * 8999));
    const contractCode = `HD-VIP-2026-${randNum}`;
    const vinCode = `${(car.vinPrefix || 'ATBEV2026').replace(/\s+/g, '')}-${randNum}`;
    const chosenColor = customColorName?.trim() || car.color;
    const chosenHex = customHexColor?.trim() || car.hexColor;

    const termsText = [
      `1. BÊN BÁN: TẬP ĐOÀN Ô TÔ ĐIỆN NGUYỄN ANH TUẤN MOTORS (ANH TUẤN MOTORS AUTOMOTIVE GROUP).`,
      `2. BÊN MUA: KHÁCH HÀNG VIP ${VIP_CUSTOMER_NAME.toUpperCase()} (SĐT: ${cur.customerPhone}).`,
      `3. TÀI SẢN GIAO DỊCH: 01 xe ô tô thuần điện 100% (BEV) ${car.brand} ${car.model} – Phiên bản ${car.variant} – Màu sơn ${chosenColor} – Số khung VIN ${vinCode}.`,
      `4. GIÁ TRỊ HỢP ĐỒNG: ${formatVnd(car.priceVnd)} (đã bao gồm bộ sạc tại nhà 11kW & gói bảo hành pin cao áp 10 năm / không giới hạn số km).`,
      `5. BÀN GIAO: Tổ chức lễ bàn giao chính thức tại Sân khấu VIP Trụ sở NGUYỄN ANH TUẤN MOTORS ngay sau khi xác nhận thanh toán thành công.`
    ].join('\n');

    db.exec('BEGIN TRANSACTION;');
    try {
      // Reserve 1 exact vehicle so nobody else can double-book it
      db.prepare('UPDATE CarInventory SET reserved = reserved + 1, lastUpdated = ? WHERE id = ?').run(now, car.inventoryId);

      db.prepare(`
        INSERT INTO VipContracts (
          id, contractCode, journeyId, customerId, customerName,
          salesEmployeeId, salesEmployeeName, carId, carModel, carVariant,
          carColor, carHexColor, vinCode, priceVnd, paymentMethod,
          amountPaidVnd, remainingVnd, termsText, status, createdAt, updatedAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Chuyển khoản ngân hàng', 0, ?, ?, 'draft', ?, ?)
      `).run(
        contractId,
        contractCode,
        ACTIVE_JOURNEY_ID,
        VIP_CUSTOMER_ID,
        VIP_CUSTOMER_NAME,
        salesEmp.id,
        salesEmp.name,
        car.id,
        `${car.brand} ${car.model}`,
        car.variant,
        chosenColor,
        chosenHex,
        vinCode,
        car.priceVnd,
        car.priceVnd,
        termsText,
        now,
        now
      );

      db.prepare(`
        UPDATE VipJourneys
        SET carId = ?,
            carModel = ?,
            carVariant = ?,
            carColor = ?,
            carHexColor = ?,
            carPriceVnd = ?,
            contractId = ?,
            amountPaidVnd = 0,
            remainingVnd = ?,
            stage = 'walking_to_desk',
            statusLabel = ?,
            updatedAt = ?
        WHERE id = ?
      `).run(
        car.id,
        `${car.brand} ${car.model}`,
        car.variant,
        chosenColor,
        chosenHex,
        car.priceVnd,
        contractId,
        car.priceVnd,
        `Đã chọn ${car.model} ${car.variant} (${chosenColor}) · Đang di chuyển tới bàn làm việc`,
        now,
        ACTIVE_JOURNEY_ID
      );

      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    addJourneyLog(ACTIVE_JOURNEY_ID, 'selecting_car', VIP_CUSTOMER_NAME, `Đã chọn xe ${car.model} ${car.variant} màu ${chosenColor} (${formatVnd(car.priceVnd)}, VIN: ${vinCode}).`);
    logActivity(salesEmp.name, 'Lập hợp đồng nháp Khách hàng VIP', 'VipContract', contractId, `${contractCode} · ${VIP_CUSTOMER_NAME} · ${car.model} ${car.variant}`);

    res.status(201).json(getFullVipState());
  });

  // 6. Confirm Signing Contract (MUST be explicitly confirmed by admin!)
  app.post('/api/vip-journey/sign-contract', (_req, res) => {
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur?.contractId) return res.status(400).json({ error: 'Chưa có hợp đồng nháp để ký.' });
    if (cur.stage !== 'signing_contract' && cur.stage !== 'drinking_and_drafting') {
      return res.status(400).json({ error: `Chưa đến bước ký hợp đồng (trạng thái hiện tại: ${cur.stage}).` });
    }
    const ct = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
    if (!ct) return res.status(404).json({ error: 'Không tìm thấy hợp đồng' });
    if (ct.status !== 'draft') {
      return res.status(409).json({ error: `Hợp đồng ${ct.contractCode} đã được ký trước đó (${ct.status}).` });
    }

    const now = new Date().toISOString();
    db.prepare("UPDATE VipContracts SET status = 'signed', signedAt = ?, updatedAt = ? WHERE id = ?").run(now, now, ct.id);
    db.prepare(`
      UPDATE VipJourneys
      SET stage = 'payment',
          statusLabel = 'ĐÃ KÝ HỢP ĐỒNG – CHỜ XÁC NHẬN THANH TOÁN',
          updatedAt = ?
      WHERE id = ?
    `).run(now, ACTIVE_JOURNEY_ID);

    addJourneyLog(ACTIVE_JOURNEY_ID, 'signing_contract', VIP_CUSTOMER_NAME, `Khách hàng Lê Trung Hiếu & ${ct.salesEmployeeName} đã ký kết hợp đồng ${ct.contractCode}.`);
    logActivity(VIP_CUSTOMER_NAME, 'Ký hợp đồng mua bán ô tô điện', 'VipContract', ct.id, `${ct.contractCode} – ${ct.carModel} ${ct.carVariant} (${ct.vinCode})`);
    addNotification('success', 'Đã ký hợp đồng VIP', `Hợp đồng ${ct.contractCode} của khách hàng Lê Trung Hiếu đã ký hoàn tất.`, 'Phòng Kinh Doanh');

    res.json(getFullVipState());
  });

  // 7. Confirm Payment (Atomic SQLite update: Contract + Orders + FinanceTransactions + CarInventory deduction!)
  app.post('/api/vip-journey/pay', (req, res) => {
    const { paymentMethod = 'Chuyển khoản ngân hàng (VIP Instant)' } = req.body || {};
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur?.contractId) return res.status(400).json({ error: 'Không tìm thấy hợp đồng VIP.' });
    if (cur.stage !== 'payment') {
      return res.status(400).json({ error: `Chỉ xác nhận thanh toán sau khi đã ký hợp đồng (hiện tại: ${cur.stage}).` });
    }
    const ct = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
    if (!ct) return res.status(404).json({ error: 'Hợp đồng không tồn tại.' });
    if (ct.status === 'paid' || ct.status === 'delivered') {
      return res.status(409).json({ error: `Hợp đồng ${ct.contractCode} đã được thanh toán. Không cho phép thanh toán trùng lặp!` });
    }
    if (ct.status !== 'signed') {
      return res.status(400).json({ error: 'Hợp đồng chưa được ký, không thể thanh toán.' });
    }

    const inv = db.prepare('SELECT * FROM CarInventory WHERE carId = ?').get(ct.carId);
    if (!inv || inv.quantity < 1) {
      return res.status(409).json({ error: 'Xe trong kho không đủ để hoàn tất thanh toán.' });
    }

    const now = new Date().toISOString();
    const orderId = `ord-vip-${Date.now()}`;
    const orderCode = `AT-VIP-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const txId = `tx-vip-${Date.now()}`;
    const txCode = `TT-VIP-${String(Math.floor(1000 + Math.random() * 8999))}`;

    db.exec('BEGIN TRANSACTION;');
    try {
      // 1. Mark contract paid (atomic)
      db.prepare(`
        UPDATE VipContracts
        SET status = 'paid',
            paymentMethod = ?,
            amountPaidVnd = priceVnd,
            remainingVnd = 0,
            paidAt = ?,
            updatedAt = ?
        WHERE id = ?
      `).run(paymentMethod, now, now, ct.id);

      // 2. Deduct real showroom stock (prevent selling same vehicle twice!)
      const nextQty = Math.max(0, inv.quantity - 1);
      const nextRes = Math.max(0, inv.reserved - 1);
      const nextAvail = nextQty - nextRes;
      const nextStockStatus = nextAvail <= 0 ? 'Hết hàng sẵn sàng' : nextAvail <= 2 ? 'Sắp hết hàng' : 'Sẵn sàng giao';
      db.prepare('UPDATE CarInventory SET quantity = ?, reserved = ?, status = ?, lastUpdated = ? WHERE id = ?')
        .run(nextQty, nextRes, nextStockStatus, now, inv.id);

      // 3. Record real order in Orders table
      db.prepare(`
        INSERT INTO Orders (id, orderCode, customerId, carId, salesEmployeeId, quantity, quotedPriceVnd, discountVnd, totalVnd, status, orderDate, deliveryDate)
        VALUES (?, ?, ?, ?, ?, 1, ?, 0, ?, 'Đã thanh toán – Chờ bàn giao xe', ?, NULL)
      `).run(orderId, orderCode, VIP_CUSTOMER_ID, ct.carId, ct.salesEmployeeId, ct.priceVnd, ct.priceVnd, now);

      // 4. Record real revenue in FinanceTransactions
      db.prepare(`
        INSERT INTO FinanceTransactions (id, txCode, txType, category, departmentId, amountVnd, referenceType, referenceId, description, createdAt)
        VALUES (?, ?, 'income', 'Doanh thu bán xe điện VIP', 'dept-sales', ?, 'VipContract', ?, ?, ?)
      `).run(txId, txCode, ct.priceVnd, ct.id, `Thanh toán ${ct.contractCode} (${paymentMethod}) – ${VIP_CUSTOMER_NAME} – ${ct.carModel} ${ct.carVariant} (${ct.vinCode})`, now);

      // 5. Update journey state
      db.prepare(`
        UPDATE VipJourneys
        SET orderId = ?,
            paymentMethod = ?,
            amountPaidVnd = ?,
            remainingVnd = 0,
            stage = 'preparing_delivery',
            statusLabel = 'ĐÃ THANH TOÁN – CHỜ BÀN GIAO XE',
            updatedAt = ?
        WHERE id = ?
      `).run(orderId, paymentMethod, ct.priceVnd, now, ACTIVE_JOURNEY_ID);

      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    addJourneyLog(ACTIVE_JOURNEY_ID, 'payment', 'Phòng Kế Toán – Tài Chính', `Xác nhận thanh toán ${formatVnd(ct.priceVnd)} (${paymentMethod}) cho ${ct.contractCode}. Đã trừ 1 xe khỏi kho & ghi nhận doanh thu.`);
    logActivity('Kế Toán – Tài Chính', 'Xác nhận thanh toán hợp đồng VIP', 'FinanceTransaction', txId, `${ct.contractCode} · ${formatVnd(ct.priceVnd)} · ${VIP_CUSTOMER_NAME}`);
    addNotification('success', 'Thanh toán VIP thành công', `${VIP_CUSTOMER_NAME} đã thanh toán ${formatVnd(ct.priceVnd)} (${ct.carModel}). Sẵn sàng tổ chức Lễ Bàn Giao!`, 'Tài Chính & Showroom');

    res.json(getFullVipState());
  });

  // 8. Start Grand Delivery Ceremony & Fireworks
  app.post('/api/vip-journey/start-ceremony', (_req, res) => {
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur?.contractId) return res.status(400).json({ error: 'Chưa có hợp đồng đã thanh toán.' });
    const ct = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
    if (!ct || (ct.status !== 'paid' && ct.status !== 'delivered')) {
      return res.status(400).json({ error: 'Chỉ bắt đầu lễ bàn giao sau khi đã thanh toán thành công.' });
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE VipJourneys
      SET stage = 'ceremony_fireworks',
          paused = 0,
          statusLabel = 'ĐANG DIỄN RA LỄ CHÚC MỪNG & BÀN GIAO XE VIP',
          updatedAt = ?
      WHERE id = ?
    `).run(now, ACTIVE_JOURNEY_ID);

    addJourneyLog(ACTIVE_JOURNEY_ID, 'ceremony_fireworks', 'Ban Tổ Chức Sự Kiện', `Khai mạc Lễ Bàn Giao Xe VIP & Pháo Hoa chúc mừng khách hàng Lê Trung Hiếu sở hữu ${ct.carModel} ${ct.carVariant}!`);
    logActivity('Showroom VIP', 'Khai mạc Lễ Bàn Giao & Pháo Hoa', 'VipContract', ct.id, `${VIP_CUSTOMER_NAME} · ${ct.carModel} (${ct.vinCode})`);
    res.json(getFullVipState());
  });

  // 9. Complete Delivery once customer drives car out of campus
  app.post('/api/vip-journey/complete-delivery', (_req, res) => {
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    if (!cur?.contractId) return res.status(400).json({ error: 'Không có giao dịch đang bàn giao.' });
    const ct = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
    if (!ct) return res.status(404).json({ error: 'Không tìm thấy hợp đồng.' });
    const now = new Date().toISOString();

    db.exec('BEGIN TRANSACTION;');
    try {
      db.prepare("UPDATE VipContracts SET status = 'delivered', deliveredAt = ?, updatedAt = ? WHERE id = ?")
        .run(now, now, ct.id);
      if (cur.orderId) {
        db.prepare("UPDATE Orders SET status = 'Hoàn tất giao xe', deliveryDate = ? WHERE id = ?").run(now, cur.orderId);
      }
      db.prepare("UPDATE Customers SET stage = 'Đã bàn giao xe VIP' WHERE id = ?").run(VIP_CUSTOMER_ID);
      db.prepare(`
        UPDATE VipJourneys
        SET stage = 'completed',
            paused = 0,
            statusLabel = 'ĐÃ BÀN GIAO – HOÀN TẤT GIAO DỊCH',
            updatedAt = ?
        WHERE id = ?
      `).run(now, ACTIVE_JOURNEY_ID);
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    addJourneyLog(ACTIVE_JOURNEY_ID, 'completed', VIP_CUSTOMER_NAME, `Khách hàng Lê Trung Hiếu đã nhận xe ${ct.carModel} (${ct.vinCode}) và lái xe rời khỏi trụ sở an toàn. Giao dịch hoàn tất!`);
    logActivity('Showroom VIP', 'Hoàn tất bàn giao xe VIP', 'VipContract', ct.id, `${ct.contractCode} -> ĐÃ BÀN GIAO (${VIP_CUSTOMER_NAME})`);
    addNotification('success', 'Hoàn tất bàn giao xe VIP', `Khách hàng Lê Trung Hiếu đã lái chiếc ${ct.carModel} (${ct.carColor}) rời trụ sở NGUYỄN ANH TUẤN MOTORS.`, 'Showroom VIP');

    res.json(getFullVipState());
  });

  // 10. Safe Reset (releases ONLY unpaid draft reservations; NEVER deletes paid/delivered contracts or financial history!)
  app.post('/api/vip-journey/reset', (_req, res) => {
    const cur = db.prepare('SELECT * FROM VipJourneys WHERE id = ?').get(ACTIVE_JOURNEY_ID);
    const now = new Date().toISOString();
    if (cur?.contractId) {
      const ct = db.prepare('SELECT * FROM VipContracts WHERE id = ?').get(cur.contractId);
      if (ct && (ct.status === 'draft' || ct.status === 'signed')) {
        db.prepare('UPDATE CarInventory SET reserved = MAX(0, reserved - 1), lastUpdated = ? WHERE carId = ?')
          .run(now, ct.carId);
        db.prepare("UPDATE VipContracts SET status = 'cancelled', updatedAt = ? WHERE id = ?").run(now, ct.id);
      }
    }

    db.prepare(`
      UPDATE VipJourneys
      SET stage = 'idle',
          paused = 0,
          carId = NULL,
          carModel = NULL,
          carVariant = NULL,
          carColor = NULL,
          carHexColor = NULL,
          carPriceVnd = 0,
          contractId = NULL,
          orderId = NULL,
          paymentMethod = NULL,
          amountPaidVnd = 0,
          remainingVnd = 0,
          statusLabel = 'Sẵn sàng khởi hành',
          updatedAt = ?
      WHERE id = ?
    `).run(now, ACTIVE_JOURNEY_ID);

    addJourneyLog(ACTIVE_JOURNEY_ID, 'idle', 'Quản trị viên', 'Đặt lại mô phỏng hành trình VIP (mọi hợp đồng đã thanh toán & bàn giao vẫn được bảo toàn trong cơ sở dữ liệu).');
    res.json(getFullVipState());
  });

  // 11. REAL SERVER-SIDE VIETNAMESE TTS AUDIO PROXY (Genuine vi-VN MP3 — GET & POST, zero English fallback!)
  const handleViTts = async (req, res) => {
    const text = String((req.method === 'POST' ? req.body?.text : req.query.text) || '').trim();
    const voice = String((req.method === 'POST' ? req.body?.voice : req.query.voice) || 'default').trim();
    if (!text) return res.status(400).json({ error: 'Thiếu nội dung text tiếng Việt' });
    try {
      const { buf, provider } = await synthesizeVietnameseMp3(text, voice);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-TTS-Provider', provider);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Content-Length', String(buf.length));
      res.send(buf);
    } catch (err) {
      res.status(502).json({ error: 'Không thể tổng hợp giọng nói tiếng Việt từ máy chủ', detail: err instanceof Error ? err.message : String(err) });
    }
  };
  app.get('/api/tts/vi', handleViTts);
  app.post('/api/tts/vi', handleViTts);
}
