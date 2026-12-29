import { db } from './db.js';

/**
 * Idempotent migration syncing SQLite Rooms & Employees to the exact 2-floor HQ blueprint:
 * - Tầng 1 (floor = 1): room-01 Showroom Ô Tô Điện Tầng 1 (4 nhân viên)
 * - Tầng 2 (floor = 2): 17 phòng văn phòng tiếng Việt chuẩn Unicode (37 nhân viên)
 * - Preserves ALL 41 unique employee IDs (emp-01..emp-41), codes, names, Tasks & FK links!
 */
const TWO_FLOOR_ROOMS = [
  // [id, roomNumber, name, departmentId, floor, roomType, description, posX, posY, posZ, width, depth, accentColor]
  ['room-01', 1, 'SHOWROOM Ô TÔ ĐIỆN TẦNG 1', 'dept-sales', 1, 'showroom', 'Showroom kính toàn cảnh tầng 1 sàn đá granite trưng bày AT S1, AT X1, AT R1, AT M1, AT T1, quầy lễ tân & bàn tư vấn.', 0, 0.28, 6, 90, 44, '#38BDF8'],
  ['room-12', 2, 'PHÒNG CHỦ TỊCH', 'dept-exec', 2, 'chairman', 'Phòng làm việc Chủ tịch Nguyễn Anh Tuấn – vị trí lãnh đạo cao nhất với bàn lãnh đạo gỗ óc chó, sofa VIP, tủ mô hình xe điện AT và logo AT.', -36, 7.68, -12, 16, 19, '#D4AF37'],
  ['room-11', 3, 'PHÒNG PHÓ CHỦ TỊCH', 'dept-exec', 2, 'vice_chairman', 'Phòng làm việc Phó Chủ tịch Đỗ Chí Hiếu – điều hành vận hành, nhà máy EV và khối kinh doanh theo phạm vi được phân công.', -21, 7.68, -12, 14, 19, '#00C8FF'],
  ['room-10', 4, 'PHÒNG HỌP', 'dept-exec', 2, 'boardroom', 'Phòng họp hội đồng trung tâm tầng 2 phục vụ họp toàn công ty với Chủ tịch Nguyễn Anh Tuấn, Phó Chủ tịch Đỗ Chí Hiếu và 41 nhân sự.', 0, 7.68, -12, 28, 19, '#00C8FF'],
  ['room-07', 5, 'PHÒNG NGHIÊN CỨU VÀ PHÁT TRIỂN', 'dept-rd', 2, 'office', 'Phòng nghiên cứu & phát triển pin thể rắn xe điện và nền tảng 800V.', 21.5, 7.68, -12, 15, 19, '#10B981'],
  ['room-04', 6, 'PHÒNG THIẾT KẾ Ô TÔ', 'dept-design', 2, 'office', 'Phòng thiết kế kiểu dáng ngoại thất, nội thất và mô hình ý tưởng xe điện AT.', 36.5, 7.68, -12, 15, 19, '#38BDF8'],
  ['room-06', 7, 'PHÒNG NHÂN SỰ', 'dept-hr', 2, 'office', 'Quản lý nhân sự, tuyển dụng, hồ sơ nhân viên và đào tạo nội bộ.', -37, 7.68, 6.65, 14, 8.3, '#A855F7'],
  ['room-05', 8, 'PHÒNG KẾ TOÁN – TÀI CHÍNH', 'dept-fin', 2, 'office', 'Phòng kế toán – tài chính quản lý doanh thu, ngân sách và báo cáo tài chính.', -23, 7.68, 6.65, 14, 8.3, '#60A5FA'],
  ['room-it', 9, 'PHÒNG CÔNG NGHỆ THÔNG TIN', 'dept-it', 2, 'office', 'Hệ thống phần mềm xe điện, máy chủ, bảo mật và hạ tầng quản trị 3D doanh nghiệp.', -9, 7.68, 6.65, 14, 8.3, '#6366F1'],
  ['room-08', 10, 'KHU NGHỈ NGƠI NHÂN VIÊN', 'dept-hr', 2, 'lounge', 'Quầy pha chế cà phê, máy bán nước tự động, bàn nghỉ và không gian thư giãn nhân viên.', 4, 7.68, 6.65, 12, 8.3, '#F59E0B'],
  ['room-wc', 11, 'NHÀ VỆ SINH', null, 2, 'utility', 'Khu nhà vệ sinh tiêu chuẩn và lối thoát hiểm tầng 2.', 14, 7.68, 6.65, 8, 8.3, '#22C55E'],
  ['room-qc', 12, 'PHÒNG KIỂM SOÁT CHẤT LƯỢNG', 'dept-qc', 2, 'office', 'Theo dõi kiểm định chất lượng, an toàn pin BMS và tiêu chuẩn xuất xưởng xe điện.', 24.5, 7.68, 6.65, 13, 8.3, '#22C55E'],
  ['room-ev', 13, 'PHÒNG KỸ THUẬT XE ĐIỆN', 'dept-eng', 2, 'office', 'Nghiên cứu kỹ thuật mô-đun pin, động cơ điện và hệ thống điều khiển xe điện.', 37.5, 7.68, 6.65, 13, 8.3, '#06B6D4'],
  ['room-02', 14, 'PHÒNG KINH DOANH', 'dept-sales', 2, 'office', 'Quản lý đơn đặt xe, doanh số showroom và mạng lưới đối tác đại lý.', -35, 7.68, 17.25, 18, 8.5, '#D4AF37'],
  ['room-mkt', 15, 'PHÒNG MARKETING', 'dept-mkt', 2, 'office', 'Chiến dịch quảng cáo, nội dung truyền thông & sự kiện ra mắt xe điện AT.', -19, 7.68, 17.25, 14, 8.5, '#00D4FF'],
  ['room-09', 16, 'KHU VỰC LÀM VIỆC CHUNG', 'dept-supply', 2, 'office', 'Không gian làm việc chung phối hợp chuỗi cung ứng, vật tư và điều phối dự án.', 1, 7.68, 17.25, 26, 8.5, '#38BDF8'],
  ['room-03', 17, 'PHÒNG CHĂM SÓC KHÁCH HÀNG', 'dept-cs', 2, 'office', 'Tổng đài hỗ trợ sau bán hàng, bảo hành pin xe điện và chăm sóc khách hàng VIP.', 21, 7.68, 17.25, 14, 8.5, '#14B8A6'],
  ['room-prod', 18, 'PHÒNG QUẢN LÝ SẢN XUẤT', 'dept-prod', 2, 'office', 'Trung tâm điều phối tiến độ nhà máy và 8 phân xưởng sản xuất ô tô điện.', 36, 7.68, 17.25, 16, 8.5, '#0EA5E9']
];

// Exact 1-to-1 sync with frontend EXACT_41_SEAT_MAP (+ Chairman & Vice Chairman offices)!
const EMP_ROOM_POS = {
  'emp-chairman': ['room-12', -36.0, 7.68, -16.08],
  'emp-vice-chairman': ['room-11', -21.0, 7.68, -16.08],
  'emp-35': ['room-01', 28.0, 0.28, -3.55],
  'emp-32': ['room-01', -4.4, 0.28, 12.6],
  'emp-33': ['room-01', -21.2, 0.28, -4.4],
  'emp-34': ['room-01', 16.4, 0.28, -4.4],
  'emp-01': ['room-09', -7.5, 7.68, 15.52],
  'emp-02': ['room-09', 8.5, 7.68, 15.52],
  'emp-04': ['room-07', 18.0, 7.68, -15.68],
  'emp-16': ['room-07', 24.5, 7.68, -15.68],
  'emp-17': ['room-07', 21.5, 7.68, -7.52],
  'emp-05': ['room-04', 33.0, 7.68, -15.78],
  'emp-18': ['room-04', 39.8, 7.68, -15.78],
  'emp-19': ['room-04', 36.4, 7.68, -6.8],
  'emp-13': ['room-06', -40.0, 7.68, 6.52],
  'emp-39': ['room-06', -34.0, 7.68, 7.18],
  'emp-12': ['room-05', -26.8, 7.68, 6.52],
  'emp-37': ['room-05', -23.0, 7.68, 6.52],
  'emp-38': ['room-05', -19.2, 7.68, 6.52],
  'emp-14': ['room-it', -12.6, 7.68, 6.62],
  'emp-22': ['room-it', -9.0, 7.68, 6.62],
  'emp-40': ['room-it', -5.4, 7.68, 6.62],
  'emp-08': ['room-qc', 21.0, 7.68, 6.62],
  'emp-28': ['room-qc', 24.5, 7.68, 6.62],
  'emp-29': ['room-qc', 28.0, 7.68, 6.62],
  'emp-06': ['room-ev', 34.0, 7.68, 6.52],
  'emp-20': ['room-ev', 37.8, 7.68, 6.52],
  'emp-21': ['room-ev', 41.2, 7.68, 7.08],
  'emp-10': ['room-02', -35.0, 7.68, 17.88],
  'emp-11': ['room-mkt', -21.8, 7.68, 17.88],
  'emp-36': ['room-mkt', -16.2, 7.68, 17.88],
  'emp-09': ['room-09', -8.0, 7.68, 17.88],
  'emp-26': ['room-09', -3.5, 7.68, 17.88],
  'emp-27': ['room-09', 1.0, 7.68, 17.88],
  'emp-30': ['room-09', 5.5, 7.68, 17.88],
  'emp-31': ['room-09', 10.0, 7.68, 17.88],
  'emp-15': ['room-03', 18.2, 7.68, 17.88],
  'emp-41': ['room-03', 23.8, 7.68, 17.88],
  'emp-03': ['room-prod', 31.2, 7.68, 17.88],
  'emp-07': ['room-prod', 34.4, 7.68, 17.88],
  'emp-23': ['room-prod', 37.6, 7.68, 17.88],
  'emp-24': ['room-prod', 40.8, 7.68, 17.88],
  'emp-25': ['room-prod', 36.0, 7.68, 15.2]
};

export function syncTwoFloorRooms() {
  db.exec('PRAGMA foreign_keys = OFF;');
  try {
    db.exec('UPDATE Rooms SET roomNumber = roomNumber + 1000;');

    const upsertRoom = db.prepare(`
      INSERT INTO Rooms (id, roomNumber, name, departmentId, floor, roomType, description, posX, posY, posZ, width, depth, accentColor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        roomNumber = excluded.roomNumber,
        name = excluded.name,
        departmentId = excluded.departmentId,
        floor = excluded.floor,
        roomType = excluded.roomType,
        description = excluded.description,
        posX = excluded.posX,
        posY = excluded.posY,
        posZ = excluded.posZ,
        width = excluded.width,
        depth = excluded.depth,
        accentColor = excluded.accentColor
    `);

    for (const r of TWO_FLOOR_ROOMS) {
      upsertRoom.run(...r);
    }

    const updateEmp = db.prepare('UPDATE Employees SET roomId = ?, posX = ?, posY = ?, posZ = ? WHERE id = ?');
    for (const [empId, [roomId, x, y, z]] of Object.entries(EMP_ROOM_POS)) {
      updateEmp.run(roomId, x, y, z, empId);
    }

    db.exec("DELETE FROM Rooms WHERE id IN ('room-f1','room-f2','room-f3','room-f4');");
    db.exec("UPDATE Departments SET floor = 1 WHERE id = 'dept-sales';");
    db.exec("UPDATE Departments SET floor = 2 WHERE id != 'dept-sales';");
  } finally {
    db.exec('PRAGMA foreign_keys = ON;');
  }
}
