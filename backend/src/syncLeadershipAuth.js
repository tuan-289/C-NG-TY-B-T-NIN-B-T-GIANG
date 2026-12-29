import crypto from 'node:crypto';
import { db } from './db.js';

const PASSWORD_SALT = 'nat-motors-2026-rbac';

export function hashPassword(plain) {
  return crypto.scryptSync(String(plain), PASSWORD_SALT, 32).toString('hex');
}

export const CHAIRMAN_PERMISSIONS = [
  'admin:all',
  'settings:write',
  'users:manage',
  'employees:view',
  'employees:create',
  'employees:status',
  'meeting:company_start',
  'meeting:department',
  'meeting:participate',
  'approvals:final',
  'approvals:operational',
  'factory:control',
  'finance:approve',
  'orders:manage',
  'tasks:assign',
  'tasks:execute',
  'ai:dispatch',
  'reports:view',
  'dashboard:view',
  'office3d:full'
];

export const DEFAULT_VICE_CHAIRMAN_PERMISSIONS = [
  'dashboard:view',
  'office3d:full',
  'employees:view',
  'employees:status',
  'tasks:assign',
  'tasks:execute',
  'ai:dispatch',
  'meeting:department',
  'meeting:participate',
  'approvals:operational',
  'factory:control',
  'orders:manage',
  'reports:view'
];

export const EMPLOYEE_PERMISSIONS = [
  'dashboard:view',
  'office3d:view',
  'employees:view',
  'tasks:own',
  'meeting:participate',
  'chat:use'
];

export function hasPermission(user, perm) {
  if (!user) return false;
  if (user.roleCode === 'chairman') return true;
  const list = Array.isArray(user.permissions) ? user.permissions : [];
  return list.includes('admin:all') || list.includes(perm);
}

function serializeUser(row) {
  if (!row) return null;
  let permissions = [];
  try {
    permissions = JSON.parse(row.permissionsJson || '[]');
  } catch {
    permissions = [];
  }
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    title: row.title,
    employeeId: row.employeeId,
    roleCode: row.roleCode,
    roleLabel: row.roleLabel,
    scopeDescription: row.scopeDescription,
    permissions,
    isActive: Boolean(row.isActive)
  };
}

/**
 * Authoritative idempotent sync ensuring:
 * 1. CHỦ TỊCH: Nguyễn Anh Tuấn (emp-chairman) in PHÒNG CHỦ TỊCH (room-12), highest admin permissions.
 * 2. PHÓ CHỦ TỊCH: Đỗ Chí Hiếu (emp-vice-chairman) in PHÒNG PHÓ CHỦ TỊCH (room-11), delegated permissions.
 * 3. TRẦN ĐỨC ANH (emp-01) is strictly a regular employee (Nhân Viên Điều Phối Vận Hành) in room-09, NEVER Chairman!
 * 4. Preserves ALL 41 existing employees (emp-01..emp-41) with zero deletions and zero duplicates!
 */
export function syncLeadershipAndAuth() {
  const now = new Date().toISOString();
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('BEGIN TRANSACTION;');
  try {
    // 1. Update ChairmanProfile table cleanly
    db.prepare(`
      INSERT INTO ChairmanProfile (id, fullName, title, groupName, brandName, slogan, officeFloor, bio, updatedAt)
      VALUES (1, ?, ?, ?, ?, ?, 2, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        fullName = excluded.fullName,
        title = excluded.title,
        groupName = excluded.groupName,
        brandName = excluded.brandName,
        slogan = excluded.slogan,
        officeFloor = excluded.officeFloor,
        bio = excluded.bio,
        updatedAt = excluded.updatedAt
    `).run(
      'Nguyễn Anh Tuấn',
      'Chủ tịch Tập đoàn',
      'ANH TUẤN MOTORS AUTOMOTIVE GROUP',
      'NGUYỄN ANH TUẤN MOTORS',
      'DRIVE THE FUTURE',
      'Chủ tịch Tập đoàn NGUYỄN ANH TUẤN MOTORS – lãnh đạo tối cao, toàn quyền điều hành chiến lược, nhân sự và quản trị hệ thống.',
      now
    );

    // 2. Ensure Executive Rooms (room-12 = PHÒNG CHỦ TỊCH, room-11 = PHÒNG PHÓ CHỦ TỊCH)
    db.prepare(`
      UPDATE Rooms
      SET name = 'PHÒNG CHỦ TỊCH',
          roomType = 'chairman',
          description = 'Phòng làm việc Chủ tịch Nguyễn Anh Tuấn – vị trí lãnh đạo cao nhất của tập đoàn NGUYỄN ANH TUẤN MOTORS.'
      WHERE id = 'room-12'
    `).run();

    db.prepare(`
      UPDATE Rooms
      SET name = 'PHÒNG PHÓ CHỦ TỊCH',
          roomType = 'vice_chairman',
          description = 'Phòng làm việc Phó Chủ tịch Đỗ Chí Hiếu – điều hành vận hành, nhà máy EV và khối kinh doanh theo phạm vi được phân công.'
      WHERE id = 'room-11'
    `).run();

    // 3. Ensure Ban Lãnh Đạo Tập Đoàn department is headed by Chủ tịch Nguyễn Anh Tuấn (NEVER Trần Đức Anh!)
    db.prepare(`
      UPDATE Departments
      SET name = 'Ban Lãnh Đạo Tập Đoàn',
          description = 'Chủ tịch Nguyễn Anh Tuấn và Phó Chủ tịch Đỗ Chí Hiếu hoạch định chiến lược và điều hành toàn tập đoàn.',
          headEmployeeId = 'emp-chairman',
          floor = 2
      WHERE id = 'dept-exec'
    `).run();

    // 4. Mark all 41 regular employees explicitly as staffCategory='employee', accessRole='employee'
    db.prepare(`
      UPDATE Employees
      SET staffCategory = 'employee', accessRole = 'employee'
      WHERE id NOT IN ('emp-chairman', 'emp-vice-chairman')
    `).run();

    // 5. Demote emp-01 (Trần Đức Anh) strictly to regular employee — NEVER Chairman or CEO!
    db.prepare(`
      UPDATE Employees
      SET name = 'Trần Đức Anh',
          role = 'Nhân Viên Điều Phối Vận Hành',
          departmentId = 'dept-supply',
          roomId = 'room-09',
          currentTask = 'Điều phối kế hoạch vận hành, tổng hợp tiến độ công việc nội bộ và hỗ trợ kho vận.',
          avatarColor = '#38BDF8',
          suitColor = '#1E293B',
          staffCategory = 'employee',
          accessRole = 'employee',
          posX = -7.5,
          posY = 7.68,
          posZ = 15.52
      WHERE id = 'emp-01'
    `).run();

    db.prepare(`
      UPDATE EmployeeSkills
      SET skillCode = 'Operations Support',
          skillName = 'Điều phối & Hỗ trợ vận hành',
          description = 'Hỗ trợ theo dõi tiến độ tác nghiệp nội bộ và phối hợp kho vận tại NGUYỄN ANH TUẤN MOTORS.'
      WHERE employeeId = 'emp-01' AND skillOrder = 1
    `).run();

    // 6. Place emp-02 (Vũ Tuấn Minh) cleanly in room-09 so room-11 is exclusively Phó Chủ tịch Đỗ Chí Hiếu's private office
    db.prepare(`
      UPDATE Employees
      SET role = 'Giám Đốc Vận Hành',
          departmentId = 'dept-supply',
          roomId = 'room-09',
          staffCategory = 'employee',
          accessRole = 'employee',
          posX = 8.5,
          posY = 7.68,
          posZ = 15.52
      WHERE id = 'emp-02'
    `).run();

    // 7. Upsert CHỦ TỊCH: NGUYỄN ANH TUẤN (emp-chairman) in PHÒNG CHỦ TỊCH (room-12)
    db.prepare(`
      INSERT INTO Employees (
        id, code, name, role, departmentId, roomId, status, currentTask, taskProgress,
        avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted,
        posX, posY, posZ, staffCategory, accessRole
      )
      VALUES (
        'emp-chairman', 'CT-01', 'Nguyễn Anh Tuấn', 'Chủ tịch Tập đoàn', 'dept-exec', 'room-12',
        'Online', 'Chỉ đạo chiến lược tập đoàn, phê duyệt đầu tư công nghệ BEV và điều hành Ban Lãnh Đạo.',
        100, '#D4AF37', '#0B0F19', '#1A1817', 'male', 'typing', 100.0, 48,
        -36.0, 7.68, -16.08, 'leadership', 'chairman'
      )
      ON CONFLICT(id) DO UPDATE SET
        code = excluded.code,
        name = excluded.name,
        role = excluded.role,
        departmentId = excluded.departmentId,
        roomId = excluded.roomId,
        currentTask = excluded.currentTask,
        avatarColor = excluded.avatarColor,
        suitColor = excluded.suitColor,
        posX = excluded.posX,
        posY = excluded.posY,
        posZ = excluded.posZ,
        staffCategory = 'leadership',
        accessRole = 'chairman'
    `).run();

    // 8. Upsert PHÓ CHỦ TỊCH: ĐỖ CHÍ HIẾU (emp-vice-chairman) in PHÒNG PHÓ CHỦ TỊCH (room-11)
    db.prepare(`
      INSERT INTO Employees (
        id, code, name, role, departmentId, roomId, status, currentTask, taskProgress,
        avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted,
        posX, posY, posZ, staffCategory, accessRole
      )
      VALUES (
        'emp-vice-chairman', 'PCT-01', 'Đỗ Chí Hiếu', 'Phó Chủ tịch Tập đoàn', 'dept-exec', 'room-11',
        'Working', 'Điều hành khối vận hành, giám sát tiến độ Nhà máy EV và phát triển đối tác chiến lược theo phân công.',
        92, '#00C8FF', '#111827', '#1C1917', 'male', 'typing', 99.0, 36,
        -21.0, 7.68, -16.08, 'leadership', 'vice_chairman'
      )
      ON CONFLICT(id) DO UPDATE SET
        code = excluded.code,
        name = excluded.name,
        role = excluded.role,
        departmentId = excluded.departmentId,
        roomId = excluded.roomId,
        currentTask = excluded.currentTask,
        avatarColor = excluded.avatarColor,
        suitColor = excluded.suitColor,
        posX = excluded.posX,
        posY = excluded.posY,
        posZ = excluded.posZ,
        staffCategory = 'leadership',
        accessRole = 'vice_chairman'
    `).run();

    // 9. Skills for Chairman & Vice Chairman
    const upsertSkill = db.prepare(`
      INSERT INTO EmployeeSkills (id, employeeId, skillOrder, skillCode, skillName, description, proficiency)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        skillCode = excluded.skillCode,
        skillName = excluded.skillName,
        description = excluded.description,
        proficiency = excluded.proficiency
    `);
    upsertSkill.run(
      'sk-chairman-1', 'emp-chairman', 1, 'Corporate Strategy',
      'Hoạch định Chiến lược Tập đoàn',
      'Định hướng tầm nhìn ô tô điện thuần túy BEV, quyết định đầu tư và phê duyệt tối cao.', 100
    );
    upsertSkill.run(
      'sk-chairman-2', 'emp-chairman', 2, 'Executive Governance',
      'Quản trị & Chỉ đạo Toàn Tập đoàn',
      'Triệu tập họp toàn công ty, phân quyền lãnh đạo và kiểm soát hiệu suất toàn hệ thống.', 100
    );
    upsertSkill.run(
      'sk-vice-chairman-1', 'emp-vice-chairman', 1, 'Operations Leadership',
      'Điều hành Vận hành & Nhà máy EV',
      'Giám sát trực tiếp vận hành sản xuất, kinh doanh và chất lượng liên phòng ban theo phân công.', 99
    );
    upsertSkill.run(
      'sk-vice-chairman-2', 'emp-vice-chairman', 2, 'Strategic Partnerships',
      'Phát triển Đối tác & Dự án Chiến lược',
      'Phối hợp mạng lưới đối tác công nghệ pin, chuỗi cung ứng và mở rộng thị trường xe điện.', 98
    );

    // 10. Clean up any legacy references where Trần Đức Anh was shown as CEO/organizer/author of executive items
    db.prepare(`
      UPDATE Meetings SET organizerId = 'emp-chairman'
      WHERE organizerId IN ('emp-duy', 'emp-01') OR organizerId IS NULL
    `).run();
    db.prepare(`
      UPDATE Reports SET authorId = 'emp-chairman'
      WHERE authorId = 'emp-01' AND (departmentId = 'dept-exec' OR title LIKE '%Điều hành Tập đoàn%')
    `).run();
    db.prepare(`
      UPDATE ChatMessages
      SET employeeId = 'emp-chairman',
          sender = 'Chủ tịch Nguyễn Anh Tuấn'
      WHERE channel = 'central' AND (sender LIKE '%Trần Đức Anh%' OR sender LIKE '%Giám đốc điều hành AI%' OR employeeId = 'emp-duy')
    `).run();
    db.prepare(`
      UPDATE Tasks
      SET assignedBy = 'Chủ tịch Nguyễn Anh Tuấn'
      WHERE assignedBy LIKE '%Giám đốc điều hành AI%' OR assignedBy LIKE '%Trần Đức Anh%'
    `).run();

    // 11. Upsert Real RBAC Login Accounts in SQLite Users table
    const defaultPwdHash = hashPassword('AT@2026');
    const upsertUser = db.prepare(`
      INSERT INTO Users (
        id, username, passwordHash, displayName, title, employeeId,
        roleCode, roleLabel, scopeDescription, permissionsJson, isActive, updatedAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        username = excluded.username,
        displayName = excluded.displayName,
        title = excluded.title,
        employeeId = excluded.employeeId,
        roleCode = excluded.roleCode,
        roleLabel = excluded.roleLabel,
        scopeDescription = excluded.scopeDescription,
        updatedAt = excluded.updatedAt
    `);

    upsertUser.run(
      'usr-chairman',
      'tuan.nguyen',
      defaultPwdHash,
      'Nguyễn Anh Tuấn',
      'Chủ tịch Tập đoàn',
      'emp-chairman',
      'chairman',
      'Chủ tịch (Quyền quản trị tối cao)',
      'Toàn quyền quản trị tập đoàn, bổ nhiệm nhân sự, cấu hình hệ thống, phân quyền cho Phó Chủ tịch, triệu tập họp toàn công ty và phê duyệt tối cao.',
      JSON.stringify(CHAIRMAN_PERMISSIONS),
      now
    );

    upsertUser.run(
      'usr-vice-chairman',
      'hieu.do',
      defaultPwdHash,
      'Đỗ Chí Hiếu',
      'Phó Chủ tịch Tập đoàn',
      'emp-vice-chairman',
      'vice_chairman',
      'Phó Chủ tịch (Phạm vi được phân công)',
      'Điều hành vận hành khối kinh doanh, nhà máy EV, giao việc AI, họp phòng ban và phê duyệt nghiệp vụ theo phạm vi Chủ tịch phân công.',
      JSON.stringify(DEFAULT_VICE_CHAIRMAN_PERMISSIONS),
      now
    );

    upsertUser.run(
      'usr-emp-01',
      'anh.tran',
      defaultPwdHash,
      'Trần Đức Anh',
      'Nhân Viên Điều Phối Vận Hành',
      'emp-01',
      'employee',
      'Nhân viên',
      'Thực thi nhiệm vụ được phân công, xem không gian 3D, cập nhật trạng thái cá nhân và tham dự họp (không có quyền quản trị hay lãnh đạo).',
      JSON.stringify(EMPLOYEE_PERMISSIONS),
      now
    );

    // Ensure Chairman always retains full permissions and Trần Đức Anh NEVER has chairman/admin permissions
    db.prepare(`UPDATE Users SET permissionsJson = ? WHERE id = 'usr-chairman'`).run(JSON.stringify(CHAIRMAN_PERMISSIONS));
    db.prepare(`UPDATE Users SET permissionsJson = ?, roleCode = 'employee' WHERE id = 'usr-emp-01'`).run(JSON.stringify(EMPLOYEE_PERMISSIONS));

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON;');
  }
}

/** Express middleware attaching req.authUser from X-Auth-Token header (if provided) */
export function attachAuthUser(req, _res, next) {
  const token = (req.headers['x-auth-token'] || '').toString().trim();
  if (token) {
    const sess = db.prepare(`
      SELECT u.*
      FROM AuthSessions s
      JOIN Users u ON s.userId = u.id
      WHERE s.token = ? AND u.isActive = 1
    `).get(token);
    if (sess) {
      req.authUser = serializeUser(sess);
    }
  }
  next();
}

/** Route guard enforcing RBAC whenever a signed-in user token is present */
export function requirePermission(perm, label) {
  return (req, res, next) => {
    if (!req.authUser) return next();
    if (hasPermission(req.authUser, perm)) return next();
    return res.status(403).json({
      error: `Tài khoản "${req.authUser.displayName}" (${req.authUser.roleLabel}) không có quyền: ${label || perm}. Chỉ Chủ tịch Nguyễn Anh Tuấn mới có toàn quyền này.`
    });
  };
}

export function getLeadershipSummary() {
  const chairman = db.prepare(`
    SELECT e.*, r.name AS roomName, r.floor
    FROM Employees e LEFT JOIN Rooms r ON e.roomId = r.id
    WHERE e.id = 'emp-chairman'
  `).get();
  const viceChairman = db.prepare(`
    SELECT e.*, r.name AS roomName, r.floor
    FROM Employees e LEFT JOIN Rooms r ON e.roomId = r.id
    WHERE e.id = 'emp-vice-chairman'
  `).get();
  const staffCount = db.prepare(`SELECT COUNT(*) AS cnt FROM Employees WHERE staffCategory = 'employee'`).get().cnt;
  const leadershipCount = db.prepare(`SELECT COUNT(*) AS cnt FROM Employees WHERE staffCategory = 'leadership'`).get().cnt;
  return {
    chairman,
    viceChairman,
    staffCount,
    leadershipCount,
    totalPersonnel: staffCount + leadershipCount
  };
}

export function registerAuthRoutes(app) {
  // Authoritative leadership directory
  app.get('/api/leadership', (_req, res) => {
    res.json(getLeadershipSummary());
  });

  // List available accounts (excluding password hashes)
  app.get('/api/auth/accounts', (_req, res) => {
    const rows = db.prepare('SELECT * FROM Users WHERE isActive = 1 ORDER BY CASE roleCode WHEN \'chairman\' THEN 0 WHEN \'vice_chairman\' THEN 1 ELSE 2 END').all();
    res.json(rows.map(serializeUser));
  });

  // Current session info (defaults gracefully to Chairman profile info if anonymous)
  app.get('/api/auth/me', (req, res) => {
    if (req.authUser) {
      return res.json({ authenticated: true, user: req.authUser, leadership: getLeadershipSummary() });
    }
    const chairmanUser = db.prepare("SELECT * FROM Users WHERE id = 'usr-chairman'").get();
    return res.json({
      authenticated: true,
      isDefaultSession: true,
      user: serializeUser(chairmanUser),
      leadership: getLeadershipSummary()
    });
  });

  // Real SQLite-verified login
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
    }
    const row = db.prepare('SELECT * FROM Users WHERE LOWER(username) = LOWER(?) AND isActive = 1').get(String(username).trim());
    if (!row || row.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 3600_000);
    db.prepare('INSERT INTO AuthSessions (token, userId, createdAt, expiresAt) VALUES (?, ?, ?, ?)').run(
      token,
      row.id,
      now.toISOString(),
      expires.toISOString()
    );

    const user = serializeUser(row);
    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES (?, 'Đăng nhập hệ thống', 'Auth', ?, ?, ?)
    `).run(`${user.displayName} (${user.title})`, user.id, `Phiên làm việc vai trò: ${user.roleLabel}`, now.toISOString());

    res.json({ token, user });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = (req.headers['x-auth-token'] || '').toString().trim();
    if (token) {
      db.prepare('DELETE FROM AuthSessions WHERE token = ?').run(token);
    }
    res.json({ ok: true });
  });

  // Chairman-only delegated permission management for Vice Chairman
  app.patch('/api/auth/users/:id/permissions', requirePermission('users:manage', 'Quản trị phân quyền'), (req, res) => {
    const target = db.prepare('SELECT * FROM Users WHERE id = ?').get(req.params.id);
    if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
    if (target.roleCode === 'chairman') {
      return res.status(400).json({ error: 'Không thể hạ quyền tài khoản Chủ tịch Nguyễn Anh Tuấn' });
    }
    if (target.roleCode === 'employee') {
      return res.status(400).json({ error: 'Tài khoản nhân viên không được gán quyền lãnh đạo hoặc Chủ tịch' });
    }

    const allowedDelegable = new Set([
      'dashboard:view',
      'office3d:full',
      'employees:view',
      'employees:status',
      'tasks:assign',
      'tasks:execute',
      'ai:dispatch',
      'meeting:department',
      'meeting:participate',
      'meeting:company_start',
      'approvals:operational',
      'factory:control',
      'orders:manage',
      'finance:approve',
      'reports:view'
    ]);

    const incoming = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
    const sanitized = incoming.filter((p) => allowedDelegable.has(p));
    const scopeDescription = req.body?.scopeDescription?.trim() || target.scopeDescription;
    const now = new Date().toISOString();

    db.prepare('UPDATE Users SET permissionsJson = ?, scopeDescription = ?, updatedAt = ? WHERE id = ?').run(
      JSON.stringify(sanitized),
      scopeDescription,
      now,
      target.id
    );

    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES ('Chủ tịch Nguyễn Anh Tuấn', 'Cập nhật phân quyền', 'User', ?, ?, ?)
    `).run(target.id, `Cập nhật ${sanitized.length} quyền phân công cho ${target.displayName} (${target.title})`, now);

    const updated = db.prepare('SELECT * FROM Users WHERE id = ?').get(target.id);
    res.json(serializeUser(updated));
  });
}
