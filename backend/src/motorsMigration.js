import { db } from './db.js';

/**
 * Exact 41 Employees requested by Chairman Nguyễn Anh Tuấn.
 * Verified character-by-character against user specification.
 * NOTE: Chairman Nguyễn Anh Tuấn is stored separately in ChairmanProfile
 * and is NOT counted inside these 41 employees (distinct from #12 Nguyễn Vũ Anh Tuấn).
 */
export const EXACT_41_EMPLOYEES = [
  ['emp-01', 'AT-001', 'Trần Đức Anh', 'Nhân Viên Điều Phối Vận Hành', 'dept-supply', 'room-09', 'male', '#38BDF8', '#1E293B'],
  ['emp-02', 'AT-002', 'Vũ Tuấn Minh', 'Giám Đốc Vận Hành', 'dept-supply', 'room-09', 'male', '#00D4FF', '#0E172A'],
  ['emp-03', 'AT-003', 'Phùn Quang Huy', 'Giám Đốc Nhà Máy EV', 'dept-prod', 'room-f1', 'male', '#0EA5E9', '#1E293B'],
  ['emp-04', 'AT-004', 'Trần Văn Thành', 'Trưởng Phòng R&D', 'dept-rd', 'room-07', 'male', '#10B981', '#0F2929'],
  ['emp-05', 'AT-005', 'Đoàn Long An', 'Trưởng Phòng Thiết Kế Ô Tô', 'dept-design', 'room-04', 'male', '#38BDF8', '#172554'],
  ['emp-06', 'AT-006', 'Nguyễn Đức Anh', 'Trưởng Phòng Kỹ Thuật & Công Nghệ', 'dept-eng', 'room-07', 'male', '#06B6D4', '#0F172A'],
  ['emp-07', 'AT-007', 'Phạm Minh Duy', 'Trưởng Phòng Sản Xuất', 'dept-prod', 'room-f2', 'male', '#0284C7', '#1E293B'],
  ['emp-08', 'AT-008', 'Nguyễn Xuân Quang', 'Trưởng Phòng Quản Lý Chất Lượng', 'dept-qc', 'room-f3', 'male', '#22C55E', '#111827'],
  ['emp-09', 'AT-009', 'Nguyễn Văn Đức', 'Trưởng Phòng Vật Tư & Kho Vận', 'dept-supply', 'room-f4', 'male', '#F59E0B', '#1E293B'],
  ['emp-10', 'AT-010', 'Dư Quốc Việt', 'Trưởng Phòng Kinh Doanh EV', 'dept-sales', 'room-02', 'male', '#D4AF37', '#0B1730'],
  ['emp-11', 'AT-011', 'Mai Danh Đức', 'Trưởng Phòng Marketing', 'dept-mkt', 'room-04', 'male', '#00D4FF', '#1E1B4B'],
  ['emp-12', 'AT-012', 'Nguyễn Vũ Anh Tuấn', 'Trưởng Phòng Tài Chính – Kế Toán', 'dept-fin', 'room-05', 'male', '#60A5FA', '#0F172A'],
  ['emp-13', 'AT-013', 'Phan Bá Định', 'Trưởng Phòng Nhân Sự', 'dept-hr', 'room-06', 'male', '#A855F7', '#1E1B4B'],
  ['emp-14', 'AT-014', 'Nguyễn Đức Kiên', 'Trưởng Phòng Công Nghệ Thông Tin', 'dept-it', 'room-06', 'male', '#6366F1', '#090D14'],
  ['emp-15', 'AT-015', 'Hoàng Nhật Anh', 'Trưởng Phòng CSKH & Bảo Hành', 'dept-cs', 'room-03', 'male', '#14B8A6', '#064E3B'],
  ['emp-16', 'AT-016', 'Đặng Trịnh Hải Nam', 'Chuyên Viên R&D Pin BEV', 'dept-rd', 'room-07', 'male', '#34D399', '#0F2929'],
  ['emp-17', 'AT-017', 'Huỳnh Tuấn Anh', 'Kỹ Sư Hệ Thống Truyền Động Điện', 'dept-rd', 'room-f1', 'male', '#10B981', '#1E293B'],
  ['emp-18', 'AT-018', 'Phạm Minh Dương', 'Chuyên Viên Thiết Kế Ngoại Thất AT', 'dept-design', 'room-04', 'male', '#38E8FF', '#172554'],
  ['emp-19', 'AT-019', 'Đào Hải Phong', 'Chuyên Viên Thiết Kế Nội Thất EV', 'dept-design', 'room-04', 'male', '#0EA5E9', '#1E293B'],
  ['emp-20', 'AT-020', 'Nguyễn Ngọc Vương', 'Kỹ Sư Điện – Tự Động Hóa', 'dept-eng', 'room-f2', 'male', '#06B6D4', '#0F172A'],
  ['emp-21', 'AT-021', 'Tạ Quang Sơn', 'Kỹ Sư Robot & Dây Chuyền', 'dept-eng', 'room-f2', 'male', '#38BDF8', '#1E293B'],
  ['emp-22', 'AT-022', 'Lưu Hoàng Thái', 'Kỹ Sư Phần Mềm Xe Điện (EV OS)', 'dept-it', 'room-06', 'male', '#818CF8', '#0F172A'],
  ['emp-23', 'AT-023', 'Thân Thành Đạt', 'Phó Phòng Sản Xuất', 'dept-prod', 'room-f2', 'male', '#0284C7', '#1E293B'],
  ['emp-24', 'AT-024', 'Đỗ Đặng Thành', 'Tổ Trưởng Lắp Ráp Thân Xe', 'dept-prod', 'room-f2', 'male', '#0369A1', '#334155'],
  ['emp-25', 'AT-025', 'Đỗ Đức Duy', 'Tổ Trưởng Dây Chuyền Pin', 'dept-prod', 'room-f1', 'male', '#0EA5E9', '#1E293B'],
  ['emp-26', 'AT-026', 'Nguyễn Quốc Mạnh Hùng', 'Tổ Trưởng Khu Sơn Tự Động', 'dept-prod', 'room-f2', 'male', '#38BDF8', '#334155'],
  ['emp-27', 'AT-027', 'Nguyễn Việt Cường', 'Chuyên Viên Lắp Ráp Nội Thất', 'dept-prod', 'room-f2', 'male', '#0284C7', '#1E293B'],
  ['emp-28', 'AT-028', 'Nguyễn Minh Đức', 'Chuyên Viên Kiểm Định Pin & BMS', 'dept-qc', 'room-f3', 'male', '#22C55E', '#111827'],
  ['emp-29', 'AT-029', 'Lê Hải Anh', 'Chuyên Viên Thử Nghiệm Xe Điện', 'dept-qc', 'room-f3', 'male', '#4ADE80', '#1E293B'],
  ['emp-30', 'AT-030', 'Bùi Duy Khánh', 'Chuyên Viên Vật Tư Pin & Chip', 'dept-supply', 'room-f4', 'male', '#F59E0B', '#1E293B'],
  ['emp-31', 'AT-031', 'Hoàng Đức Anh', 'Điều Phối Xuất Xưởng & Logistics', 'dept-supply', 'room-f4', 'male', '#FBBF24', '#0F172A'],
  ['emp-32', 'AT-032', 'Bùi Xuân Diệu', 'Phó Phòng Kinh Doanh Showroom', 'dept-sales', 'room-02', 'male', '#D4AF37', '#0B1730'],
  ['emp-33', 'AT-033', 'Lưu Xuân Đại', 'Chuyên Viên Tư Vấn AT S1 & AT X1', 'dept-sales', 'room-02', 'male', '#F59E0B', '#172554'],
  ['emp-34', 'AT-034', 'Nguyễn Hữu Huy', 'Chuyên Viên Tư Vấn AT R1 & AT T1', 'dept-sales', 'room-02', 'male', '#FDE68A', '#0B1730'],
  ['emp-35', 'AT-035', 'Hoàng Việt Anh', 'Chuyên Viên Lễ Tân & Bàn Giao Xe', 'dept-sales', 'room-01', 'male', '#38E8FF', '#090D14'],
  ['emp-36', 'AT-036', 'Bùi Đức Anh', 'Chuyên Viên Nội Dung & Truyền Thông', 'dept-mkt', 'room-04', 'male', '#00D4FF', '#1E1B4B'],
  ['emp-37', 'AT-037', 'Quản Đình Duy Anh', 'Chuyên Viên Kế Toán Doanh Thu', 'dept-fin', 'room-05', 'male', '#60A5FA', '#0F172A'],
  ['emp-38', 'AT-038', 'Nguyễn Trung Kiên', 'Chuyên Viên Phân Tích Tài Chính', 'dept-fin', 'room-05', 'male', '#3B82F6', '#1E293B'],
  ['emp-39', 'AT-039', 'Đào Anh Tuấn', 'Chuyên Viên Tuyển Dụng & Đào Tạo', 'dept-hr', 'room-06', 'male', '#A855F7', '#1E1B4B'],
  ['emp-40', 'AT-040', 'Phạm Đức Việt', 'Kỹ Sư Bảo Mật & Hệ Thống 3D', 'dept-it', 'room-06', 'male', '#6366F1', '#090D14'],
  ['emp-41', 'AT-041', 'Nguyễn Nam Anh', 'Chuyên Viên CSKH & Bảo Hành Pin EV', 'dept-cs', 'room-03', 'male', '#14B8A6', '#064E3B']
];

export const PURE_BEV_CARS = [
  // === 5 EXCLUSIVE AT MOTORS PURE BEV MODELS (SIMULATED DATA) ===
  ['car-at-s1-std', 'AT MOTORS', 'AT S1', 'Long Range AWD', 'Sedan Điện Hạng Sang', 2026, 'Thuần điện (BEV)', 480, 5, '1 cấp điện tử', 1890000000, 1620000000, 'Đen Titanium', '#090D14', 'DỮ LIỆU GIẢ LẬP · Pin 105 kWh · Tầm hoạt động ~660 km · Sạc nhanh 10–80%: 22 phút · 0–100 km/h 3.8s.', 1],
  ['car-at-s1-silver', 'AT MOTORS', 'AT S1', 'Executive Silver', 'Sedan Điện Hạng Sang', 2026, 'Thuần điện (BEV)', 480, 5, '1 cấp điện tử', 1980000000, 1690000000, 'Bạc Kim Loại', '#CBD5E1', 'DỮ LIỆU GIẢ LẬP · Pin 105 kWh · Tầm hoạt động ~660 km · Sạc nhanh 10–80%: 22 phút · Nội thất da Nappa.', 1],
  ['car-at-s1-blue', 'AT MOTORS', 'AT S1', 'Electric Edition', 'Sedan Điện Hạng Sang', 2026, 'Thuần điện (BEV)', 540, 5, '1 cấp điện tử', 2120000000, 1810000000, 'Xanh Điện AT', '#0284C7', 'DỮ LIỆU GIẢ LẬP · Pin 110 kWh · Tầm hoạt động ~690 km · Sạc nhanh 10–80%: 20 phút · ADAS Cấp 3.', 1],

  ['car-at-x1-std', 'AT MOTORS', 'AT X1', 'Dual-Motor AWD', 'SUV Điện Cao Cấp', 2026, 'Thuần điện (BEV)', 536, 5, '1 cấp điện tử', 2390000000, 2050000000, 'Trắng Ngọc Trai', '#F8FAFC', 'DỮ LIỆU GIẢ LẬP · Pin 118 kWh · Tầm hoạt động ~620 km · Sạc nhanh 10–80%: 24 phút · Treo khí nén.', 1],
  ['car-at-x1-gold', 'AT MOTORS', 'AT X1', 'Champagne Flagship', 'SUV Điện Cao Cấp', 2026, 'Thuần điện (BEV)', 580, 5, '1 cấp điện tử', 2650000000, 2260000000, 'Vàng Champagne', '#D4AF37', 'DỮ LIỆU GIẢ LẬP · Pin 122 kWh · Tầm hoạt động ~645 km · Sạc nhanh 10–80%: 22 phút · Âm thanh 3D.', 1],
  ['car-at-x1-dark', 'AT MOTORS', 'AT X1', 'Titanium Sport', 'SUV Điện Cao Cấp', 2026, 'Thuần điện (BEV)', 610, 5, '1 cấp điện tử', 2790000000, 2380000000, 'Xám Titan', '#334155', 'DỮ LIỆU GIẢ LẬP · Pin 122 kWh · Tầm hoạt động ~640 km · Sạc nhanh 10–80%: 22 phút · Gói thể thao.', 1],

  ['car-at-r1-hero', 'AT MOTORS', 'AT R1', 'Track GT 800V', 'Xe Thể Thao Điện', 2026, 'Thuần điện (BEV)', 885, 2, '1 cấp hiệu suất cao', 4950000000, 4120000000, 'Xanh Điện AT', '#00B4D8', 'DỮ LIỆU GIẢ LẬP · Pin 98 kWh · Tầm hoạt động ~540 km · Sạc siêu nhanh 10–80%: 18 phút · 0–100 km/h 2.3s.', 1],
  ['car-at-r1-black', 'AT MOTORS', 'AT R1', 'Stealth Carbon', 'Xe Thể Thao Điện', 2026, 'Thuần điện (BEV)', 940, 2, '1 cấp hiệu suất cao', 5450000000, 4560000000, 'Đen Titanium', '#090D14', 'DỮ LIỆU GIẢ LẬP · Pin 102 kWh · Tầm hoạt động ~555 km · Sạc 10–80%: 17 phút · Thân sợi carbon.', 1],
  ['car-at-r1-red', 'AT MOTORS', 'AT R1', 'Signature Red', 'Xe Thể Thao Điện', 2026, 'Thuần điện (BEV)', 885, 2, '1 cấp hiệu suất cao', 5150000000, 4290000000, 'Đỏ Đam Mê', '#DC2626', 'DỮ LIỆU GIẢ LẬP · Pin 98 kWh · Tầm hoạt động ~540 km · Sạc 10–80%: 18 phút · Phanh gốm carbon.', 1],

  ['car-at-m1-white', 'AT MOTORS', 'AT M1', 'Family Lounge 7S', 'MPV Điện Gia Đình', 2026, 'Thuần điện (BEV)', 410, 7, '1 cấp điện tử', 1750000000, 1490000000, 'Trắng Sứ', '#F1F5F9', 'DỮ LIỆU GIẢ LẬP · Pin 112 kWh · Tầm hoạt động ~580 km · Sạc 10–80%: 25 phút · Ghế cơ trưởng.', 1],
  ['car-at-m1-silver', 'AT MOTORS', 'AT M1', 'Business Suite', 'MPV Điện Gia Đình', 2026, 'Thuần điện (BEV)', 410, 6, '1 cấp điện tử', 1920000000, 1630000000, 'Bạc Kim Loại', '#94A3B8', 'DỮ LIỆU GIẢ LẬP · Pin 112 kWh · Tầm hoạt động ~580 km · Sạc 10–80%: 25 phút · Màn hình rạp 24 inch.', 0],

  ['car-at-t1-dark', 'AT MOTORS', 'AT T1', 'Utility 4x4 AWD', 'Pickup Điện Đa Dụng', 2026, 'Thuần điện (BEV)', 650, 5, '1 cấp điện tử', 2150000000, 1820000000, 'Đen Titanium', '#111827', 'DỮ LIỆU GIẢ LẬP · Pin 135 kWh · Tầm hoạt động ~610 km · Sạc 10–80%: 28 phút · Kéo tải 4.5 tấn.', 1],
  ['car-at-t1-blue', 'AT MOTORS', 'AT T1', 'Adventure Dual', 'Pickup Điện Đa Dụng', 2026, 'Thuần điện (BEV)', 650, 5, '1 cấp điện tử', 2280000000, 1930000000, 'Xanh Đại Dương', '#0369A1', 'DỮ LIỆU GIẢ LẬP · Pin 135 kWh · Tầm hoạt động ~610 km · Sạc 10–80%: 28 phút · Nguồn V2L 9.6kW.', 0],
  ['car-at-t1-silver', 'AT MOTORS', 'AT T1', 'Metallic Pro', 'Pickup Điện Đa Dụng', 2026, 'Thuần điện (BEV)', 720, 5, '1 cấp điện tử', 2420000000, 2040000000, 'Bạc Kim Loại', '#CBD5E1', 'DỮ LIỆU GIẢ LẬP · Pin 140 kWh · Tầm hoạt động ~630 km · Sạc 10–80%: 27 phút · Gầm khí nén nâng hạ.', 0]
];

export function migrateToNguyenAnhTuanMotors() {
  const now = new Date().toISOString();
  const alreadyMigrated = db
    .prepare("SELECT companyName FROM CompanySettings WHERE id = 1")
    .get();
  const empCount = db.prepare('SELECT COUNT(*) AS cnt FROM Employees').get().cnt;
  const hasChairman = db.prepare('SELECT id FROM ChairmanProfile WHERE id = 1').get();
  const hasProdOrders = db.prepare('SELECT COUNT(*) AS cnt FROM ProductionOrders').get().cnt;

  if (
    alreadyMigrated?.companyName === 'NGUYỄN ANH TUẤN MOTORS' &&
    empCount >= 41 &&
    hasChairman &&
    hasProdOrders > 0
  ) {
    return;
  }

  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('BEGIN TRANSACTION;');
  try {
    // 1. Company Settings & Brand Identity
    db.prepare(`
      INSERT INTO CompanySettings (id, companyName, shortName, industry, slogan, primaryColors, autoExecuteTasks, simulationSpeed, updatedAt)
      VALUES (1, ?, ?, ?, ?, ?, 1, 'normal', ?)
      ON CONFLICT(id) DO UPDATE SET
        companyName = excluded.companyName,
        shortName = excluded.shortName,
        industry = excluded.industry,
        slogan = excluded.slogan,
        primaryColors = excluded.primaryColors,
        updatedAt = excluded.updatedAt
    `).run(
      'NGUYỄN ANH TUẤN MOTORS',
      'AT MOTORS',
      'Nghiên cứu, thiết kế, sản xuất & kinh doanh ô tô điện 100% (BEV)',
      'DRIVE THE FUTURE',
      JSON.stringify(['#090D14', '#CBD5E1', '#00D4FF', '#FFFFFF', '#D4AF37']),
      now
    );

    // 2. Separate Chairman Profile (NOT counted inside the 41 employees!)
    db.prepare(`
      INSERT INTO ChairmanProfile (id, fullName, title, groupName, brandName, slogan, officeFloor, bio, updatedAt)
      VALUES (1, ?, ?, ?, ?, ?, 12, ?, ?)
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
      'Nhà sáng lập & người điều khiển chiến lược toàn tập đoàn ô tô điện thuần túy (BEV). Hồ sơ Chủ tịch được quản lý độc lập, không tính trùng vào danh sách 41 nhân viên.',
      now
    );

    // 3. Rebuild Departments (13 core corporate & factory departments)
    db.exec('DELETE FROM Departments;');
    const departments = [
      ['dept-exec', 'Ban Tổng Giám Đốc & Điều Hành', 'EXEC', 'Điều hành chiến lược toàn tập đoàn dưới sự chỉ đạo của Chủ tịch Nguyễn Anh Tuấn.', 'emp-01', 11, 98.4, 12000000000],
      ['dept-rd', 'Phòng Nghiên Cứu & Phát Triển (R&D)', 'R&D', 'Nghiên cứu công nghệ pin thể rắn, motor điện 800V và nền tảng xe tự hành.', 'emp-04', 7, 96.5, 9500000000],
      ['dept-design', 'Phòng Thiết Kế Ô Tô', 'DESIGN', 'Thiết kế kiểu dáng khí động học ngoại thất, nội thất và nhận diện AT.', 'emp-05', 4, 95.8, 3800000000],
      ['dept-eng', 'Phòng Kỹ Thuật & Công Nghệ', 'ENG', 'Kỹ thuật dây chuyền, tự động hóa robot hàn & tích hợp hệ thống điện.', 'emp-06', 7, 96.1, 4600000000],
      ['dept-prod', 'Phòng Sản Xuất', 'PROD', 'Quản lý nhà máy ANH TUẤN MOTORS FACTORY và toàn bộ dây chuyền lắp ráp BEV.', 'emp-07', 1, 95.4, 18000000000],
      ['dept-qc', 'Phòng Quản Lý Chất Lượng (QC)', 'QC', 'Kiểm định pin, BMS, an toàn va chạm và chạy thử xe trên đường thử.', 'emp-08', 1, 97.2, 3200000000],
      ['dept-supply', 'Phòng Vật Tư & Kho Vận', 'SUPPLY', 'Quản lý chuỗi cung ứng cell pin, bán dẫn, kho linh kiện & giao xe thành phẩm.', 'emp-09', 1, 94.7, 7400000000],
      ['dept-sales', 'Phòng Kinh Doanh EV', 'SALES', 'Vận hành Showroom tầng 2 tại Trụ sở, tư vấn, ký hợp đồng và bàn giao 5 dòng BEV.', 'emp-10', 2, 96.3, 4200000000],
      ['dept-mkt', 'Phòng Marketing', 'MKT', 'Quản lý thương hiệu NGUYỄN ANH TUẤN MOTORS, chiến dịch ra mắt xe điện toàn cầu.', 'emp-11', 4, 94.5, 3600000000],
      ['dept-fin', 'Phòng Tài Chính – Kế Toán', 'FIN', 'Hoạch định dòng tiền, báo cáo tài chính, chi phí nhà máy & doanh thu bán xe.', 'emp-12', 5, 95.9, 2800000000],
      ['dept-hr', 'Phòng Nhân Sự', 'HR', 'Quản lý 41 nhân sự chính thức, đào tạo kỹ sư EV và đánh giá KPI.', 'emp-13', 6, 94.8, 1900000000],
      ['dept-it', 'Phòng Công Nghệ Thông Tin', 'IT', 'Vận hành hạ tầng 3D, bảo mật hệ thống, EV OS và dữ liệu doanh nghiệp.', 'emp-14', 6, 96.8, 3400000000],
      ['dept-cs', 'Phòng CSKH & Bảo Hành', 'CS', 'Chăm sóc chủ xe điện, quản lý bảo hành pin 10 năm và hỗ trợ hậu mãi.', 'emp-15', 3, 95.2, 2300000000]
    ];
    const insertDept = db.prepare(`
      INSERT INTO Departments (id, name, code, description, headEmployeeId, floor, performanceScore, budgetVnd)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of departments) insertDept.run(...d);

    // 4. Rebuild Rooms cleanly (12 HQ Floors + 4 Factory Zones = 16 structured spaces!)
    db.exec('DELETE FROM Rooms;');
    const FH = 4.4;
    const rooms = [
      ['room-01', 1, 'Sảnh chính AT & Lễ tân VIP', 'dept-exec', 1, 'lobby', 'Sảnh trần cao, quầy lễ tân AT, màn hình LED 5 dòng xe BEV, bệ xoay AT R1 và tiếp đón khách VIP.', 0, 0, 0, 38, 22, '#00D4FF'],
      ['room-02', 2, 'Showroom Xe Điện AT (Tầng 2)', 'dept-sales', 2, 'showroom', 'Showroom 100% BEV tích hợp ngay trong Trụ sở: trưng bày AT S1, AT X1, AT R1, AT M1, AT T1, tư vấn & bàn giao.', 0, FH * 1, 0, 38, 22, '#00D4FF'],
      ['room-03', 3, 'Phòng Kinh doanh & CSKH – Bảo hành', 'dept-cs', 3, 'support', 'Điều phối kinh doanh, chăm sóc khách hàng sau bán và tiếp nhận bảo hành pin điện.', 0, FH * 2, 0, 36, 20, '#14B8A6'],
      ['room-04', 4, 'Phòng Marketing & Thiết kế Ô tô', 'dept-design', 4, 'creative', 'Studio thiết kế AT, sáng tạo chiến dịch truyền thông DRIVE THE FUTURE.', 0, FH * 3, 0, 36, 20, '#38BDF8'],
      ['room-05', 5, 'Phòng Tài chính – Kế toán & Pháp chế', 'dept-fin', 5, 'finance', 'Quản lý doanh thu, chi phí, hợp đồng mua bán xe điện và báo cáo tài chính.', 0, FH * 4, 0, 36, 20, '#60A5FA'],
      ['room-06', 6, 'Phòng Nhân sự & Công nghệ Thông tin', 'dept-it', 6, 'it', 'Quản trị 41 nhân sự, hệ thống máy chủ 3D, bảo mật và phần mềm EV OS.', 0, FH * 5, 0, 36, 20, '#6366F1'],
      ['room-07', 7, 'Phòng R&D, Kỹ thuật & Công nghệ Pin', 'dept-rd', 7, 'analytics', 'Nghiên cứu pin mật độ cao, động cơ điện 800V và kỹ thuật tự động hóa.', 0, FH * 6, 0, 36, 20, '#10B981'],
      ['room-08', 8, 'Khu làm việc chung, Pantry & Nghỉ ngơi', 'dept-hr', 8, 'lounge', 'Không gian mở co-working, quầy cà phê espresso và khu thư giãn cho nhân viên.', 0, FH * 7, 0, 36, 20, '#CBD5E1'],
      ['room-09', 9, 'Phòng họp nhỏ & Đào tạo nội bộ', 'dept-hr', 9, 'office', 'Các phòng họp nhóm, trung tâm đào tạo kỹ thuật viên EV và đối tác.', 0, FH * 8, 0, 36, 20, '#38E8FF'],
      ['room-10', 10, 'Phòng Họp Lớn Hội Đồng (42 chỗ)', 'dept-exec', 10, 'boardroom', 'Phòng họp lớn toàn tập đoàn với ghế Chủ tọa của Chủ tịch Nguyễn Anh Tuấn và 41 ghế nhân viên.', 0, FH * 9, 0, 38, 22, '#D4AF37'],
      ['room-11', 11, 'PHÒNG PHÓ CHỦ TỊCH', 'dept-exec', 2, 'vice_chairman', 'Phòng làm việc Phó Chủ tịch Đỗ Chí Hiếu – điều hành vận hành và dự án chiến lược.', 0, FH * 10, 0, 36, 20, '#00C8FF'],
      ['room-12', 12, 'PHÒNG CHỦ TỊCH', 'dept-exec', 2, 'chairman', 'Không gian điều hành tối cao của Chủ tịch Nguyễn Anh Tuấn – tầm nhìn toàn cảnh thành phố & nhà máy.', 0, FH * 11, 0, 38, 22, '#D4AF37'],
      // Factory Rooms (Zone 2)
      ['room-f1', 13, 'Nhà máy · Khu R&D Pin & Truyền Động', 'dept-prod', 1, 'factory', 'Dây chuyền sản xuất pack pin BEV và lắp ráp e-axle 800V.', 0, 0, 0, 24, 24, '#10B981'],
      ['room-f2', 14, 'Nhà máy · Dây Chuyền Lắp Ráp & Sơn', 'dept-prod', 1, 'factory', 'Dây chuyền lắp ráp thân xe với robot công nghiệp, buồng sơn tự động & nội thất.', 0, 0, 0, 28, 24, '#00D4FF'],
      ['room-f3', 15, 'Nhà máy · Kiểm Định QC & Đường Thử', 'dept-qc', 1, 'factory', 'Kiểm tra chất lượng pin, an toàn điện cao áp và đường thử EV ngoài trời.', 0, 0, 0, 22, 24, '#22C55E'],
      ['room-f4', 16, 'Nhà máy · Kho Linh Kiện & Xuất Xưởng', 'dept-supply', 1, 'factory', 'Tiếp nhận nguyên vật liệu, kho linh kiện và bãi đỗ xe thành phẩm xuất xưởng.', 0, 0, 0, 22, 24, '#F59E0B']
    ];
    const insertRoom = db.prepare(`
      INSERT INTO Rooms (id, roomNumber, name, departmentId, floor, roomType, description, posX, posY, posZ, width, depth, accentColor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of rooms) insertRoom.run(...r);

    // 5. Replace ALL employees with EXACT 41 Employees (0 duplicates, 0 fake extras!)
    db.exec('DELETE FROM EmployeeSkills;');
    db.exec('DELETE FROM Employees;');
    const insertEmp = db.prepare(`
      INSERT INTO Employees (id, code, name, role, departmentId, roomId, status, currentTask, taskProgress, avatarColor, suitColor, hairColor, gender, animationMode, performanceScore, tasksCompleted, posX, posY, posZ)
      VALUES (?, ?, ?, ?, ?, ?, 'Working', ?, ?, ?, ?, '#1E1B18', ?, 'typing', ?, ?, 0, 0, 0)
    `);
    const insertSkill = db.prepare(`
      INSERT INTO EmployeeSkills (id, employeeId, skillOrder, skillCode, skillName, description, proficiency)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const roomCoords = new Map(rooms.map((r) => [r[0], { x: r[7], y: r[8], z: r[9] }]));
    const slotCount = new Map();

    EXACT_41_EMPLOYEES.forEach(([id, code, name, role, deptId, roomId, gender, avatarColor, suitColor], idx) => {
      const slot = slotCount.get(roomId) || 0;
      slotCount.set(roomId, slot + 1);
      const rc = roomCoords.get(roomId) || { x: 0, y: 0, z: 0 };
      const isFactory = roomId.startsWith('room-f');
      const perf = Number((92.5 + ((idx * 7) % 65) / 10).toFixed(1));
      const prog = 55 + ((idx * 11) % 42);
      const done = 6 + ((idx * 3) % 14);
      const taskText = isFactory
        ? `Vận hành khu vực nhà máy – ${role}`
        : `Thực hiện nhiệm vụ chuyên môn – ${role}`;

      insertEmp.run(id, code, name, role, deptId, roomId, taskText, prog, avatarColor, suitColor, gender, perf, done);
      db.prepare('UPDATE Employees SET posX = ?, posY = ?, posZ = ?, animationMode = ? WHERE id = ?').run(
        rc.x + ((slot % 4) * 2.2 - 3.3),
        rc.y,
        rc.z + (Math.floor(slot / 4) * 2.0 - 1.5),
        isFactory ? 'working' : idx % 5 === 0 ? 'walking' : 'typing',
        id
      );

      insertSkill.run(`sk-${id}-1`, id, 1, 'EV Expertise', `Chuyên môn ${role}`, `Nghiệp vụ trọng tâm tại ${role} – NGUYỄN ANH TUẤN MOTORS.`, 92 + (idx % 7));
      insertSkill.run(`sk-${id}-2`, id, 2, 'Team Coordination', 'Phối hợp liên phòng ban', 'Kết nối dữ liệu Trụ sở & Nhà máy EV trong hệ thống 3D.', 90 + (idx % 8));
    });

    // 6. Replace Cars strictly with 100% Pure BEV AT MOTORS lineup (ZERO ICE/Hybrid!)
    db.exec('DELETE FROM CarInventory;');
    db.exec('DELETE FROM Cars;');
    const insertCar = db.prepare(`
      INSERT INTO Cars (id, brand, model, variant, category, year, fuelType, powerHp, seats, transmission, priceVnd, costVnd, color, hexColor, specs, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertInv = db.prepare(`
      INSERT INTO CarInventory (id, carId, vinPrefix, warehouseZone, quantity, reserved, status, lastUpdated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    PURE_BEV_CARS.forEach((c, idx) => {
      insertCar.run(...c);
      insertInv.run(
        `inv-${c[0]}`,
        c[0],
        `ATM-${c[2].replace(/\s+/g, '')}-2026`,
        idx < 6 ? 'Showroom Tầng 2 – Trụ sở' : 'Kho Thành Phẩm – Nhà Máy EV',
        4 + (idx % 7),
        idx % 3 === 0 ? 1 : 0,
        'Sẵn sàng giao',
        now
      );
    });

    // 7. Repoint existing FK references safely to valid new employee/car IDs
    db.prepare("UPDATE Customers SET assignedEmployeeId = 'emp-10'").run();
    db.prepare("UPDATE Orders SET salesEmployeeId = 'emp-10', carId = 'car-at-s1-std'").run();
    db.prepare("UPDATE Orders SET carId = 'car-at-x1-std' WHERE id = 'ord-02'").run();
    db.prepare("UPDATE Orders SET carId = 'car-at-r1-hero' WHERE id = 'ord-03'").run();
    db.prepare("UPDATE Orders SET carId = 'car-at-m1-white' WHERE id = 'ord-04'").run();
    db.prepare("UPDATE Orders SET carId = 'car-at-t1-dark' WHERE id = 'ord-05'").run();
    db.prepare("UPDATE MaintenanceSchedules SET technicianId = 'emp-41', carModel = 'AT S1 Long Range AWD'").run();
    db.prepare("UPDATE GarageServiceOrders SET technicianId = 'emp-08'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT S1 Long Range' WHERE id = 'srv-01'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT X1 Dual-Motor' WHERE id = 'srv-02'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT R1 Track GT' WHERE id = 'srv-03'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT M1 Family Lounge' WHERE id = 'srv-04'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT T1 Utility 4x4' WHERE id = 'srv-05'").run();
    db.prepare("UPDATE GarageServiceOrders SET carModel = 'AT S1 Electric' WHERE id = 'srv-06'").run();
    db.prepare("UPDATE MarketingCampaigns SET ownerId = 'emp-11', targetModel = 'AT S1 & AT R1'").run();
    db.prepare("UPDATE Reports SET authorId = 'emp-01', departmentId = 'dept-exec', title = 'Báo cáo Điều hành Tập đoàn NGUYỄN ANH TUẤN MOTORS', summary = 'Hệ thống 2 khu vực (Trụ sở 12 tầng + Nhà máy EV), 41 nhân sự chính thức và 5 dòng xe thuần điện BEV đang hoạt động đồng bộ.'").run();
    db.prepare("UPDATE Tasks SET assigneeId = 'emp-01', departmentId = 'dept-exec'").run();
    db.prepare("UPDATE TaskHistory SET employeeId = 'emp-01'").run();
    db.prepare("UPDATE MeetingParticipants SET employeeId = 'emp-01' WHERE employeeId NOT IN (SELECT id FROM Employees)").run();
    db.prepare("UPDATE MeetingActionItems SET assigneeId = 'emp-07' WHERE assigneeId NOT IN (SELECT id FROM Employees)").run();
    db.prepare("UPDATE Meetings SET organizerId = 'emp-01' WHERE organizerId NOT IN (SELECT id FROM Employees)").run();
    db.prepare("UPDATE TestDriveBookings SET carId = 'car-at-r1-hero', carName = 'AT R1 Track GT 800V', assignedEmployeeId = 'emp-34' WHERE id = 'bk-01'").run();
    db.prepare("UPDATE TestDriveBookings SET carId = 'car-at-x1-std', carName = 'AT X1 Dual-Motor AWD', assignedEmployeeId = 'emp-33' WHERE id = 'bk-02'").run();

    // 8. Seed R&D Projects, Production Orders, QC Checks, Components & EV Warranties
    db.exec('DELETE FROM RdProjects; DELETE FROM ProductionOrders; DELETE FROM QualityChecks; DELETE FROM Components; DELETE FROM EvWarranties;');

    const insRd = db.prepare('INSERT INTO RdProjects VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insRd.run('rd-01', 'RD-2026-01', 'Pin thể rắn AT SolidCell Gen 2', 'AT S1 / AT X1', 'Thử nghiệm Lab', 'emp-04', 4200000000, 68, 'Đang nghiên cứu', 'Dữ liệu giả lập: Mục tiêu tăng mật độ năng lượng 25%, sạc 10–80% trong 14 phút.', now);
    insRd.run('rd-02', 'RD-2026-02', 'Hệ truyền động 800V e-Axle Dual', 'AT R1', 'Nguyên mẫu', 'emp-17', 3100000000, 82, 'Đang thử nghiệm', 'Dữ liệu giả lập: Hiệu suất chuyển đổi 96.5%, tối ưu làm mát dầu chủ động.', now);
    insRd.run('rd-03', 'RD-2026-03', 'Phần mềm tự lái AT Pilot 3.0', 'Toàn bộ dòng AT', 'Phát triển AI', 'emp-22', 2600000000, 54, 'Đang nghiên cứu', 'Dữ liệu giả lập: Nhận diện làn đường, đỗ xe tự động & trợ lý giọng nói tiếng Việt.', now);
    insRd.run('rd-04', 'RD-2026-04', 'Khung gầm nhôm đúc nguyên khối', 'AT M1 / AT T1', 'Hoàn thiện CAD', 'emp-05', 1850000000, 91, 'Sắp chuyển sản xuất', 'Dữ liệu giả lập: Giảm 140 kg trọng lượng thân xe, tăng độ cứng xoắn.', now);

    const insProd = db.prepare('INSERT INTO ProductionOrders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insProd.run('po-01', 'SX-2026-001', 'car-at-s1-std', 'AT S1 Long Range AWD', '#090D14', 12, 'Dây chuyền A1 – Sedan', 'Lắp ráp thân xe', 72, 'Đang sản xuất', 'emp-24', now, now);
    insProd.run('po-02', 'SX-2026-002', 'car-at-x1-std', 'AT X1 Dual-Motor AWD', '#F8FAFC', 10, 'Dây chuyền B1 – SUV', 'Khu sơn tự động', 58, 'Đang sản xuất', 'emp-26', now, now);
    insProd.run('po-03', 'SX-2026-003', 'car-at-r1-hero', 'AT R1 Track GT 800V', '#00B4D8', 4, 'Dây chuyền Hiệu Suất Cao', 'Lắp ráp nội thất', 84, 'Đang sản xuất', 'emp-27', now, now);
    insProd.run('po-04', 'SX-2026-004', 'car-at-m1-white', 'AT M1 Family Lounge', '#CBD5E1', 6, 'Dây chuyền B2 – MPV', 'Kiểm định chất lượng', 94, 'Chờ xuất xưởng', 'emp-08', now, now);
    insProd.run('po-05', 'SX-2026-005', 'car-at-t1-dark', 'AT T1 Utility 4x4', '#111827', 8, 'Dây chuyền C1 – Pickup', 'Lắp ráp hệ thống pin', 42, 'Đang sản xuất', 'emp-25', now, now);

    const insQc = db.prepare('INSERT INTO QualityChecks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insQc.run('qc-01', 'QC-2026-01', 'po-04', 'AT M1 Family Lounge', 'ATM1VN202600041', 'emp-08', 1, 1, 1, 99.2, 'Đạt chuẩn', 'Đạt toàn bộ 128 bài kiểm tra điện cao áp và kín nước pin IP68.', now);
    insQc.run('qc-02', 'QC-2026-02', 'po-03', 'AT R1 Track GT 800V', 'ATR1VN202600019', 'emp-28', 1, 1, 1, 98.7, 'Đạt chuẩn', 'Kiểm tra cân bằng cell pin 800V và hiệu năng phanh tái tạo đạt chuẩn.', now);
    insQc.run('qc-03', 'QC-2026-03', 'po-01', 'AT S1 Long Range AWD', 'ATS1VN202600105', 'emp-29', 1, 1, 0, 91.5, 'Cần hiệu chỉnh', 'Đang hiệu chỉnh cảm biến radar ADAS phía trước.', now);

    const insComp = db.prepare('INSERT INTO Components VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insComp.run('cmp-bat-105', 'EV-BAT-105', 'Pack Pin BEV 105 kWh (AT S1)', 'Pin cao áp', 48, 15, 240000000, 'AT Battery Gigaline', 'Kho Pin Chống Cháy', now);
    insComp.run('cmp-bat-135', 'EV-BAT-135', 'Pack Pin BEV 135 kWh (AT T1)', 'Pin cao áp', 22, 10, 310000000, 'AT Battery Gigaline', 'Kho Pin Chống Cháy', now);
    insComp.run('cmp-mtr-800', 'EV-MTR-800V', 'Động cơ điện e-Axle 800V', 'Truyền động điện', 64, 20, 95000000, 'AT Powertrain', 'Kho Linh Kiện A', now);
    insComp.run('cmp-mcu-ai', 'EV-MCU-AI3', 'Chip điều khiển trung tâm ADAS', 'Bán dẫn & Điện tử', 18, 25, 38000000, 'Global Silicon Supply', 'Kho Điện Tử Sạch', now);
    insComp.run('cmp-scr-oled', 'EV-OLED-17', 'Màn hình OLED cong trung tâm 17"', 'Nội thất', 85, 25, 22000000, 'Vision Display Tech', 'Kho Linh Kiện B', now);
    insComp.run('cmp-whl-21', 'EV-WHL-21AT', 'Mâm hợp kim AT Aero 21 inch', 'Khung gầm', 120, 32, 9500000, 'AT Alloy Works', 'Kho Cơ Khí', now);

    const insWr = db.prepare('INSERT INTO EvWarranties VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insWr.run('wr-01', 'BH-2026-001', 'Nguyễn Minh Hoàng', 'AT S1 Long Range AWD', 'ATS1VN202600008', 'Bảo hành Pin 10 năm', 'Kiểm tra định kỳ độ chai pin SoH (đạt 99.1%).', 'emp-41', 'Hoàn thành', '2036-06-15', now);
    insWr.run('wr-02', 'BH-2026-002', 'Trần Thị Lan Anh', 'AT X1 Dual-Motor AWD', 'ATX1VN202600023', 'Cập nhật OTA & ADAS', 'Cập nhật phần mềm AT Pilot 2.8 miễn phí.', 'emp-15', 'Đang xử lý', '2036-08-20', now);
    insWr.run('wr-03', 'BH-2026-003', 'Lê Quốc Bảo', 'AT R1 Track GT 800V', 'ATR1VN202600003', 'Cổng sạc nhanh CCS2', 'Vệ sinh & hiệu chỉnh khóa cổng sạc DC 350kW.', 'emp-41', 'Chờ linh kiện', '2036-09-10', now);

    // 9. Update welcome message & activity log
    db.exec('DELETE FROM ChatMessages;');
    db.prepare(`
      INSERT INTO ChatMessages (channel, employeeId, sender, message, metadataJson, createdAt)
      VALUES ('central', 'emp-chairman', 'Chủ tịch Nguyễn Anh Tuấn', ?, ?, ?)
    `).run(
      'Chào mừng đến hệ thống điều hành tập đoàn NGUYỄN ANH TUẤN MOTORS ("DRIVE THE FUTURE") — Chủ tịch: Nguyễn Anh Tuấn, Phó Chủ tịch: Đỗ Chí Hiếu cùng 41 nhân sự và 5 dòng xe thuần điện BEV (AT S1, AT X1, AT R1, AT M1, AT T1).',
      JSON.stringify({ role: 'assistant' }),
      now
    );

    db.prepare(`
      INSERT INTO ActivityLogs (actor, action, targetType, targetId, detail, createdAt)
      VALUES ('Chủ tịch Nguyễn Anh Tuấn', 'Nâng cấp Tập đoàn AT MOTORS', 'Corporate', '1', 'Hoàn tất chuyển đổi sang NGUYỄN ANH TUẤN MOTORS: 41 nhân viên chuẩn hóa, 5 dòng BEV, Trụ sở 12 tầng + Nhà máy EV.', ?)
    `).run(now);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON;');
  }
}
