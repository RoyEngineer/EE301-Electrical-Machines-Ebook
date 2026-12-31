/* EE 301 — Virtual Lab v3 Catalog, Equipment Inspector & Guided Walkthrough
 * Grounded in EIU Official Lab PDFs (0. INTRODUCTION – 7. APPARATUS) & Lucas-Nülle 0.3 kW System
 * Hover tooltip (desktop) · Right-click detailed card (desktop) · Info button / long-press (touch)
 */
(function () {
  "use strict";

  const EQUIPMENT = {
    "SO3212-5U": {
      code: "SO3212-5U",
      name: "Bộ nguồn đa năng AC/DC",
      enName: "Universal Three-Phase Power Supply",
      category: "Nguồn điện",
      short: "Cấp nguồn 3×230/400 V AC, DC cố định 210 V & điều chỉnh 0–250 V",
      desc: "Module nguồn trung tâm của bàn thí nghiệm Lucas-Nülle, tích hợp bảo vệ quá tải/ngắn mạch và công tắc đóng cắt động lực. Dùng để cấp áp phần ứng DC, kích từ, nguồn 1 pha hoặc 3 pha cho toàn bộ 7 bài Lab EE 301.",
      specs: ["Lưới vào: 3×230/400 V, 50 Hz", "DC cố định: 210 V / 6 A", "DC điều chỉnh: 0–250 V / 10 A", "Bảo vệ quá tải chỉnh: 6.3–16 A"],
      safety: "Luôn vặn núm điện áp về 0 V trước khi bật/tắt nguồn. Tuyệt đối không nối tắt trực tiếp L–N hoặc (+220V)–(0V) (Rubric −2đ).",
    },
    "SO5127-1Z": {
      code: "SO5127-1Z",
      name: "Đồng hồ đo đa năng RMS",
      enName: "Digital/Analog Multifunction Power Meter",
      category: "Đo lường",
      short: "Đo đồng thời U, I (AC/DC), P, Q, S, cosφ — tối đa 600 V / 20 A",
      desc: "Đồng hồ đa năng Analog/Digital hiển thị cùng lúc 4 đại lượng RMS thực (AC, DC, AC+DC) và kết nối USB với máy tính để xem dạng sóng giống dao động ký. Tích hợp mạch nhân U·I để tự tính công suất tác dụng, phản kháng và hệ số công suất.",
      specs: ["Ngưỡng đo tối đa: 600 V / 20 A", "Đo: U, I, P, Q, S, cosφ", "Hiển thị đồng thời: 4 kênh + đồ thị", "Nguồn phụ: 230 V, 50 Hz (USB PC)"],
      safety: "Chốt A+/A− PHẢI mắc NỐI TIẾP với tải; chốt V+/V− mắc SONG SONG hai đầu nguồn/tải. Mắc nhầm A song song nguồn gây cháy cầu chì (−2đ).",
    },
    "SO3636-7A": {
      code: "SO3636-7A",
      name: "Bộ điều khiển & hãm Servo 0.3 kW",
      enName: "ActiveServo Drive / Test Bench Controller",
      category: "Servo & Tải động",
      short: "Động cơ/hãm Servo giả lập tải thực tế, PC Mode (ActiveServo)",
      desc: "Bộ điều khiển máy điện Servo 4 góc phần tư giúp giữ tốc độ không đổi (Speed Control), quét mô-men hãm (Torque Control) hoặc mô phỏng tải động (Pump/Fan, Flywheel, Calender, Hoist) qua phần mềm ActiveServo trên máy tính.",
      specs: ["Công suất: 0.3 kW (4 góc phần tư)", "Tốc độ tối đa: 4000 rpm", "Mô-men tối đa: 10 N·m", "Nguồn cấp: 320–528 V, 45–65 Hz"],
      safety: "Cập nhật đúng nhãn máy (Machine) trong Settings → Preset và đổi Slope Step = 10 trước khi đo để đồ thị mịn và không quá tải Servo.",
    },
    "SO3636-6V": {
      code: "SO3636-6V",
      name: "Bàn thử nghiệm Servo 0.3 kW (Phiên bản 6V)",
      enName: "Servo Machine Test Bench 0.3 kW",
      category: "Servo & Tải động",
      short: "Bàn đo đặc tính cơ & mô phỏng tải cho động cơ DC/KĐB/Lab 7",
      desc: "Cụm động cơ–phanh Servo đồng trục dùng trong các bài Lab 2 (DC), Lab 4 (KĐB P1), Lab 5 (KĐB P2) và Lab 7 (Timing Diagram 100 s RMS). Kết hợp bộ ghép trục cơ khí và che chắn bảo vệ quay an toàn.",
      specs: ["Dải máy: 0.3 kW (DC / AC 3φ)", "Chế độ: Manual & PC Mode", "Tích hợp bảo vệ quá nhiệt cuộn dây", "Xuất tín hiệu góc/tốc độ đồng bộ"],
      safety: "Chỉ đóng điện khi nắp che khớp nối trục đã khóa chắc chắn và đã cài giới hạn tốc độ trong tab Options của ActiveServo.",
    },
    "CO3212-6W": {
      code: "CO3212-6W",
      name: "Bộ tải vạn năng 300 W",
      enName: "Universal Load & Field Rheostat Unit",
      category: "Tải & Biến trở",
      short: "Biến trở 0–1 kΩ/500 W & 0–2.2 kΩ/20 W cho DC & đồng bộ",
      desc: "Cung cấp điện trở khởi động, điện trở tải cho máy phát DC/đồng bộ và biến trở điều chỉnh dòng kích từ tinh. Dùng trực tiếp để khảo sát đặc tính không tải, đặc tính ngoài và điều khiển tốc độ động cơ DC.",
      specs: ["Biến trở công suất: 0–1 kΩ / 500 W", "Biến trở kích từ: 0–2.2 kΩ / 20 W", "Điện trở cố định: 1 kΩ / 180 W", "Ứng dụng: Lab 2, Lab 6"],
      safety: "Vặn biến trở kích từ về vị trí an toàn trước khi khởi động DC; tránh để hở mạch kích từ khi động cơ đang mang áp phần ứng.",
    },
    "SO3212-6M": {
      code: "SO3212-6M",
      name: "Biến áp cách ly điều chỉnh kích từ",
      enName: "Isolating Variable Excitation Transformer",
      category: "Nguồn kích từ",
      short: "Cấp nguồn kích từ cách ly 0–230 V / 2 A (hoặc 0–30 V / 10 A)",
      desc: "Biến áp cách ly điều chỉnh liên tục kết hợp mạch chỉnh lưu để cấp dòng kích từ độc lập ổn định cho máy điện DC (Lab 2) và rotor máy điện đồng bộ (Lab 6), đảm bảo an toàn cách điện với lưới.",
      specs: ["Ngõ ra chính: 0–230 V / 2 A", "Ngõ ra phụ: 0–30 V / 10 A", "Nguồn cấp: 230 V, 50 Hz", "Cách ly an toàn cấp SELV/công nghiệp"],
      safety: "Giữ dòng kích từ Ikt trong dải định mức trên nhãn máy; thay đổi Ikt từ từ khi đang hòa đồng bộ hoặc quét đường cong chữ V.",
    },
    "SO3212-5K": {
      code: "SO3212-5K",
      name: "Bộ tải R–L–C cho máy biến áp",
      enName: "Switchable R–L–C Load Module",
      category: "Tải & Biến trở",
      short: "Tải trở 230 V/25 W, tụ 3×1 μF & cuộn cảm 3×6.7 H",
      desc: "Module tải tổng hợp cho phép đóng riêng hoặc phối hợp tải thuần trở (bóng đèn R), tải cảm (cuộn dây L) và tải dung (tụ điện C) vào thứ cấp MBA để đo độ thay đổi điện áp ΔU và hệ số cosφ.",
      specs: ["Tải R: bóng đèn 230 V / 25 W", "Tải C: 3 × 1 μF / 230 V", "Tải L: 3 × 6.7 H / 230 V", "Ứng dụng: Lab 1 (Mục 1.3)"],
      safety: "Ngắt nguồn và xả điện tụ trước khi tháo/đổi dây trên tải dung C để tránh giật điện tích dư.",
    },
    "SE2672-3D": {
      code: "SE2672-3D",
      name: "Máy điện DC kích từ độc lập 0.3 kW",
      enName: "DC Shunt / Separately Excited Machine",
      category: "Máy điện",
      short: "Hoạt động như động cơ hoặc máy phát DC (A1–A2 · E1–E2)",
      desc: "Máy điện một chiều kích từ độc lập/song song công suất 0.3 kW, gắn đồng trục với bàn Servo SO3636-6V. Cho phép thực hiện đầy đủ thí nghiệm động cơ DC, điều khiển tốc độ bằng Ua/If/Rphụ và máy phát DC.",
      specs: ["Cuộn phần ứng: A1–A2 (220 V DC)", "Cuộn kích từ: E1–E2 (0.28–0.3 A)", "Công suất định mức: 0.3 kW", "Ứng dụng: Lab 2 (Mục 1 & 2)"],
      safety: "ĐẢM BẢO có dòng kích từ If trước khi cấp Ua! Mất kích từ đột ngột làm động cơ DC tăng tốc lồng tốc gây nguy hiểm.",
    },
    "SE2672-3G": {
      code: "SE2672-3G",
      name: "Động cơ KĐB 3 pha rotor lồng sóc 0.3 kW",
      enName: "3-Phase Squirrel-Cage Induction Motor",
      category: "Máy điện",
      short: "Đấu Sao (Y) / Tam giác (Δ) · 6 đầu dây U1–V1–W1 / U2–V2–W2",
      desc: "Động cơ không đồng bộ 3 pha tiêu chuẩn trong Lab 4 để khảo sát đặc tính cơ M(n), độ trượt s, công suất P2, hiệu suất η, khởi động Y→Δ và bù công suất phản kháng Q bằng tụ bù.",
      specs: ["Nguồn định mức: 3×400 V Y / 230 V Δ", "Tốc độ đồng bộ: 1500 rpm (4 cực, 50 Hz)", "Công suất: 0.3 kW", "Đầu nối: U1–V1–W1, U2–V2–W2"],
      safety: "Tháo cầu nối chụm cũ trước khi đổi giữa đấu Sao (Y) và Tam giác (Δ). Nối tắt 2 pha nguồn sẽ gây ngắn mạch ngay lập tức.",
    },
    "SE2672-3K": {
      code: "SE2672-3K",
      name: "Động cơ 2 tốc độ Dahlander (Δ–YY)",
      enName: "Dahlander Pole-Changing Motor (4/2 Poles)",
      category: "Máy điện",
      short: "Chuyển tốc 2 cấp 1500/3000 rpm qua đầu 1U–1V–1W & 2U–2V–2W",
      desc: "Động cơ không đồng bộ 3 pha đấu nối Dahlander cho phép thay đổi tỷ lệ số cực 2:1 (4 cực ↔ 2 cực) chỉ bằng 1 cuộn dây stator. Khảo sát rõ sự khác nhau giữa tải Pump/Fan và tải nâng hạ (Lifting Drive).",
      specs: ["Cấp thấp (Δ): 4 cực (~1400 rpm)", "Cấp cao (YY): 2 cực (~2800 rpm)", "Đầu dây: 1U–1V–1W, 2U–2V–2W", "Ứng dụng: Lab 5 (Mục 1)"],
      safety: "Khi đổi từ Δ sang YY bắt buộc mở nguồn, tháo liên kết cũ rồi mới đấu lại để tránh ngắn mạch cuộn dây.",
    },
    "SE2672-3L": {
      code: "SE2672-3L",
      name: "Động cơ KĐB 2 cuộn dây riêng biệt",
      enName: "Two-Separate-Winding Pole-Changing Motor",
      category: "Máy điện",
      short: "Hai cuộn stator độc lập (4 cực & 2 cực) chuyển cấp tốc độ",
      desc: "Động cơ có hai bộ dây quấn stator độc lập cho phép chuyển đổi giữa hai tốc độ không ràng buộc tỷ lệ 2:1 như Dahlander. Cuộn không sử dụng phải để hở mạch hoàn toàn khi cấp nguồn cho cuộn còn lại.",
      specs: ["Cuộn 1: 4 cực (tốc độ thấp)", "Cuộn 2: 2 cực (tốc độ cao)", "Hai bộ đầu dây cách ly", "Ứng dụng: Lab 5 (Mục 2)"],
      safety: "Chỉ cấp nguồn 3 pha cho MỘT cuộn dây tại một thời điểm; không bao giờ nối chung nguồn vào cả 2 cuộn cùng lúc.",
    },
    "SE2672-3W": {
      code: "SE2672-3W",
      name: "Bộ tụ bù công suất phản kháng 3 pha",
      enName: "3-Phase Power Factor Correction Capacitor Bank",
      category: "Bù công suất",
      short: "Tụ bù 1 μF / 2 μF mỗi pha cải thiện cosφ cho ĐCKĐB",
      desc: "Module tụ bù mắc song song với động cơ KĐB 3 pha (Mục 1.4, Lab 4) giúp giảm dòng phản kháng Q lấy từ lưới, nâng hệ số công suất cosφ và giảm công suất biểu kiến S trên dây dẫn.",
      specs: ["Giá trị: 1 μF hoặc 2 μF / pha", "Điện áp làm việc: 400 V AC", "Hiệu quả: giảm Q, giảm I dây, tăng cosφ", "Ứng dụng: Lab 4 (Mục 1.4)"],
      safety: "Luôn chờ vài giây để điện trở xả tụ làm việc sau khi ngắt nguồn rồi mới thao tác đổi tụ.",
    },
    "SE2672-3Y": {
      code: "SE2672-3Y",
      name: "Động cơ KĐB 3 pha tích hợp Thermistor PTC",
      enName: "3-Phase Induction Motor with PTC Sensors",
      category: "Máy điện",
      short: "Cảm biến nhiệt PTC (T1–T2) gắn sâu trong lõi dây quấn stator",
      desc: "Động cơ KĐB 3 pha chuyên dụng cho Lab 7 có tích hợp cảm biến nhiệt hệ số dương (PTC) nối ra hai chốt T1–T2. Khi quá nhiệt gần ngưỡng tác động, điện trở PTC tăng vọt theo hàm mũ để ngắt rơ-le bảo vệ.",
      specs: ["Đầu cảm biến nhiệt: T1–T2", "Loại cảm biến: PTC (Positive Temp Coeff.)", "Ghép tải: Bánh đà Flywheel", "Ứng dụng: Lab 7 (Mục 3)"],
      safety: "Không cấp điện áp động lực 230/400 V trực tiếp vào hai chốt T1–T2 — chỉ nối vào ngõ cảm biến mạch điều khiển trên CO3213-7X.",
    },
    "CO3212-1W": {
      code: "CO3212-1W",
      name: "Bộ công tắc chuyển đổi Y–Δ",
      enName: "Star–Delta Switch Module",
      category: "Khí cụ đóng cắt",
      short: "Chuyển đấu nối cuộn stator giữa Sao (Y) và Tam giác (Δ)",
      desc: "Module công tắc tay/tổ hợp chuyển mạch nhanh giữa chế độ khởi động Sao (giảm dòng khởi động còn 1/3) và chế độ làm việc Tam giác trong bài thí nghiệm Lab 4.",
      specs: ["Vị trí: 0 – Y – Δ", "Giảm dòng & mô-men khởi động: ×1/3", "Bảo vệ cách điện: 400 V AC", "Ứng dụng: Lab 4 (Mục 1.1–1.3)"],
      safety: "Chờ động cơ tăng tốc ổn định ở chế độ Sao rồi mới chuyển nhanh sang Tam giác để tránh quá dòng xung.",
    },
    "SO3212-2D": {
      code: "SO3212-2D",
      name: "Bảng nhãn & đầu nối ĐCKĐB lồng sóc",
      enName: "Motor Terminal & Switch Panel (Squirrel-Cage)",
      category: "Phụ kiện đo",
      short: "Giao diện bảng cực U1–V1–W1 / U2–V2–W2 cho SE2672-3G",
      desc: "Mặt trước tiêu chuẩn Lucas-Nülle giúp đấu nối an toàn bằng dây cắm 4 mm tới 6 đầu dây cuộn stator của động cơ KĐB rotor lồng sóc mà không cần mở hộp cực trên thân máy.",
      specs: ["Chuẩn giắc: 4 mm an toàn cách điện", "Nhãn cực: U1, V1, W1, U2, V2, W2, PE", "Tích hợp sơ đồ cuộn dây trên mặt panel", "Ứng dụng: Lab 4"],
      safety: "Cắm chặt giắc 4 mm và nối dây tiếp địa PE màu xanh-vàng trước khi đóng nguồn 3 pha.",
    },
    "SO3212-2H": {
      code: "SO3212-2H",
      name: "Bộ chuyển mạch Dahlander (Δ–YY)",
      enName: "Dahlander Speed Selector Switch",
      category: "Khí cụ đóng cắt",
      short: "Chọn nhanh tốc độ 0 – Cấp 1 (Δ, 4 cực) – Cấp 2 (YY, 2 cực)",
      desc: "Công tắc chuyển cực chuyên dụng cho động cơ Dahlander SE2672-3K trong Lab 5, tự động chụm ngắn mạch 1U–1V–1W và đổi pha nguồn vào 2U–2V–2W khi lên cấp tốc độ cao YY.",
      specs: ["Vị trí: 0 – Δ (chậm) – YY (nhanh)", "Tỷ số tốc độ: 1 : 2", "Dùng với: SE2672-3K", "Ứng dụng: Lab 5 (Mục 1)"],
      safety: "Luôn đi qua vị trí 0 khi đổi cấp tốc độ để bảo vệ cơ khí và tiếp điểm công tắc.",
    },
    "SO3212-2K": {
      code: "SO3212-2K",
      name: "Bộ chuyển mạch 2 cuộn dây riêng",
      enName: "Two-Winding Speed Selector Switch",
      category: "Khí cụ đóng cắt",
      short: "Chuyển nguồn giữa cuộn 4 cực và cuộn 2 cực cho SE2672-3L",
      desc: "Đảm bảo khóa chéo cơ khí để không thể đóng nguồn đồng thời vào hai bộ dây quấn stator độc lập của động cơ hai cuộn dây riêng biệt SE2672-3L.",
      specs: ["Khóa chéo cơ khí 2 vị trí", "Vị trí: 0 – Cuộn 1 – Cuộn 2", "Dùng với: SE2672-3L", "Ứng dụng: Lab 5 (Mục 2)"],
      safety: "Kiểm tra đồng hồ không còn dòng trước khi tháo dây hoặc đảo vị trí khóa chuyển mạch.",
    },
    "CO3213-7X": {
      code: "CO3213-7X",
      name: "Bo mạch khí cụ bảo vệ động cơ 300 W",
      enName: "Motor Protection Apparatus Board",
      category: "Bảo vệ động cơ",
      short: "Tích hợp CB, Rơ-le nhiệt (95–96), Contactor K1 & mạch PTC",
      desc: "Bo mạch thực hành khí cụ điện trong Lab 7 cho phép thử nghiệm đường cong tác động I(t) của aptomat bảo vệ động cơ (CB), rơ-le nhiệt lưỡng kim (OL) và mạch cắt bảo vệ quá nhiệt dùng cảm biến Thermistor PTC.",
      specs: ["CB chỉnh dòng Ir: 0.6–1.6 A", "Rơ-le nhiệt: tiếp điểm NC 95–96", "Contactor K1: cuộn dây A1–A2", "Rơ-le bảo vệ nhiệt PTC: ngõ T1–T2"],
      safety: "Đấu đúng cực tiếp điểm thường đóng 95–96 nối tiếp cuộn hút A1 của Contactor K1 để mạch có thể tự ngắt khi quá tải.",
    },
    "LN-TRAFO": {
      code: "LN-TRAFO",
      name: "Máy biến áp thí nghiệm 1φ / 3φ (100 VA)",
      enName: "Educational Single/Three-Phase Transformer",
      category: "Máy điện",
      short: "Cuộn sơ cấp 1311 vòng (3×230/400 V) · thứ cấp 2×682 vòng",
      desc: "Module MBA thí nghiệm đa đầu ra dùng trong Lab 1 để lắp thành MBA 1 pha (đo không tải OC, ngắn mạch SC, tải R–L–C, tổn hao sắt từ) hoặc MBA 3 pha (tổ đấu dây Yy0, YNy0, Yz11, Dy5).",
      specs: ["Công suất: 100 VA", "Sơ cấp N₁: 1311 vòng (3×230/400 V)", "Thứ cấp N₂: 2×682 vòng (6×115 V)", "Lõi: lFe = 160 mm, A = 5.5 cm²"],
      safety: "Thí nghiệm ngắn mạch (SC): CHỈ tăng chậm điện áp sơ cấp U₁ ≤ 25 V để đạt dòng định mức I₁ = 0.145 A.",
    },
    "LN-1PH": {
      code: "LN-1PH",
      name: "Tổ máy động cơ xoay chiều 1 pha",
      enName: "Single-Phase AC & Universal Motor Unit",
      category: "Máy điện",
      short: "Động cơ vạn năng (DC/AC) & động cơ 1φ tụ điện (U1–U2, Z1–Z2)",
      desc: "Bao gồm động cơ vạn năng cổ góp (chạy được cả DC và AC ở Lab 3 Mục 1) và động cơ không đồng bộ 1 pha có cuộn chính U1–U2, cuộn phụ Z1–Z2 nối tụ điện qua cầu nối F3–CA (Mục 2).",
      specs: ["Điện áp: 220–230 V, 50 Hz", "Động cơ vạn năng: 2000–3500 rpm", "Cuộn tụ chạy: cầu nối F3–CA", "Đảo chiều: đảo cực cuộn phụ Z1–Z2"],
      safety: "Ngắt cầu nối F3–CA khi thử hiện tượng mất mô-men khởi động của động cơ 1 pha; không giữ kẹt rotor lâu quá vài giây.",
    },
    "LN-SYNC": {
      code: "LN-SYNC",
      name: "Máy điện đồng bộ 3 pha 0.3 kW",
      enName: "3-Phase Synchronous Machine 0.3 kW",
      category: "Máy điện",
      short: "Động cơ ĐB (V-Curve), máy phát ĐB & hòa lưới (G1–G2–G3)",
      desc: "Máy điện đồng bộ 3 pha cực ẩn/cực lồi nhỏ dùng trong Lab 6 để khảo sát đường cong chữ V (Ikt vs Ia/cosφ), đặc tính máy phát không tải/có tải và thực hành hòa đồng bộ song song với lưới 400 V / 50 Hz.",
      specs: ["Áp lưới định mức: 3×400 V, 50 Hz", "Tốc độ đồng bộ: 1500 rpm (4 cực)", "Đầu dây phần ứng: G1, G2, G3", "Dòng kích từ Ikt: 0.1–0.95 A"],
      safety: "BẮT BUỘC đạt đủ 4 điều kiện hòa đồng bộ (Ug ≈ Ulưới, fg ≈ flưới, đúng thứ tự pha, Δθ ≈ 0°) trước khi đóng cầu dao hòa lưới.",
    },
    "LN-SYNCBOX": {
      code: "LN-SYNCBOX",
      name: "Bộ hòa đồng bộ 3 đèn & Đồng bộ kế",
      enName: "Synchronizing Panel (3 Lamps + Synchroscope)",
      category: "Đo lường & Hòa lưới",
      short: "3 đèn 400 V, vôn kế kép 0–500 V, tần số kế kép 47–53 Hz",
      desc: "Thiết bị chỉ thị trực quan quá trình hòa đồng bộ máy phát vào lưới. Nếu máy phát chạy nhanh/chậm hơn lưới, kim đồng bộ kế quay thuận/ngược; khi trùng áp, trùng tần và trùng pha, 3 đèn tắt (kiểu đèn tối) và kim dừng ở đỉnh 12 giờ.",
      specs: ["3 đèn đồng bộ: H1, H2, H3 (400 V)", "Vôn kế kép: 0–500 V (Lưới / Phát)", "Tần số kế kép: 47–53 Hz", "Hệ số chu kỳ sử dụng: 15 phút"],
      safety: "Đấu đúng kiểu đèn đã chọn (Đèn tối: L1–H1–G1, L2–H2–G2, L3–H3–G3). Đóng cầu dao sai pha gây dòng xung phá hỏng máy.",
    },
    "LN-FAULTBOX": {
      code: "LN-FAULTBOX",
      name: "Hộp mô phỏng 11 công tắc lỗi động cơ",
      enName: "Motor Winding Fault Simulation Box",
      category: "Chẩn đoán sự cố",
      short: "Tạo đứt pha, chạm vòng, chạm vỏ PE để đo Ohm / Megohm",
      desc: "Cụm tạo lỗi an toàn trong Lab 5 (Mục 3) giúp sinh viên rèn kỹ năng đo điện trở từng cuộn dây bằng Ohmmeter và đo cách điện xuống vỏ (PE) bằng Megohmmeter để khoanh vùng đúng lỗi của động cơ 3 pha.",
      specs: ["Đo cuộn: U1–U2, V1–V2, W1–W2", "Đo cách điện giữa pha: U1–V1, V1–W1", "Đo chạm đất: U1/V1/W1 – PE", "Hỗ trợ chế độ Thử thách lỗi ẩn"],
      safety: "TUYỆT ĐỐI NGẮT NGUỒN điện trước khi dùng Ohmmeter hoặc Megohmmeter đo trực tiếp trên các cọc động cơ.",
    },
  };

  const TERMINAL_MAP = {
    "L (AC)": { code: "SO3212-5U", name: "Cực pha L (AC 1 pha)", short: "Nguồn xoay chiều 0–230 V điều chỉnh", desc: "Ngõ ra pha nóng (Line) từ biến áp điều chỉnh của bộ nguồn SO3212-5U. Luôn đi qua chốt dòng A+ của đồng hồ đo trước khi cấp vào cuộn sơ cấp tải.", specs: ["Điện áp: 0–230 V AC, 50 Hz", "Màu dây chuẩn: Vàng / Cam / Nâu"], safety: "Không nối trực tiếp với N hoặc với chốt V−." },
    "L":      { code: "SO3212-5U", name: "Cực pha L (AC 1 pha)", short: "Nguồn xoay chiều 1 pha 220–230 V", desc: "Chốt cấp pha nóng cho động cơ xoay chiều 1 pha hoặc mạch thí nghiệm. Phải mắc nối tiếp qua đồng hồ Ampe A+ → A− để đo dòng tổng.", specs: ["Điện áp: 220–230 V AC, 50 Hz"], safety: "Cảnh giác nguy cơ giật điện và ngắn mạch L–N." },
    "N":      { code: "SO3212-5U", name: "Cực trung tính N (Neutral)", short: "Đường về của nguồn xoay chiều 1 pha", desc: "Chốt trung tính hoàn thành vòng mạch nguồn AC 1 pha về biến áp nguồn và làm điểm tham chiếu cho ngõ V− của vôn kế.", specs: ["Điện thế tham chiếu: ~0 V so với đất"], safety: "Không cắm nhầm A+ hoặc A− xuống trực tiếp N." },
    "L1":     { code: "SO3212-5U", name: "Pha L1 (Hệ thống 3 pha)", short: "Pha 1 nguồn 3×400 V / 50 Hz", desc: "Một trong 3 pha nguồn chính của lưới thí nghiệm 3 pha thứ tự thuận (L1–L2–L3). Đổi chỗ L1 và L2 sẽ đảo chiều quay từ trường động cơ.", specs: ["Điện áp dây: 400 V AC (230 V pha)", "Màu dây quy ước: Cam / Nâu"], safety: "Không đấu ngắn mạch L1–L2 hoặc L1–L3 (−2đ Rubric)." },
    "L2":     { code: "SO3212-5U", name: "Pha L2 (Hệ thống 3 pha)", short: "Pha 2 nguồn 3×400 V / 50 Hz (trễ 120°)", desc: "Pha thứ hai lệch pha 120° điện sau L1. Dùng cấp nguồn cho đầu V1 động cơ hoặc pha giữa bộ đèn hòa đồng bộ H2a.", specs: ["Điện áp dây: 400 V AC", "Màu dây quy ước: Xanh lá / Đen"], safety: "Không chạm trực tiếp vào L1 hoặc L3." },
    "L3":     { code: "SO3212-5U", name: "Pha L3 (Hệ thống 3 pha)", short: "Pha 3 nguồn 3×400 V / 50 Hz (trễ 240°)", desc: "Pha thứ ba lệch pha 240° điện sau L1. Cấp vào đầu W1 động cơ 3 pha hoặc chốt H3a trên bộ hòa đồng bộ.", specs: ["Điện áp dây: 400 V AC", "Màu dây quy ước: Xanh dương / Xám"], safety: "Kiểm tra thứ tự pha trước khi đóng cầu dao hòa lưới." },
    "+220V":  { code: "SO3212-5U", name: "Cực dương DC (+220 V)", short: "Nguồn DC cấp phần ứng động cơ", desc: "Ngõ ra dương một chiều dùng cấp áp phần ứng Ua cho động cơ DC SE2672-3D thông qua Ampe kế (A+ → A−).", specs: ["Dải DC: 0–250 V (định mức 220 V)", "Màu dây chuẩn: Đỏ"], safety: "Không nối tắt (+220V) với (0V) (−2đ Rubric)." },
    "0V (−)": { code: "SO3212-5U", name: "Cực âm DC (0 V / −)", short: "Đường hồi về của nguồn một chiều", desc: "Điểm tham chiếu 0 V của nguồn DC, nối về đầu ra cuộn phần ứng A2 và cuộn kích từ E2.", specs: ["Màu dây chuẩn: Xanh dương"], safety: "Không mắc nối tiếp Ampe kế từ (+220V) xuống trực tiếp (0V)." },
    "A+":     { code: "SO5127-1Z", name: "Ngõ vào dòng điện A+ (Ampe kế)", short: "Chốt VÀO nhánh đo dòng — MẮC NỐI TIẾP", desc: "Dòng điện đi vào từ nguồn qua chốt A+, qua điện trở shunt cực nhỏ bên trong đồng hồ rồi ra ở A− để tới phụ tải.", specs: ["Ngưỡng tối đa: 20 A", "Tổng trở trong: rất nhỏ (~mΩ)"], safety: "CẤM mắc song song với nguồn L–N — gây cháy cầu chì ngay lập tức (−2đ)!" },
    "A−":     { code: "SO5127-1Z", name: "Ngõ ra dòng điện A− (Ampe kế)", short: "Chốt RA nhánh đo dòng — đi thẳng đến tải", desc: "Hoàn thành mạch đo dòng nối tiếp tới đầu vào cuộn sơ cấp P1, đầu phần ứng A1 hoặc cuộn chính U1.", specs: ["Đấu nối: A− → Đầu vào thiết bị đo"], safety: "Nếu công suất P hiển thị âm, kiểm tra lại chiều đi qua A+ → A−." },
    "V+":     { code: "SO5127-1Z", name: "Ngõ đo áp V+ (Vôn kế)", short: "Chốt dương đo điện áp — MẮC SONG SONG", desc: "Đo điện áp đầu vào/đầu ra bằng cách mắc song song trực tiếp lên hai điểm cần đo. Tổng trở trong rất lớn nên không làm sai lệch mạch.", specs: ["Ngưỡng tối đa: 600 V", "Tổng trở trong: rất lớn (~MΩ)"], safety: "Đảm bảo chọn đúng thang AC hoặc DC trên đồng hồ SO5127-1Z." },
    "V−":     { code: "SO5127-1Z", name: "Ngõ đo áp V− (Vôn kế)", short: "Chốt âm/trung tính đo áp — MẮC SONG SONG", desc: "Cực tham chiếu đi kèm với V+ nối về trung tính N hoặc cực âm nguồn để tính U và góc lệch pha φ.", specs: ["Cặp đo: V+ (pha) / V− (N hoặc −)"], safety: "Không nối nhầm V− thay cho A− trên nhánh mang dòng tải." },
    "P1":     { code: "LN-TRAFO", name: "Đầu cuộn sơ cấp MBA (P1)", short: "Cực đánh dấu bắt đầu cuộn sơ cấp N₁ = 1311 vòng", desc: "Chốt vào phía sơ cấp của máy biến áp thí nghiệm. Nhận dòng từ chốt A− của đồng hồ đa năng để đo I₁, P₁.", specs: ["Cuộn sơ cấp: N₁ = 1311 vòng"], safety: "Thí nghiệm SC chỉ tăng điện áp từ từ để I₁ ≤ 0.145 A." },
    "P2":     { code: "LN-TRAFO", name: "Cuối cuộn sơ cấp MBA (P2)", short: "Điểm về trung tính N của cuộn sơ cấp", desc: "Chốt kết thúc cuộn sơ cấp máy biến áp 1 pha, nối thẳng về cực N của nguồn SO3212-5U.", specs: ["Liên kết chuẩn: P2 → N"], safety: "Kiểm tra cực tính dấu chấm (dot) khi ghép MBA 3 pha." },
    "S1":     { code: "LN-TRAFO", name: "Đầu cuộn thứ cấp MBA (S1)", short: "Ngõ ra cấp tải cho mô-đun R–L–C", desc: "Chốt cấp điện áp thứ cấp Usec (đo không tải khi để hở S1–S2, hoặc nối sang R1 của tải R–L–C).", specs: ["Cuộn thứ cấp: 2 × 682 vòng"], safety: "Không để S1 chạm trực tiếp S2 khi nguồn đang ở 230 V!" },
    "S2":     { code: "LN-TRAFO", name: "Cuối cuộn thứ cấp MBA (S2)", short: "Đường hồi về của phía thứ cấp", desc: "Kết nối sang đầu R2 của tải để khép kín vòng tải phía thứ cấp máy biến áp.", specs: ["Liên kết chuẩn: S2 → R2"], safety: "Để hở hoàn toàn khi thực hiện thí nghiệm không tải (Mục 1.1–1.2)." },
    "R1":     { code: "SO3212-5K", name: "Đầu tải R–L–C (R1)", short: "Cực vào tải bóng đèn / cuộn cảm / tụ điện", desc: "Nhận nguồn từ cuộn thứ cấp S1 máy biến áp để khảo sát đặc tính sụt áp VR% theo tính chất tải.", specs: ["R: 230 V / 25 W", "L: 6.7 H · C: 1 μF"], safety: "Tải tụ C gây điện áp thứ cấp Usec tăng cao hơn không tải (VR% âm)." },
    "R2":     { code: "SO3212-5K", name: "Đầu tải R–L–C (R2)", short: "Cực ra tải nối về S2 thứ cấp", desc: "Hoàn thành mạch phụ tải phía thứ cấp máy biến áp thí nghiệm.", specs: ["Liên kết chuẩn: S2 → R2"], safety: "Xả tụ trước khi tháo dây khỏi chốt R1/R2." },
    "Rkt1":   { code: "CO3212-6W", name: "Đầu biến trở kích từ (Rkt1)", short: "Nhận áp dương DC để điều chỉnh dòng If", desc: "Chốt cấp nguồn cho biến trở điều chỉnh dòng kích từ (field rheostat) nối tiếp với cuộn kích từ E1–E2.", specs: ["Dải biến trở: 0–2.2 kΩ / 20 W"], safety: "Không ngắt mạch kích từ đột ngột khi động cơ DC đang chạy." },
    "Rkt2":   { code: "CO3212-6W", name: "Đầu ra biến trở kích từ (Rkt2)", short: "Đưa dòng kích từ đã chỉnh vào cực E1", desc: "Cho phép thay đổi dòng If từ 0 đến 0.45 A để khảo sát điều khiển tốc độ bằng giảm từ thông (vùng trên cơ bản).", specs: ["Liên kết chuẩn: Rkt2 → E1"], safety: "Giảm If quá thấp làm động cơ DC tăng tốc vượt giới hạn!" },
    "A1":     { code: "SE2672-3D", name: "Đầu phần ứng động cơ DC (A1)", short: "Cực dương cuộn dây phần ứng qua chổi than", desc: "Nhận dòng phần ứng Ia từ chốt A− của đồng hồ SO5127-1Z. Đảo chiều dòng qua A1–A2 (hoặc E1–E2) sẽ đảo chiều quay động cơ.", specs: ["Áp định mức: 220 V DC"], safety: "Chỉ cấp áp vào A1 khi cuộn kích từ E1–E2 đã có dòng If." },
    "A2":     { code: "SE2672-3D", name: "Cuối phần ứng động cơ DC (A2)", short: "Đường hồi về 0 V (−) của mạch phần ứng", desc: "Kết thúc mạch phần ứng máy điện một chiều nối về cực âm nguồn DC.", specs: ["Liên kết chuẩn: A2 → 0V (−)"], safety: "Đảm bảo không lỏng chổi than hoặc giắc nối A2." },
    "E1":     { code: "SE2672-3D", name: "Đầu cuộn kích từ (E1)", short: "Đầu vào dòng kích từ If tạo từ trường stator", desc: "Nhận dòng từ biến trở kích từ Rkt2 để tạo từ thông Φ cho máy điện DC.", specs: ["Dòng định mức: ~0.28–0.30 A"], safety: "Mất kích từ làm E0 → 0 và động cơ lồng tốc cực nguy hiểm." },
    "E2":     { code: "SE2672-3D", name: "Cuối cuộn kích từ (E2)", short: "Đường về 0 V (−) của mạch kích từ", desc: "Đưa dòng kích từ về cực âm nguồn để hoàn thành vòng từ hóa.", specs: ["Liên kết chuẩn: E2 → 0V (−)"], safety: "Chú ý cực tính nếu thực hiện thí nghiệm đảo cực Hình 2.6." },
    "F3":     { code: "LN-1PH", name: "Chốt cầu nối tụ khởi động/chạy (F3)", short: "Điểm nối tiếp tụ điện C vào cuộn phụ Z1", desc: "Đưa pha L từ nguồn sang tụ điện (cầu nối F3–CA) để tạo độ lệch pha dòng điện cho cuộn phụ khởi động động cơ 1 pha.", specs: ["Mục đích: tạo từ trường quay 2 pha"], safety: "Ngắt cầu nối F3–CA khi muốn thí nghiệm mất mô-men khởi động." },
    "CA":     { code: "LN-1PH", name: "Chốt đầu ra tụ điện (CA)", short: "Nối tiếp với cuộn phụ Z1 (cầu nối F3–CA)", desc: "Khi nối F3–CA và CA–Z1, tụ điện giúp tạo mô-men khởi động dương để động cơ 1 pha tự quay đúng chiều.", specs: ["Tụ mẫu Lab 3: 0–25 μF"], safety: "Cẩn thận điện áp trên tụ có thể cao hơn 220 V do cộng hưởng!" },
    "U1":     { code: "SO3212-2D", name: "Đầu cuộn dây pha U (U1)", short: "Đầu vào pha L1 của cuộn chính / cuộn stator U", desc: "Chốt bắt đầu của cuộn dây pha U. Trong động cơ 1 pha là đầu cuộn chính; trong ĐCKĐB 3 pha nhận trực tiếp pha L1.", specs: ["Cặp cuộn pha U: U1–U2"], safety: "Không nhầm lẫn đầu (1) và cuối (2) của cuộn dây stator." },
    "U2":     { code: "SO3212-2D", name: "Cuối cuộn dây pha U (U2)", short: "Chụm sao với V2–W2 (3φ) hoặc nối N (1φ)", desc: "Đầu kết thúc của cuộn dây pha U. Trong đấu Sao (Y) 3 pha, chụm U2–V2–W2 thành điểm trung tính sao.", specs: ["Đấu Y: nối tắt U2–V2–W2"], safety: "Trong đấu Y, KHÔNG nối trung tính sao trực tiếp lên pha L1." },
    "V1":     { code: "SO3212-2D", name: "Đầu cuộn dây pha V (V1)", short: "Đầu vào pha L2 của động cơ 3 pha", desc: "Nhận nguồn từ pha L2. Đổi cặp L2–L3 vào V1–W1 sẽ đảo chiều quay từ trường quay.", specs: ["Cặp cuộn pha V: V1–V2"], safety: "Không chụm V1 với U1 hoặc W1 (ngắn mạch pha)." },
    "V2":     { code: "SO3212-2D", name: "Cuối cuộn dây pha V (V2)", short: "Điểm giữa cầu nối sao U2–V2–W2", desc: "Đầu kết thúc cuộn dây pha V. Chụm với U2 và W2 khi đấu Sao (Y) hoặc nối với W1 khi đấu Tam giác (Δ).", specs: ["Đấu Y: U2–V2–W2"], safety: "Tháo cầu sao trước khi đo kiểm cách điện hoặc đổi sang Δ." },
    "W1":     { code: "SO3212-2D", name: "Đầu cuộn dây pha W (W1)", short: "Đầu vào pha L3 của động cơ 3 pha", desc: "Chốt bắt đầu cuộn dây pha W, nhận nguồn pha L3 từ bộ nguồn SO3212-5U.", specs: ["Cặp cuộn pha W: W1–W2"], safety: "Cắm chắc giắc an toàn 4 mm." },
    "W2":     { code: "SO3212-2D", name: "Cuối cuộn dây pha W (W2)", short: "Chụm sao với U2–V2 để tạo điểm Y", desc: "Đầu kết thúc cuộn dây pha W trên bảng cực tiêu chuẩn động cơ 3 pha.", specs: ["Đấu Y: U2–V2–W2"], safety: "Không chạm W2 vào dây pha L3." },
    "Z1":     { code: "LN-1PH", name: "Đầu cuộn phụ động cơ 1 pha (Z1)", short: "Nhận dòng lệch pha qua tụ C (từ CA)", desc: "Cuộn phụ tạo góc lệch pha không gian 90° điện so với cuộn chính U1–U2 để sinh ra mô-men khởi động.", specs: ["Cặp cuộn phụ: Z1–Z2"], safety: "Đảo cực Z1–Z2 sẽ đảo chiều quay của động cơ 1 pha." },
    "Z2":     { code: "LN-1PH", name: "Cuối cuộn phụ động cơ 1 pha (Z2)", short: "Đường về trung tính N của cuộn phụ", desc: "Hoàn thành vòng mạch cuộn phụ nối về trung tính nguồn AC 1 pha.", specs: ["Liên kết chuẩn: Z2 → N"], safety: "Tắt nguồn trước khi đảo cực cuộn phụ." },
    "1U":     { code: "SE2672-3K", name: "Đầu cấp tốc độ thấp 1U (Dahlander)", short: "Chụm 1U–1V–1W khi chạy tốc độ cao YY (2 cực)", desc: "Nhóm 3 đầu dây tốc độ thấp của động cơ Dahlander. Khi chạy cấp nhanh (YY), 3 chốt này được chụm sao với nhau và cấp nguồn vào 2U–2V–2W.", specs: ["YY: chụm 1U–1V–1W"], safety: "Không cấp nguồn cùng lúc vào cả 1U–1V–1W và 2U–2V–2W." },
    "1V":     { code: "SE2672-3K", name: "Đầu cấp tốc độ thấp 1V (Dahlander)", short: "Chụm 1U–1V–1W khi chạy cấp nhanh YY", desc: "Một trong 3 chốt nhóm tốc độ thấp của cuộn dây Dahlander SE2672-3K.", specs: ["YY: chụm 1U–1V–1W"], safety: "Luôn đưa công tắc về 0 trước khi đổi cấp đấu." },
    "1W":     { code: "SE2672-3K", name: "Đầu cấp tốc độ thấp 1W (Dahlander)", short: "Chụm 1U–1V–1W khi chạy cấp nhanh YY", desc: "Hoàn thành điểm sao nội bộ của chế độ đấu hai sao song song (YY) tốc độ cao.", specs: ["YY: chụm 1U–1V–1W"], safety: "Kiểm tra dây chụm thật chắc trước khi đóng điện." },
    "2U":     { code: "SE2672-3K", name: "Đầu cấp nguồn tốc độ cao 2U (Dahlander)", short: "Nhận pha L1 khi chạy cấp cao YY (~2800 rpm)", desc: "Cấp nguồn 3 pha vào 2U–2V–2W trong khi chụm 1U–1V–1W để giảm một nửa số cực từ 4 cực xuống 2 cực.", specs: ["YY: 2U ← L1"], safety: "Kiểm tra kỹ giới hạn tốc độ tải trước khi chạy YY." },
    "2V":     { code: "SE2672-3K", name: "Đầu cấp nguồn tốc độ cao 2V (Dahlander)", short: "Nhận pha L2 khi chạy cấp cao YY (~2800 rpm)", desc: "Chốt cấp pha L2 cho cấp tốc độ cao động cơ Dahlander.", specs: ["YY: 2V ← L2"], safety: "Tránh đảo thứ tự pha bất ngờ khi đang mang tải." },
    "2W":     { code: "SE2672-3K", name: "Đầu cấp nguồn tốc độ cao 2W (Dahlander)", short: "Nhận pha L3 khi chạy cấp cao YY (~2800 rpm)", desc: "Chốt cấp pha L3 cho cấp tốc độ cao động cơ Dahlander.", specs: ["YY: 2W ← L3"], safety: "Đảm bảo đã tháo liên kết cũ của chế độ Δ." },
    "H1a":    { code: "LN-SYNCBOX", name: "Cực vào đèn đồng bộ H1 (phía lưới)", short: "Nối pha L1 lưới vào đèn chỉ thị H1", desc: "Mỗi đèn trên bộ hòa đồng bộ đo hiệu điện thế giữa pha lưới và pha tương ứng của máy phát.", specs: ["Điện áp đèn: 400 V AC"], safety: "Kiểm tra sơ đồ đèn tối/đèn sáng trước khi đóng máy phát." },
    "H2a":    { code: "LN-SYNCBOX", name: "Cực vào đèn đồng bộ H2 (phía lưới)", short: "Nối pha L2 lưới vào đèn chỉ thị H2", desc: "Đèn H2 tắt khi biên độ và góc pha giữa L2 và G2 trùng nhau.", specs: ["Điện áp đèn: 400 V AC"], safety: "Luôn so khớp cả tần số kế và vôn kế kép." },
    "H3a":    { code: "LN-SYNCBOX", name: "Cực vào đèn đồng bộ H3 (phía lưới)", short: "Nối pha L3 lưới vào đèn chỉ thị H3", desc: "Trong kiểu đèn tối, cả 3 đèn H1–H2–H3 đồng thời tối sẫm khi đạt điều kiện hòa đồng bộ.", specs: ["Điện áp đèn: 400 V AC"], safety: "Không đóng cầu dao khi đèn còn nhấp nháy nhanh." },
    "H1b":    { code: "LN-SYNCBOX", name: "Cực ra đèn đồng bộ H1 (phía máy phát)", short: "Nối sang đầu G1 của máy phát đồng bộ", desc: "Phản ánh điện áp tức thời của pha G1 máy phát để so lệch pha với L1.", specs: ["Kiểu đèn tối: H1b → G1"], safety: "Nếu 3 đèn sáng lần lượt không đồng thời → sai thứ tự pha!" },
    "H2b":    { code: "LN-SYNCBOX", name: "Cực ra đèn đồng bộ H2 (phía máy phát)", short: "Nối sang đầu G2 của máy phát đồng bộ", desc: "Phản ánh điện áp pha G2 máy phát so với L2 lưới.", specs: ["Kiểu đèn tối: H2b → G2"], safety: "Dừng máy đổi 2 pha nếu đèn quay vòng thay vì tắt cùng lúc." },
    "H3b":    { code: "LN-SYNCBOX", name: "Cực ra đèn đồng bộ H3 (phía máy phát)", short: "Nối sang đầu G3 của máy phát đồng bộ", desc: "Phản ánh điện áp pha G3 máy phát so với L3 lưới.", specs: ["Kiểu đèn tối: H3b → G3"], safety: "Đóng cầu dao đúng thời điểm kim đồng bộ kế ở vị trí 12 giờ." },
    "G1":     { code: "LN-SYNC", name: "Đầu ra máy phát đồng bộ (G1)", short: "Pha 1 của máy phát đồng bộ 3 pha", desc: "Nối về H1b trên bộ đèn hòa đồng bộ để chuẩn bị hòa song song vào lưới L1.", specs: ["Định mức: 400 V / 50 Hz"], safety: "Chỉ kích từ sau khi động cơ sơ cấp quay ổn định." },
    "G2":     { code: "LN-SYNC", name: "Đầu ra máy phát đồng bộ (G2)", short: "Pha 2 của máy phát đồng bộ 3 pha", desc: "Nối về H2b trên bộ đèn hòa đồng bộ.", specs: ["Định mức: 400 V / 50 Hz"], safety: "Không nối trực tiếp G2 với L2 khi chưa qua kiểm tra pha." },
    "G3":     { code: "LN-SYNC", name: "Đầu ra máy phát đồng bộ (G3)", short: "Pha 3 của máy phát đồng bộ 3 pha", desc: "Nối về H3b trên bộ đèn hòa đồng bộ.", specs: ["Định mức: 400 V / 50 Hz"], safety: "Đảm bảo đồng hồ Ug ≈ 400 V và fg ≈ 50.0 Hz trước khi hòa." },
    "CB-out": { code: "CO3213-7X", name: "Ngõ ra aptomat bảo vệ động cơ (CB)", short: "Cấp nguồn động lực đã qua CB vào K1-in", desc: "Aptomat bảo vệ ngắn mạch và quá tải cắt trực tiếp mạch động lực khi dòng I > bội số đặt Ir.", specs: ["Chỉnh định Ir: 0.6–1.6 A"], safety: "Không nối tắt bỏ qua tiếp điểm CB." },
    "24V/L":  { code: "CO3213-7X", name: "Nguồn điều khiển (24 V / L)", short: "Cấp điện cho chuỗi tiếp điểm 95–96 → cuộn A1", desc: "Nguồn riêng cho mạch điều khiển giúp rơ-le nhiệt hoặc mạch PTC cắt gián tiếp cuộn hút Contactor K1.", specs: ["Mạch an toàn: 24V/L → 95 → 96 → A1"], safety: "Không nối thẳng 24V/L vào A1 nếu muốn rơ-le nhiệt bảo vệ!" },
    "K1-in":  { code: "CO3213-7X", name: "Đầu vào mạch động lực Contactor K1", short: "Nhận nguồn từ ngõ ra CB-out", desc: "Tiếp điểm động lực của Contactor K1 đóng/mở từ xa theo trạng thái cuộn hút A1–A2.", specs: ["Đóng bởi cuộn A1–A2"], safety: "Kiểm tra cơ cấu cắt nhiệt 95–96 hoạt động bình thường." },
    "OL-out": { code: "CO3213-7X", name: "Ngõ ra rơ-le nhiệt (Overload)", short: "Đưa nguồn đã bảo vệ quá tải tới M-in", desc: "Dòng động cơ đi qua phần tử lưỡng kim của rơ-le nhiệt trước khi vào cuộn dây động cơ SE2672-3Y.", specs: ["Bảo vệ: quá tải dài hạn I²t"], safety: "Không cấp nguồn trực tiếp vào M-in bỏ qua OL-out." },
    "95":     { code: "CO3213-7X", name: "Tiếp điểm thường đóng 95 (Rơ-le nhiệt)", short: "Đầu vào chuỗi ngắt an toàn (từ 24V/L)", desc: "Khi dòng bình thường, cặp 95–96 đóng kín cho phép cuộn hút K1 có điện. Khi quá tải, 95–96 mở ra để cắt động cơ.", specs: ["Loại tiếp điểm: NC (95–96)"], safety: "Phải đấu nối tiếp với cuộn hút A1 của Contactor K1." },
    "96":     { code: "CO3213-7X", name: "Tiếp điểm thường đóng 96 (Rơ-le nhiệt)", short: "Đưa tín hiệu điều khiển tới cuộn A1 của K1", desc: "Đầu ra của tiếp điểm thường đóng NC nối trực tiếp sang chốt A1 của Contactor.", specs: ["Liên kết chuẩn: 96 → A1"], safety: "Không dùng tiếp điểm 97–98 (NO) thay cho 95–96 khi ngắt K1." },
    "A1":     { code: "CO3213-7X", name: "Cuộn hút Contactor K1 (chốt A1)", short: "Cấp điện qua 95–96 để đóng động cơ", desc: "Khi có điện qua tiếp điểm bảo vệ 95–96 (hoặc rơ-le PTC), cuộn hút A1–A2 đóng các tiếp điểm chính của K1.", specs: ["Ngắt bởi: rơ-le nhiệt / rơ-le PTC"], safety: "Không đấu tắt thẳng nguồn vào A1 bỏ qua bảo vệ!" },
    "M-in":   { code: "SE2672-3Y", name: "Đầu vào động cơ có PTC (M-in)", short: "Nhận nguồn từ ngõ ra rơ-le nhiệt OL-out", desc: "Chốt cấp nguồn động lực vào stator động cơ 3 pha tích hợp cảm biến nhiệt PTC.", specs: ["Tải chuẩn Lab 7: Flywheel"], safety: "Chỉnh dòng định mức Ir đúng theo nhãn động cơ." },
    "T1":     { code: "SE2672-3Y", name: "Đầu cảm biến nhiệt PTC (T1)", short: "Tín hiệu nhiệt từ sâu trong lõi dây quấn", desc: "Điện trở PTC nhỏ (~100 Ω) ở nhiệt độ thường và tăng vọt (>1 kΩ) khi nhiệt độ cuộn dây vượt ngưỡng tác động.", specs: ["Mắc với: T2 → rơ-le nhiệt PTC"], safety: "Tuyệt đối KHÔNG cấp điện áp nguồn vào T1–T2." },
    "T2":     { code: "SE2672-3Y", name: "Đầu cảm biến nhiệt PTC (T2)", short: "Hoàn thành mạch đo nhiệt độ cuộn dây", desc: "Kết hợp với T1 tạo thành vòng cảm biến nhiệt bảo vệ động cơ khi làm việc quá tải hoặc kẹt trục.", specs: ["Cảm biến: PTC thermistor"], safety: "Chờ cuộn dây nguội xuống dưới ngưỡng hồi phục trước khi Reset." },
  };

  const CONTROLS = {
    "vlabPowerBtn": { code: "SO3212-5U", name: "Công tắc nguồn chính", short: "Đóng / ngắt nguồn tổng cho toàn bàn Lab", desc: "Tương đương nút ON/OFF tổng trên tủ nguồn SO3212-5U. Khi xảy ra ngắn mạch hoặc trip bảo vệ, nút này tự chuyển về trạng thái NGẮT.", specs: ["Trạng thái: ĐÓNG / NGẮT / TRIP"], safety: "Trước khi đóng lại nguồn sau sự cố, hãy kiểm tra nguyên nhân trip." },
    "vlabEstopBtn": { code: "E-STOP", name: "Nút dừng khẩn cấp E-STOP", short: "Ngắt toàn bộ điện áp & mô phỏng ngay lập tức", desc: "Nút nấm đỏ an toàn chuẩn công nghiệp giúp cắt nguồn động lực và dừng bộ hẹn giờ Lab 7 ngay khi thấy hiện tượng bất thường.", specs: ["Ưu tiên cắt cao nhất"], safety: "Nhấn ngay nếu có cảnh báo ngắn mạch, lồng tốc hoặc quá nhiệt." },
    "vlabResetBtn": { code: "RESET", name: "Khôi phục bàn thí nghiệm", short: "Đưa thông số, lỗi Trip và Rubric về mặc định", desc: "Reset toàn bộ trạng thái Trip, đưa điểm Rubric an toàn về 10/10đ và đặt lại bộ mô phỏng Lab 7 về t = 0 s.", specs: ["Khôi phục điểm Rubric an toàn: 10/10đ"], safety: "Lưu/Xuất CSV bảng số liệu trước khi xóa dữ liệu." },
    "vlabSweepBtn": { code: "ActiveServo", name: "Đo tự động theo bảng báo cáo EIU", short: "Quét hàng loạt đúng các dòng trong file PDF gốc", desc: "Tự động ghi toàn bộ các điểm đo chuẩn theo đúng bảng báo cáo (Bảng 1.2, 1.3, 2.2–2.5, 4.7, 5.2, 6.4–6.7...) để bạn đối chiếu và xuất phiếu PDF.", specs: ["Khớp cấu trúc 7 báo cáo EIU"], safety: "Hãy thử tự chỉnh tay và bấm 'Ghi điểm đo' để hiểu quy luật vật lý." },
    "vlabLogBtn":   { code: "ActiveServo", name: "Ghi 1 điểm đo hiện tại", short: "Lưu giá trị tức thời của đồng hồ SO5127-1Z vào bảng", desc: "Ghi nhận dòng dữ liệu hiện tại vào bảng ActiveServo Logger ở phía dưới để theo dõi hoặc in kèm phiếu báo cáo A4.", specs: ["Lưu tạm theo từng bài Lab"], safety: "Nên ghi từ giá trị nhỏ đến lớn theo đúng trình tự bảng." },
    "l1_mode": { code: "LN-TRAFO", name: "Chọn mục TN Máy biến áp", short: "OC / tải R, L, C / Sắt từ / Ngắn mạch / 3 pha", desc: "Chuyển đổi giữa 7 phần của bài 1. TRANSFORMER.pdf, tự động đổi sơ đồ CAD, dải công thức và bảng báo cáo tương ứng.", specs: ["1φ: 20đ · 3φ: 30đ"], safety: "Chuyển sang SC hãy giảm U1 ≤ 25 V." },
    "l1_u1":   { code: "SO3212-5U", name: "Điện áp sơ cấp U₁", short: "Chỉnh áp từ 0–230 V (hoặc 0–40 V ở SC)", desc: "Thay đổi điện áp xoay chiều cấp vào cuộn sơ cấp N₁ = 1311 vòng để khảo sát đường cong từ hóa và bão hòa lõi thép.", specs: ["Mốc OC: 0, 30, 60…230 V"], safety: "Ở chế độ ngắn mạch SC không tăng vượt quá I₁ = 0.145 A." },
    "l1_load": { code: "SO3212-5K", name: "Mức mang tải thứ cấp", short: "Thay đổi tỷ lệ dòng tải từ 0% đến 120%", desc: "Mô phỏng việc tăng số nhánh tải R/L/C phía thứ cấp MBA để quan sát sụt áp VR% và hiệu suất η.", specs: ["Tải định mức: 100%"], safety: "Chú ý tải dung (C) làm VR% âm." },
    "l1_vec":  { code: "LN-TRAFO", name: "Tổ đấu dây MBA 3 pha", short: "Yy0 / YNy0 / Yz11 / Dy5", desc: "Chọn tổ nối dây để so sánh khả năng cân bằng điện áp pha khi mang tải không đối xứng (1 pha hoặc 2 pha lệch).", specs: ["Ổn định trung tính tốt: YNy0, Yz11, Dy5"], safety: "Yy0 không trung tính sẽ lệch áp mạnh khi tải mất cân bằng." },
    "l1_bal":  { code: "LN-TRAFO", name: "Tình trạng đối xứng tải 3φ", short: "Đối xứng / Lệch 1 pha / Lệch 2 pha", desc: "Thay đổi mức lệch pha phụ tải để kiểm chứng tác dụng của dây trung tính và cuộn nối zig-zag.", specs: ["3 chế độ chuẩn Lab 1"], safety: "Quan sát U2U, U2V, U2W trên đồng hồ." },
    "l2_mode": { code: "SE2672-3D", name: "Chế độ máy điện DC", short: "Động cơ / Điều khiển tốc độ / Máy phát DC", desc: "Chọn thí nghiệm theo 2. DC MACHINES.pdf: đặc tính cơ, điều khiển tốc độ bằng Ua/If/Rphụ, hoặc vận hành máy phát DC.", specs: ["Bảng 2.2 → Bảng 2.7"], safety: "Không đặt If = 0 khi cấp Ua > 0." },
    "l2_if":   { code: "SO3212-6M", name: "Dòng kích từ If", short: "Chỉnh dòng từ hóa stato 0–0.45 A", desc: "Tăng giảm từ thông chính Φ: tăng If làm tăng sức điện động E0 và giảm tốc độ động cơ DC (nhưng tăng mô-men).", specs: ["Định mức: ~0.28 A"], safety: "Giảm If về 0 gây lồng tốc động cơ DC!" },
    "l2_ua":   { code: "SO3212-5U", name: "Điện áp phần ứng Ua", short: "Điều chỉnh tốc độ dưới định mức 0–220 V", desc: "Phương pháp điều khiển tốc độ êm và hiệu suất cao nhất cho động cơ DC (giữ mô-men tối đa không đổi).", specs: ["Định mức: 220 V DC"], safety: "Luôn đảm bảo có dòng kích từ trước khi tăng Ua." },
    "l2_m":    { code: "SO3636-6V", name: "Mô-men cản M (Torque Control)", short: "Giả lập tải cơ trên trục động cơ 0–1.8 N·m", desc: "Tăng mô-men hãm từ ActiveServo để vẽ đặc tính cơ n(M), hiệu suất η và dòng phần ứng Ia.", specs: ["Tải định mức: ~1.5 N·m"], safety: "Mô-men quá lớn làm Ia vượt định mức và nóng máy." },
    "l2_radd": { code: "CO3212-6W", name: "Điện trở phụ phần ứng R_phụ", short: "Giảm tốc độ bằng sụt áp Ia·R_phụ", desc: "Làm đặc tính cơ dốc (mềm) hơn, tốc độ giảm mạnh khi tăng tải nhưng gây tổn hao nhiệt trên điện trở phụ.", specs: ["Dải: 0–40 Ω"], safety: "Chỉ dùng hạn chế dòng khởi động hoặc thử nghiệm phòng Lab." },
    "l2_n":    { code: "SO3636-6V", name: "Tốc độ kéo máy phát n", short: "ActiveServo Speed Control 1200–2000 rpm", desc: "Giữ tốc độ trục máy phát DC cố định để đo điện áp phát UG và dòng tải IG theo Bảng 2.5–2.7.", specs: ["Tốc độ chuẩn: 1200–2000 rpm"], safety: "Theo dõi U_G tăng tuyến tính theo n." },
    "l2_rl":   { code: "CO3212-6W", name: "Điện trở tải máy phát", short: "Biến trở tải 100–1000 Ω", desc: "Giảm điện trở tải làm dòng IG tăng lên, điện áp cực UG sụt xuống do nội trở phần ứng Ia·Ra.", specs: ["Dải: 100–1000 Ω"], safety: "Không nối tắt trực tiếp cực máy phát." },
    "l2_pol":  { code: "SE2672-3D", name: "Đảo cực tính kích từ", short: "Đảo dấu điện áp phát E0 (Hình 2.6)", desc: "Thay đổi chiều dòng điện kích từ If để chứng minh sức điện động cảm ứng đổi dấu phân cực.", specs: ["Giữ nguyên chiều quay trục"], safety: "Ngắt nguồn kích từ trước khi đảo dây thực tế." },
    "l3_mode": { code: "LN-1PH", name: "Loại máy điện 1 pha", short: "Tụ khởi động/chạy / Phụ điện trở / Vạn năng DC & AC", desc: "Chuyển giữa các mục trong 3. SIGLE PHASE AC MACHINES.pdf.", specs: ["Bảng 4.2, 4.3, 4.7"], safety: "Chú ý tụ điện luôn cần cầu nối F3–CA." },
    "l3_u":    { code: "SO3212-5U", name: "Điện áp nguồn U (1 pha)", short: "Điều chỉnh từ 120–230 V", desc: "Khảo sát ảnh hưởng của điện áp lưới đến mô-men (tỉ lệ bình phương U²) và dòng điện động cơ 1 pha.", specs: ["Định mức: 220–230 V"], safety: "Giảm áp sâu khiến động cơ khó khởi động và nóng." },
    "l3_nset": { code: "SO3636-7A", name: "Đặt tốc độ (Speed Control)", short: "Giữ tốc độ trục cố định bằng ActiveServo", desc: "Chế độ Speed Control giúp quét chính xác vùng tốc độ gần đồng bộ (2870–2980 rpm) hoặc động cơ vạn năng (2000–3500 rpm).", specs: ["ActiveServo PC Mode"], safety: "Đảm bảo đã nhập Preset tốc độ tối đa trong tab Options." },
    "l3_cap":  { code: "LN-1PH", name: "Điện dung tụ chạy C", short: "Thay đổi từ 0 đến 25 μF", desc: "Tối ưu hóa mô-men khởi động Tst và giảm rung động từ trường elip bằng tụ nối cuộn phụ.", specs: ["Đặt C = 0 μF → không tự quay!"], safety: "Xả điện tụ trước khi thay đổi giá trị tụ thực tế." },
    "l3_lp":   { code: "SO3636-7A", name: "Dạng tải cơ (Mục 2.3)", short: "Pump / Fan vs Hoist Drive", desc: "So sánh điểm làm việc ổn định giữa tải quạt/bơm (M ~ n²) và tải nâng hạ (M = const).", specs: ["Load Simulation"], safety: "Quan sát sự chênh lệch dòng và tốc độ." },
    "l3_f3":   { code: "LN-1PH", name: "Cầu nối F3–CA", short: "Ngắt tụ khỏi cuộn phụ Z1", desc: "Mở cầu nối F3–CA làm mất lệch pha giữa cuộn chính và cuộn phụ — mô-men khởi động rơi về 0!", specs: ["Trạng thái: Đóng (bình thường) / Mở (ngắt tụ)"], safety: "Không để rotor kẹt đứng lâu khi đang cấp áp." },
    "l3_rev":  { code: "LN-1PH", name: "Đảo cực cuộn phụ Z1–Z2", short: "Đảo chiều quay động cơ 1 pha (Hình 4.12)", desc: "Hoán đổi hai đầu cuộn phụ làm đảo chiều quay của từ trường phụ, kéo theo đảo chiều quay trục động cơ.", specs: ["Cần ngắt nguồn khi thao tác thật"], safety: "Không đảo chiều đột ngột khi động cơ đang quay tốc độ cao." },
    "l4_conn": { code: "CO3212-1W", name: "Đấu nối stator Sao (Y) / Tam giác (Δ)", short: "Chuyển đổi Y (Bảng 5.2a) và Δ (Bảng 5.2b)", desc: "Đấu Y giảm điện áp pha đi √3 lần nên dòng và mô-men giảm 3 lần so với đấu Δ — ứng dụng trực tiếp để khởi động mềm.", specs: ["I_Y = I_Δ / 3 · M_Y = M_Δ / 3"], safety: "Kiểm tra đúng định mức áp pha của nhãn máy trước khi đóng Δ dài hạn." },
    "l4_load": { code: "SO3636-6V", name: "Tải động ActiveServo (Mục 1.3)", short: "Torque Control / Flywheel / Calender", desc: "Mô phỏng quá trình khởi động quá độ Y→Δ theo thời gian t với các mức quán tính bánh đà khác nhau.", specs: ["Flywheel 500/1000/1500 · Calender L1=4/8"], safety: "Chuyển tab biểu đồ sang '1.3 Quá độ Y→Δ' để xem n(t), I(t), M(t)." },
    "l4_m":    { code: "SO3636-6V", name: "Mô-men cản M", short: "Tải hãm Servo 0–2.5 N·m", desc: "Dùng để khảo sát điểm làm việc định mức, độ trượt s và kiểm tra vùng quá tải so với Tmax.", specs: ["Mđm ~ 1.9 N·m"], safety: "Nếu M > Tmax động cơ sẽ bị trượt kẹt và quá dòng." },
    "l4_cap":  { code: "SE2672-3W", name: "Tụ bù Q (0 / 1 / 2 μF/pha)", short: "Cải thiện hệ số công suất cosφ (Mục 1.4)", desc: "Thêm tụ bù mắc song song nguồn giúp cung cấp tại chỗ công suất phản kháng Q, giảm dòng dây lấy từ lưới.", specs: ["Đo S, P1, Q trên biểu đồ 1.4"], safety: "Không bù quá mức gây hệ số công suất vượt dẫn (leading) khi không tải." },
    "l4_rev":  { code: "SO3212-5U", name: "Đảo thứ tự 2 pha nguồn", short: "Đảo chiều quay từ trường động cơ 3 pha", desc: "Hoán đổi 2 trong 3 pha L1, L2, L3 làm chiều quay từ trường stator đổi ngược ngay lập tức.", specs: ["Chiều: Thuận (+1) / Ngược (−1)"], safety: "Chờ động cơ dừng hẳn trước khi đảo pha." },
    "l5_sub":  { code: "SE2672-3K", name: "Chọn phần thí nghiệm Lab 5", short: "Dahlander / 2 cuộn / Rotor dây quấn / 8 lỗi", desc: "Chuyển đổi đầy đủ 3 phần đánh giá trong 5. THREE PHASE ASYNCHRONOUS MOTOR (PART 2).pdf.", specs: ["Dahlander 20đ · 2 cuộn 20đ · Lỗi 10đ"], safety: "Ngắt điện trước khi đo lỗi bằng Ohmmeter." },
    "l5_dah":  { code: "SO3212-2H", name: "Cấp tốc độ Dahlander", short: "Δ (4 cực, chậm) / YY (2 cực, nhanh)", desc: "So sánh mô-men, dòng điện và tốc độ giữa hai cấp cực 2:1 của cùng một cuộn dây.", specs: ["n1 ≈ 1400 rpm · n2 ≈ 2800 rpm"], safety: "Luôn đi qua vị trí 0 giữa hai cấp tốc độ." },
    "l5_dload":{ code: "SO3636-6V", name: "Dạng tải cho Dahlander", short: "Pump/Fan (Bảng 3.4c) vs Lifting Drive (Bảng 5.4d)", desc: "Khảo sát sự thay đổi công suất và tỷ số mô-men M₂/M₁ theo đặc tính tải.", specs: ["M₂/M₁ khác biệt rõ giữa 2 dạng tải"], safety: "Chú ý dòng cấp YY tăng mạnh khi kéo tải Lifting." },
    "l5_tw":   { code: "SO3212-2K", name: "Chọn cuộn dây độc lập", short: "Cuộn 1 (4 cực) hoặc Cuộn 2 (2 cực)", desc: "Chuyển nguồn giữa hai bộ dây quấn stator riêng biệt của động cơ SE2672-3L.", specs: ["Tốc độ: 4 cực ↔ 2 cực"], safety: "Không bao giờ nối nguồn cho cả 2 cuộn đồng thời." },
    "l5_rext": { code: "CO3212-6W", name: "Biến trở rotor R_phụ", short: "Dịch chuyển độ trượt cực đại smax (0–12 Ω)", desc: "Tăng điện trở mạch rotor dây quấn giữ nguyên mô-men cực đại Tmax nhưng đẩy vị trí smax sang trái giúp tăng mô-men khởi động!", specs: ["Tmax = const · smax ∝ (R2 + R_phụ)"], safety: "Cắt dần R_phụ về 0 Ω sau khi khởi động xong để tối ưu hiệu suất." },
    "l5_fault":{ code: "LN-FAULTBOX", name: "Công tắc mô phỏng 8 lỗi", short: "Xem bảng đo Ohmmeter & Megohmmeter", desc: "Tạo lỗi đứt cuộn, chạm vòng hoặc chạm vỏ PE để tập đọc chỉ số điện trở (Ω / MΩ) trên SO5127-1Z.", specs: ["Bảng 5.10–5.12"], safety: "Nhớ ngắt nguồn trước khi chuyển sang chế độ đo điện trở." },
    "l6_sub":  { code: "LN-SYNC", name: "Mục thí nghiệm Lab 6", short: "V-Curve / Máy phát ĐB / Hòa đồng bộ", desc: "Chuyển đổi 3 nội dung chính của 6. THREE PHASE SYNCHRONOUS MACHINES.pdf.", specs: ["ĐCĐB 20đ · MPĐB 10đ · Quiz 20đ"], safety: "Đảm bảo đủ điều kiện hòa lưới trước khi bấm Đóng cầu dao." },
    "l6_ikt":  { code: "SO3212-6M", name: "Dòng kích từ rotor Ikt", short: "Điều khiển cosφ (V-Curve) hoặc Q phát lên lưới", desc: "Thiếu kích từ: động cơ hút Q (trễ pha). Quá kích từ: động cơ phát Q như tụ bù (sớm pha). Khi hòa lưới, chỉnh Ikt để điều khiển Q!", specs: ["Dải: 0.1–0.95 A"], safety: "Tránh quá kích từ vượt giới hạn nhiệt rotor." },
    "l6_m":    { code: "SO3636-7A", name: "Mô-men tải trục ĐCĐB", short: "Thay đổi góc tải δ và công suất P (0.1–2.0 N·m)", desc: "Động cơ đồng bộ giữ đúng n = 1500 rpm; tăng tải làm tăng góc tải δ và đẩy dòng phần ứng Ia lên cao.", specs: ["Mất đồng bộ nếu δ > 90°"], safety: "Dừng tải nếu có dấu hiệu tuột đồng bộ." },
    "l6_ug":   { code: "SO3212-6M", name: "Điện áp máy phát Ug", short: "Điều kiện hòa 1: Ug ≈ Ulưới (400 V)", desc: "Chỉnh dòng kích từ máy phát sao cho Ug trên vôn kế kép trùng sát 400 V lưới.", specs: ["Sai số cho phép: ≤ ±10 V"], safety: "Lệch áp lớn khi đóng cầu dao gây dòng phản kháng xung lớn." },
    "l6_fg":   { code: "SO3636-7A", name: "Tần số máy phát fg", short: "Điều kiện hòa 2: fg ≈ flưới (50.00 Hz)", desc: "Độ lệch Δf = fg − 50 Hz quyết định tốc độ quay của kim đồng bộ kế và nhịp nhấp nháy của 3 đèn.", specs: ["Mục tiêu: |Δf| ≤ 0.25 Hz"], safety: "Nên để fg hơi nhỉnh hơn 50 Hz (~50.05–50.15 Hz) để phát công suất dương khi hòa." },
    "l6_lamp": { code: "LN-SYNCBOX", name: "Kiểu đấu 3 đèn đồng bộ", short: "Đèn tối / Đèn sáng / Sáng–Tối", desc: "Thay đổi phương pháp chỉ thị góc lệch pha trên bộ hòa đồng bộ 3 đèn 400 V.", specs: ["Kiểu chuẩn Lab 6: Đèn tối (Hình 6.14)"], safety: "Phải phân biệt rõ lúc 3 đèn cùng tắt (Đèn tối) vs cùng sáng." },
    "l6_seq":  { code: "LN-SYNCBOX", name: "Thứ tự pha máy phát – lưới", short: "Điều kiện hòa 3: trùng thứ tự L1–L2–L3", desc: "Nếu ngược thứ tự pha, 3 đèn sáng lần lượt nối tiếp nhau và tuyệt đối KHÔNG ĐƯỢC đóng cầu dao hòa lưới!", specs: ["Phải TÍCH CHỌN trước khi hòa"], safety: "Sai thứ tự pha gây ngắn mạch nặng giữa 2 nguồn 400 V." },
    "l6_syncBtn": { code: "LN-SYNCBOX", name: "Cầu dao hòa đồng bộ", short: "Đóng song song máy phát vào lưới 400 V / 50 Hz", desc: "Kiểm tra tự động cả 4 điều kiện (Ug, fg, thứ tự pha, Δθ). Đóng sai sẽ kích hoạt TRIP và trừ −2đ Rubric.", specs: ["Chuyển sang Bảng 6.7 (M = −0.4 N·m)"], safety: "Đợi kim đồng bộ kế đi sát đỉnh 12 giờ rồi mới bấm!" },
    "l7_sub":  { code: "CO3213-7X", name: "Chọn khí cụ bảo vệ (Lab 7)", short: "CB bảo vệ / Rơ-le nhiệt / Thermistor PTC", desc: "Khảo sát nguyên lý và thời gian tác động t_trip khác nhau của 3 khí cụ bảo vệ phổ biến nhất trong công nghiệp.", specs: ["CB 20đ · OL 15đ · PTC 15đ"], safety: "Quan sát song song đường nhiệt độ T(°C) và dòng I(A)." },
    "l7_ir":   { code: "CO3213-7X", name: "Dòng chỉnh định Ir", short: "Đặt ngưỡng bảo vệ 0.6–1.6 A", desc: "Cài đặt theo đúng dòng định mức trên nhãn động cơ để CB hoặc rơ-le nhiệt tác động chính xác.", specs: ["CB/OL: chỉnh theo Iđm"], safety: "Đặt Ir quá lớn sẽ mất tác dụng bảo vệ khi động cơ quá tải." },
    "l7_mult": { code: "CO3213-7X", name: "Bội số dòng ngắn mạch / quá tải (I/Ir)", short: "Từ 1.0×Ir đến 8.0×Ir", desc: "Kiểm chứng đặc tuyến nghịch đảo thời gian của CB: dòng càng lớn thì thời gian ngắt càng nhanh (nhiệt vs từ).", specs: ["I/Ir lớn → cắt tức thời"], safety: "Thực tế không giữ kẹt rotor ở bội số cao." },
    "l7_m":    { code: "SO3636-6V", name: "Mô-men tải PTC + Flywheel", short: "Tạo gia nhiệt cuộn dây từ 0.6–2.8 N·m", desc: "Tải nặng kéo dài làm nhiệt độ cuộn dây T(°C) tăng dần; khi gần ngưỡng, điện trở R_PTC tăng vọt ngắt rơ-le.", specs: ["T_ngưỡng → R_PTC tăng đột biến"], safety: "Nhớ bật kênh T trên biểu đồ Timing Diagram 100 s." },
    "l7_playBtn": { code: "ActiveServo", name: "Chạy Timing Diagram 100 s", short: "Ghi dạng sóng RMS theo thời gian thực", desc: "Bắt đầu hoặc tạm dừng bộ ghi dữ liệu 100 s giống chức năng Time Diagram trong phần mềm ActiveServo.", specs: ["Có thể tăng tốc 1× / 5× / 10×"], safety: "Quan sát điểm cắt tripTime để điền vào bảng báo cáo Lab 7." },
  };

  const METER_MAP = {
    "U1":     { code: "SO5127-1Z", name: "Điện áp sơ cấp U₁ (V)", short: "Giá trị RMS đặt vào cuộn sơ cấp", desc: "Điện áp xoay chiều cung cấp cho phía sơ cấp MBA (hoặc phía nguồn).", specs: ["Đơn vị: V (RMS)"], safety: "Giữ U1 ≤ 25 V khi thí nghiệm ngắn mạch SC." },
    "I0/I1":  { code: "SO5127-1Z", name: "Dòng sơ cấp / không tải", short: "Dòng từ hóa I₀ (OC) hoặc dòng ngắn mạch I₁ (SC)", desc: "Khi không tải, I₀ phản ánh hiện tượng bão hòa lõi thép. Khi có tải, I₁ tăng theo phụ tải thứ cấp.", specs: ["Đơn vị: mA"], safety: "Tăng phi tuyến mạnh ở vùng 180–230 V do bão hòa từ." },
    "U2":     { code: "SO5127-1Z", name: "Điện áp thứ cấp / phát U₂ (V)", short: "Điện áp đầu ra phía tải", desc: "Biến đổi theo tỷ số vòng dây a = N₁/N₂ và chịu ảnh hưởng bởi độ sụt áp tải VR%.", specs: ["Đơn vị: V"], safety: "Tải dung (C) có thể làm U₂ > U₂₀." },
    "I2":     { code: "SO5127-1Z", name: "Dòng điện thứ cấp I₂ (mA)", short: "Dòng cấp cho mô-đun tải R–L–C", desc: "Tỷ lệ với mức mang tải và tổng trở tải phía thứ cấp MBA.", specs: ["Đơn vị: mA"], safety: "Không vượt dòng định mức cuộn dây." },
    "P1":     { code: "SO5127-1Z", name: "Công suất tác dụng P₁ (W)", short: "P₁ = U₁ · I₁ · cosφ", desc: "Công suất điện thực tiêu thụ từ nguồn; ở chế độ OC chủ yếu là tổn hao sắt từ Pcore, ở SC chủ yếu là tổn hao đồng Pcu.", specs: ["Đơn vị: W"], safety: "Kiểm tra dấu P₁ nếu đấu ngược cực A+/A−." },
    "cosφ":   { code: "SO5127-1Z", name: "Hệ số công suất cosφ", short: "Tỷ số P / S (mức độ hiệu dụng dòng điện)", desc: "Đánh giá độ lệch pha giữa điện áp và dòng điện. Gần 1.0 là tải thuần trở/bù tốt; thấp hơn 0.7 là tải cảm nặng.", specs: ["Khoảng: 0.000 – 1.000"], safety: "Có thể cải thiện bằng tụ bù SE2672-3W." },
    "VR":     { code: "LN-TRAFO", name: "Độ thay đổi điện áp VR (%)", short: "VR% = (U₂₀ − U₂) / U₂ × 100%", desc: "Số dương khi tải R hoặc L (sụt áp). Số âm khi tải dung C (tăng áp thứ cấp).", specs: ["Đơn vị: %"], safety: "Ghi rõ dấu (+) hoặc (−) vào báo cáo." },
    "η":      { code: "ActiveServo", name: "Hiệu suất η (%)", short: "η = (P₂ / P₁) × 100%", desc: "Tỷ số giữa công suất cơ/điện hữu ích đầu ra và công suất điện đầu vào.", specs: ["Đơn vị: %"], safety: "Đạt cực đại gần vùng tải 70–90% định mức." },
    "Ua/UG":  { code: "SO5127-1Z", name: "Điện áp phần ứng / phát DC", short: "U_a (động cơ) hoặc U_G (máy phát)", desc: "Chênh lệch với sức điện động E₀ đúng bằng độ sụt áp trên điện trở phần ứng I_a·R_a.", specs: ["Đơn vị: V (DC)"], safety: "Đảo cực tính khi đảo dòng kích từ máy phát." },
    "Ia/IG":  { code: "SO5127-1Z", name: "Dòng phần ứng / tải DC", short: "Dòng điện chính chạy qua chổi than", desc: "Tỷ lệ thuận với mô-men điện từ M = K_T · Φ · I_a.", specs: ["Đơn vị: A (DC)"], safety: "Không vượt quá dòng định mức trên nhãn máy." },
    "Ikt":    { code: "SO3212-6M", name: "Dòng kích từ (I_kt)", short: "Dòng tạo từ trường chính cho DC / đồng bộ", desc: "Ở Lab 2 kiểm soát tốc độ và điện áp phát; ở Lab 6 kiểm soát cosφ và công suất phản kháng Q.", specs: ["Đơn vị: mA hoặc A"], safety: "Không cắt đột ngột khi động cơ DC đang mang áp." },
    "E0":     { code: "SE2672-3D", name: "Sức điện động cảm ứng E₀ (V)", short: "E₀ = K · Φ · n", desc: "Tỷ lệ với từ thông kích từ Φ và tốc độ quay n của rotor.", specs: ["Đơn vị: V"], safety: "Khi Ua > E0 là chế độ động cơ." },
    "n":      { code: "SO3636-7A", name: "Tốc độ quay trục n (rpm)", short: "Đo từ bộ mã hóa vòng quay (encoder) của Servo", desc: "Số vòng quay mỗi phút của trục liên hợp giữa máy điện thử nghiệm và động cơ Servo.", specs: ["Đơn vị: rpm"], safety: "Cài giới hạn tốc độ an toàn trong Preset → Options." },
    "M":      { code: "SO3636-7A", name: "Mô-men trục M (N·m)", short: "Đo trực tiếp bởi cảm biến Servo 4 góc phần tư", desc: "Giá trị dương khi kéo tải (động cơ), âm khi bị kéo phát điện (máy phát).", specs: ["Đơn vị: N·m"], safety: "Bảng 6.7 dùng M = −0.4 N·m (máy phát)." },
    "P2":     { code: "ActiveServo", name: "Công suất cơ đầu ra P₂ (W)", short: "P₂ = M · ω = M · (2πn / 60)", desc: "Công suất hữu ích thực tế truyền ra trục động cơ.", specs: ["Đơn vị: W"], safety: "Dùng tính hiệu suất η = P₂ / P₁." },
    "Tst":    { code: "LN-1PH", name: "Mô-men khởi động T_st (N·m)", short: "Mô-men tại tốc độ n = 0 rpm", desc: "Đo khả năng tự khởi động của động cơ khi bắt đầu đóng điện. Động cơ 1φ mất tụ thì T_st = 0!", specs: ["Đơn vị: N·m"], safety: "Đọc kết quả thay vì giữ kẹt rotor thật quá lâu." },
    "s":      { code: "SE2672-3G", name: "Độ trượt s (%)", short: "s = (n₁ − n) / n₁ × 100%", desc: "Sự chênh lệch giữa tốc độ từ trường quay n₁ và tốc độ rotor n trong động cơ không đồng bộ.", specs: ["Định mức: ~3–7%"], safety: "s = 100% là rotor đang kẹt đứng yên." },
    "Q":      { code: "SO5127-1Z", name: "Công suất phản kháng Q (var)", short: "Q = U · I · sinφ", desc: "Công suất trao đổi từ trường giữa lưới và động cơ; giảm xuống khi lắp tụ bù hoặc tăng kích từ đồng bộ.", specs: ["Đơn vị: var"], safety: "Dòng phản kháng dư thừa gây nóng đường dây." },
    "Tmax":   { code: "SE2672-3K", name: "Mô-men cực đại T_max (N·m)", short: "Đỉnh đường cong đặc tính cơ Kloss", desc: "Giới hạn mô-men lớn nhất mà động cơ KĐB còn giữ được làm việc ổn định.", specs: ["Đơn vị: N·m"], safety: "Vượt Tmax động cơ dừng kẹt đột ngột." },
    "smax":   { code: "CO3212-6W", name: "Độ trượt tới hạn s_max", short: "Vị trí độ trượt ứng với T_max", desc: "Tỷ lệ thuận với điện trở mạch rotor (R₂ + R_phụ). Thêm R_phụ giúp tăng s_max và mô-men khởi động.", specs: ["Đơn vị: tỷ số / %"], safety: "Phục vụ Lab 5 (rotor dây quấn)." },
    "δ":      { code: "LN-SYNC", name: "Góc tải δ (°)", short: "Góc lệch không gian giữa từ trường stator và rotor", desc: "Đặc trưng cho mức độ mang tải của động cơ/máy phát đồng bộ; vượt 90° gây tuột đồng bộ.", specs: ["Đơn vị: độ (°)"], safety: "Giữ δ trong vùng ổn định." },
    "T":      { code: "SE2672-3Y", name: "Nhiệt độ cuộn dây T (°C)", short: "Mô phỏng gia nhiệt lõi đồng theo tổn hao I²t", desc: "Theo dõi trực tiếp trên biểu đồ Timing Diagram 100 s của Lab 7 để xem thời điểm bảo vệ nhiệt tác động.", specs: ["Đơn vị: °C"], safety: "Tăng vọt khi mô-men tải vượt định mức kéo dài." },
    "R_PTC":  { code: "SE2672-3Y", name: "Điện trở cảm biến PTC (Ω)", short: "Điện trở nhảy vọt khi quá nhiệt độ chuẩn", desc: "Đặc tính hệ số nhiệt dương giúp rơ-le bảo vệ phát hiện cực nhanh nhiệt độ nguy hiểm ngay trong lõi dây quấn.", specs: ["Đơn vị: Ω"], safety: "Chờ nguội để PTC trở lại điện trở thấp." },
    "U dây":  { code: "SO5127-1Z", name: "Điện áp dây 3 pha (V)", short: "Điện áp đo giữa hai pha (L1–L2)", desc: "Chuẩn lưới phòng Lab EIU là 400 V (pha 230 V).", specs: ["Đơn vị: V"], safety: "Kiểm tra kiểu đấu Y/Δ phù hợp điện áp." },
    "I dây":  { code: "SO5127-1Z", name: "Dòng điện dây 3 pha (A)", short: "Dòng thực chạy vào từng pha động cơ", desc: "Đấu Δ cho dòng khởi động lớn gấp 3 lần đấu Y.", specs: ["Đơn vị: A"], safety: "Đặt dòng chỉnh định CB phù hợp." },
  };

  const GUIDED_STEPS = {
    lab1: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu dây đo MBA 1 pha qua SO5127-1Z", text: "Nối nguồn L → A+ → A− → P1, N → P2, vôn kế V+/V− song song L–N và S1–S2 ra tải R1–R2. Sau đó nhấn 'GV kiểm tra mạch'." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận thông số MBA & sơ đồ CAD", text: "Kiểm tra tỷ số cuộn dây N₁ = 1311 / N₂ = 2×682 và xác nhận sẵn sàng trước khi cấp nguồn." },
      { stage: "run", selector: "#l1_u1", title: "Chỉnh áp không tải & xem dải công thức", text: "Ở chế độ OC, kéo U₁ từ 0 → 230 V và quan sát dòng I₀ tăng phi tuyến cùng dải công thức Θ̂, Ĥ, U₀." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Quét bảng báo cáo EIU & đổi sang tải R/L/C", text: "Bấm 'Đo theo bảng báo cáo EIU' để ghi đủ Bảng 1.2 / 1.3; sau đó thử chế độ SC (U₁ ≤ 25 V) và 3 pha." },
      { stage: "quiz", selector: ".quiz-card", title: "Làm 4 câu đánh giá & xuất Phiếu Báo Cáo", text: "Trả lời câu hỏi cuối bài ở Bước 3 rồi sang Bước 4 để điền nhóm và In / Lưu PDF báo cáo A4." },
    ],
    lab2: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu mạch động cơ DC kích từ độc lập", text: "Nối +220V → A+ → A− → A1, A2 → 0V, và cấp nhánh kích từ qua biến trở Rkt1–Rkt2 → E1, E2 → 0V." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận Preset ActiveServo cho DC", text: "Kiểm tra nhãn máy SE2672-3D, đặt Slope Step = 10 và nhấn Confirm Preset." },
      { stage: "run", selector: "#l2_if", title: "Đảm bảo có dòng kích từ trước khi tăng Ua", text: "Chỉnh If ≈ 0.28 A rồi tăng Ua = 220 V. Thử chuyển sang chế độ 4 kênh η, P2, Ia, n trên biểu đồ." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Quét Bảng 2.2 / Bảng 2.5 (Máy phát DC)", text: "Nhấn 'Đo theo bảng báo cáo EIU' ở cả chế độ động cơ và máy phát để tự động gom đủ số liệu." },
      { stage: "report", selector: ".vlab-report-sheet", title: "Làm 8 câu gốc & in phiếu Lab 2", text: "Kiểm tra đủ 8 câu hỏi đánh giá ở Bước 3 rồi mở Bước 4 hoàn thiện phiếu báo cáo." },
    ],
    lab3: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu dây động cơ 1 pha có tụ C", text: "Nối L → A+ → A− → U1, U2 → N, đồng thời nối cầu tụ F3–CA và CA → Z1, Z2 → N." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận Preset cho động cơ 1 pha", text: "Lưu ý chọn Single Phase trong tab Circuit của ActiveServo rồi bấm xác nhận Preset." },
      { stage: "run", selector: "#l3_cap", title: "Thử thay đổi tụ C & ngắt cầu F3–CA", text: "Tăng/giảm tụ C và bật thử ô 'Ngắt cầu nối F3–CA' để thấy mô-men khởi động Tst rơi về 0!" },
      { stage: "run", selector: "#vlabSweepBtn", title: "Quét Bảng 4.7 / 4.2 / 4.3", text: "Chuyển qua động cơ vạn năng DC/AC và bấm 'Đo theo bảng báo cáo EIU' để lưu dữ liệu." },
      { stage: "quiz", selector: ".quiz-card", title: "Hoàn thành 4 câu gốc & xuất PDF", text: "Trả lời đủ 4 câu trong Bước 3 để kiểm tra hiểu bài rồi in báo cáo A4." },
    ],
    lab4: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu Sao (Y) chuẩn trên bảng cực SE2672-3G", text: "Nối L1→U1, L2→V1, L3→W1 và chụm U2–V2–W2 thành điểm trung tính sao." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận Preset 3 pha (Step = 10)", text: "Xác nhận nhãn máy KĐB 3 pha 0.3 kW và nhấn Confirm Preset." },
      { stage: "run", selector: "#l4_load", title: "Thử 4 biểu đồ ActiveServo (có quá độ Y→Δ)", text: "Chọn tải Flywheel / Calender và bấm các tab biểu đồ 1.2 / 1.3 Quá độ / 1.4 Bù Q." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Quét bảng báo cáo & thử tụ bù 1/2 μF", text: "Tăng tụ bù Q để quan sát cosφ tăng, S giảm; bấm 'Đo theo bảng báo cáo EIU'." },
      { stage: "quiz", selector: ".quiz-card", title: "Trả lời 6 câu hỏi Lab 4 & xuất PDF", text: "Hoàn tất 6 câu đánh giá cuối bài và xuất báo cáo có đầy đủ số liệu." },
    ],
    lab5: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu nối tốc độ cao YY trên Dahlander", text: "Chụm 1U–1V–1W và cấp nguồn 3 pha vào 2U–2V–2W rồi nhấn 'GV kiểm tra mạch'." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận Preset & lưu ý 2 cuộn riêng", text: "Nhớ quy tắc không bao giờ cấp điện cho 2 cuộn cùng lúc khi chuyển sang mục 2." },
      { stage: "run", selector: "#l5_sub", title: "So sánh Dahlander, 2 cuộn & Rotor dây quấn", text: "Quan sát đồ thị M(n) & P2(n) cùng tỷ số M₂/M₁ khi đổi giữa Pump/Fan và Lifting Drive." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Thử mục '3. Mô phỏng 8 lỗi' & Lỗi ẩn", text: "Chuyển sang chế độ Fault để đo Ohmmeter/Megohmmeter và giải thử thách lỗi ẩn." },
      { stage: "quiz", selector: ".quiz-card", title: "Trả lời câu hỏi & xuất phiếu báo cáo", text: "Hoàn tất câu hỏi Lab 5 và lưu PDF phiếu báo cáo A4." },
    ],
    lab6: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu bộ hòa đồng bộ 3 đèn (kiểu đèn tối)", text: "Nối L1→H1a, L2→H2a, L3→H3a và H1b→G1, H2b→G2, H3b→G3. Nhấn GV kiểm tra." },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận nhãn máy đồng bộ 0.3 kW", text: "Kiểm tra thông số 400 V / 50 Hz / 1500 rpm và nhấn Confirm Preset." },
      { stage: "run", selector: "#l6_sub", title: "Quét V-Curve, sau đó chọn '3. Hòa đồng bộ'", text: "Đổi Ikt để quan sát chuyển dịch từ thiếu kích từ sang quá kích từ, rồi chuyển sang màn hòa lưới." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Chỉnh Ug ≈ 400 V, fg ≈ 50 Hz & đóng hòa", text: "Canh kim đồng bộ kế ở đỉnh 12 giờ, 3 đèn tắt rồi mới đóng cầu dao hòa lưới sang Bảng 6.7." },
      { stage: "quiz", selector: ".quiz-card", title: "Làm 10 câu hỏi gốc Lab 6 (thang /20đ)", text: "Hoàn thành 10 câu đánh giá cuối bài và xuất báo cáo A4." },
    ],
    lab7: [
      { stage: "wiring", selector: ".vlab-wiring-svg", title: "Đấu chuỗi bảo vệ CB → K1 → OL → Động cơ", text: "Quan trọng: đấu 24V/L → 95 → 96 → A1 để rơ-le nhiệt ngắt gián tiếp Contactor K1!" },
      { stage: "wiring", selector: "#vwPresetBtn", title: "Xác nhận Preset Time Diagram 100 s RMS", text: "Trong ActiveServo chọn View → Time diagram và kích hoạt thang RMS." },
      { stage: "run", selector: "#l7_playBtn", title: "Chạy mô phỏng 100 s & thử cả 3 khí cụ", text: "Thử lần lượt CB, Rơ-le nhiệt (chỉnh M 3 bậc) và Thermistor PTC, nhấn ▶ Chạy 100 s." },
      { stage: "run", selector: "#vlabSweepBtn", title: "Quét bảng thời gian tác động", text: "Ghi nhận tripTime và xuất dữ liệu sang bảng báo cáo EIU." },
      { stage: "report", selector: ".vlab-report-sheet", title: "Làm 4 câu hỏi & in phiếu báo cáo A4", text: "Chốt câu hỏi ở Bước 3 và in PDF hoàn chỉnh ở Bước 4." },
    ],
  };

  function resolveInspect(token) {
    if (!token) return null;
    const sep = token.indexOf(":");
    const kind = sep > 0 ? token.slice(0, sep) : "eq";
    const key = sep > 0 ? token.slice(sep + 1) : token;

    if (kind === "eq") {
      return EQUIPMENT[key] || { code: key, name: key, category: "Thiết bị", short: "Module phòng Lab EE 301", desc: "Thiết bị thuộc hệ thống thí nghiệm Máy điện 0.3 kW (Lucas-Nülle / EIU).", specs: [], safety: "Kiểm tra sơ đồ trước khi đóng điện." };
    }
    if (kind === "pin") {
      const exact = TERMINAL_MAP[key];
      if (exact) return Object.assign({ category: "Chốt cắm 4 mm" }, exact);
      const norm = key.replace(/\s*\(.*\)\s*$/, "").trim();
      if (TERMINAL_MAP[norm]) return Object.assign({ category: "Chốt cắm 4 mm" }, TERMINAL_MAP[norm]);
      return { code: "4mm-JACK", name: "Chốt nối " + key, category: "Chốt cắm 4 mm", short: "Điểm đấu dây an toàn 4 mm", desc: "Chốt kết nối dùng dây cắm cách điện để hoàn thành mạch thí nghiệm.", specs: ["Chuẩn an toàn 4 mm"], safety: "Cắm chặt giắc và không chạm phần kim loại hở." };
    }
    if (kind === "ctrl") {
      if (CONTROLS[key]) return Object.assign({ category: "Điều khiển" }, CONTROLS[key]);
      return { code: "UI", name: key, category: "Điều khiển", short: "Tham số vận hành bàn Lab", desc: "Điều chỉnh trực tiếp thông số thí nghiệm để quan sát phản ứng trên đồng hồ và đồ thị.", specs: [], safety: "Thay đổi từ từ từng bước nhỏ." };
    }
    if (kind === "meter") {
      const base = key.replace(/\s*\(.*\)\s*$/, "").trim();
      const found = METER_MAP[key] || METER_MAP[base];
      if (found) return Object.assign({ category: "Đại lượng đo" }, found);
      for (const k of Object.keys(METER_MAP)) {
        if (base.startsWith(k)) return Object.assign({ category: "Đại lượng đo" }, METER_MAP[k]);
      }
      return { code: "SO5127-1Z", name: key, category: "Đại lượng đo", short: "Giá trị đo thời gian thực", desc: "Thông số tính toán trực tiếp từ mô hình vật lý và hiển thị trên đồng hồ đa năng.", specs: [], safety: "Đối chiếu với dải định mức trên nhãn máy." };
    }
    return EQUIPMENT[key] || null;
  }

  function esc(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  let tipEl = null;
  let cardEl = null;
  let wiredRoots = new WeakSet();
  let globalBound = false;
  let lpTimer = null;

  function ensurePopovers() {
    if (!tipEl) {
      tipEl = document.createElement("div");
      tipEl.id = "vlabHoverTip";
      tipEl.className = "vlab-hover-tip no-print";
      tipEl.setAttribute("role", "tooltip");
      tipEl.hidden = true;
      document.body.appendChild(tipEl);
    }
    if (!cardEl) {
      cardEl = document.createElement("div");
      cardEl.id = "vlabInspectorCard";
      cardEl.className = "vlab-inspector-card no-print";
      cardEl.setAttribute("role", "dialog");
      cardEl.setAttribute("aria-modal", "false");
      cardEl.hidden = true;
      document.body.appendChild(cardEl);
    }
  }

  function canHover() {
    return !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }

  function hideTip() {
    if (tipEl) tipEl.hidden = true;
  }

  function hideInspector() {
    hideTip();
    if (cardEl) cardEl.hidden = true;
  }

  function clampPos(x, y, el, ox, oy) {
    const pad = 12;
    const vw = window.innerWidth, vh = window.innerHeight;
    const rect = el.getBoundingClientRect();
    let left = x + ox;
    let top = y + oy;
    if (left + rect.width + pad > vw) left = Math.max(pad, x - rect.width - 10);
    if (top + rect.height + pad > vh) top = Math.max(pad, vh - rect.height - pad);
    if (left < pad) left = pad;
    if (top < pad) top = pad;
    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
  }

  function showTip(item, x, y) {
    ensurePopovers();
    if (cardEl && !cardEl.hidden) return;
    tipEl.innerHTML =
      '<div class="vht-top"><span class="vlab-code-pill">' + esc(item.code) + '</span><strong>' + esc(item.name) + '</strong></div>' +
      '<div class="vht-short">' + esc(item.short) + '</div>' +
      '<div class="vht-hint">🖱 Chuột phải để giải thích chi tiết</div>';
    tipEl.hidden = false;
    clampPos(x, y, tipEl, 14, 14);
  }

  function showInspector(token, x, y) {
    const item = resolveInspect(token);
    if (!item) return;
    ensurePopovers();
    hideTip();
    const specsHtml = item.specs && item.specs.length
      ? '<ul class="vic-specs">' + item.specs.map((sp) => '<li>' + esc(sp) + '</li>').join("") + '</ul>'
      : "";
    const enLine = item.enName ? '<div class="vic-en">' + esc(item.enName) + '</div>' : "";
    const safeHtml = item.safety ? '<div class="vic-safety">⚠ <strong>Lưu ý an toàn:</strong> ' + esc(item.safety) + '</div>' : "";

    cardEl.innerHTML =
      '<div class="vic-head">' +
        '<div>' +
          '<div class="vic-badges"><span class="vlab-code-pill">' + esc(item.code) + '</span><span class="vic-cat">' + esc(item.category || "") + '</span></div>' +
          '<h4 class="vic-title">' + esc(item.name) + '</h4>' +
          enLine +
        '</div>' +
        '<button type="button" class="vic-close" aria-label="Đóng">✕</button>' +
      '</div>' +
      '<p class="vic-desc">' + esc(item.desc) + '</p>' +
      specsHtml +
      safeHtml;

    const btn = cardEl.querySelector(".vic-close");
    if (btn) btn.onclick = hideInspector;
    cardEl.hidden = false;
    clampPos(x, y, cardEl, 12, 12);
  }

  function initInspector(rootEl) {
    if (!rootEl || wiredRoots.has(rootEl)) return;
    wiredRoots.add(rootEl);
    ensurePopovers();

    rootEl.addEventListener("pointerover", (e) => {
      if (!canHover() || e.pointerType === "touch") { hideTip(); return; }
      const target = e.target.closest("[data-inspect]");
      if (!target || !rootEl.contains(target)) { hideTip(); return; }
      const item = resolveInspect(target.getAttribute("data-inspect"));
      if (item) showTip(item, e.clientX, e.clientY);
    });

    rootEl.addEventListener("pointermove", (e) => {
      if (!canHover() || e.pointerType === "touch" || !tipEl || tipEl.hidden) return;
      const target = e.target.closest("[data-inspect]");
      if (!target) { hideTip(); return; }
      clampPos(e.clientX, e.clientY, tipEl, 14, 14);
    });

    rootEl.addEventListener("pointerout", (e) => {
      const target = e.target.closest("[data-inspect]");
      if (!target) return;
      const rel = e.relatedTarget ? e.relatedTarget.closest("[data-inspect]") : null;
      if (rel !== target) hideTip();
    });

    rootEl.addEventListener("contextmenu", (e) => {
      const target = e.target.closest("[data-inspect]");
      if (!target || !rootEl.contains(target)) return;
      e.preventDefault();
      showInspector(target.getAttribute("data-inspect"), e.clientX, e.clientY);
    });

    rootEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-inspect-open]");
      if (!btn || !rootEl.contains(btn)) return;
      e.preventDefault();
      e.stopPropagation();
      const r = btn.getBoundingClientRect();
      showInspector(btn.getAttribute("data-inspect-open"), r.left, r.bottom + 4);
    });

    // Touch long-press (~450ms) to open inspector card
    rootEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      const target = e.target.closest("[data-inspect]");
      if (!target || !rootEl.contains(target)) return;
      clearTimeout(lpTimer);
      const tok = target.getAttribute("data-inspect");
      const cx = e.clientX, cy = e.clientY;
      lpTimer = setTimeout(() => {
        showInspector(tok, cx, cy);
      }, 450);
    });
    ["pointerup", "pointercancel", "pointermove"].forEach((ev) => {
      rootEl.addEventListener(ev, () => clearTimeout(lpTimer), { passive: true });
    });

    if (!globalBound) {
      globalBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") hideInspector();
      });
      window.addEventListener("scroll", hideTip, { passive: true, capture: true });
      document.addEventListener("pointerdown", hideTip, { passive: true });
      document.addEventListener("click", hideTip, { passive: true });
      document.addEventListener("mousedown", (e) => {
        if (!cardEl || cardEl.hidden) return;
        if (cardEl.contains(e.target) || (e.target.closest && e.target.closest("[data-inspect-open]"))) return;
        hideInspector();
      });
    }
  }

  window.EE301_VLAB_CATALOG = {
    EQUIPMENT,
    TERMINAL_MAP,
    CONTROLS,
    METER_MAP,
    GUIDED_STEPS,
    resolveInspect,
    initInspector,
    showInspector,
    hideInspector,
  };
})();
