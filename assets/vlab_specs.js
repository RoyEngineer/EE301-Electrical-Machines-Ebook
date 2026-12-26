/* EE 301 — EIU Official Lab Specifications (Grounded in 1. TRANSFORMER.pdf – 7. APPARATUS.pdf)
 * Zero Dependencies · Exact CAD wiring diagrams · Exact procedures, tables & analysis hints
 */
(function () {
  "use strict";

  window.EE301_VLAB_SPECS = {
    lab1: {
      title: "Bài TN 1 · Máy biến áp (1 pha & 3 pha)",
      reportFile: "1. TRANSFORMER.pdf",
      totalPoints: "50đ (1φ: 20đ · 3φ: 30đ)",
      devices: "SO3636-7A · SO5127-1Z · SO3212-5K · VOM · MBA 1311 / 2×682 vòng · Tải R–L–C",
      safetyChecks: [
        "Kiểm tra đúng cuộn sơ cấp (1311 vòng) và thứ cấp (2×682 vòng).",
        "Ngắn mạch (SC): vặn biến áp về 0 V, chỉ tăng chậm đến I1 = 0.145 A (U1 ≤ 25 V).",
        "Đã mời giảng viên kiểm tra mạch trước khi đóng nguồn (Rubric 10đ).",
      ],
      subExps: {
        OC: {
          cadImg: "../assets/images/labs/lab01/lab01_fig14.png",
          cadCaption: "Hình 1.2 (1. TRANSFORMER.pdf) — Sơ đồ khảo sát đặc tính không tải MBA 1 pha (SO3636-7A, SO5127-1Z, SO3212-5K)",
          reportTableTitle: "Bảng 1.2 Đặc tính không tải U0(V) → I0(mA) [0, 30, 60, 90, 120, 150, 180, 210, 230 V]",
          steps: [
            "B1: Lắp mạch theo Hình 1.1 / 1.2, để hở mạch thứ cấp hoàn toàn.",
            "B2: Tăng biến trở từ từ theo các mức U0 = 0, 30, 60, 90, 120, 150, 180, 210, 230 V.",
            "B3: Ghi I0(mA), tính Θ̂ = Î0·N, Ĥ = Θ̂/lFe (lFe = 160 mm) và U0 = 4.44·B̂·A·f·N (B̂ = 1.3 T, A = 5.5 cm²).",
            "B4: So sánh tỷ số vòng dây N1/N2 = 1311/1364 ≈ 0.961 với tỷ số U1/U2 đo được.",
          ],
          analysisHint: "Khi U0 tăng thấp, I0 tăng gần tuyến tính (lõi thép chưa bão hòa). Gần vùng 180–230 V, I0 tăng vọt phi tuyến do lõi thép bắt đầu bão hòa từ (magnetic saturation). Sai lệch nhỏ giữa U0 lý thuyết và thực tế do tổn hao từ thông rò và điện trở dây quấn.",
        },
        R: {
          cadImg: "../assets/images/labs/lab01/lab01_fig16.png",
          cadCaption: "Hình 1.4 (1. TRANSFORMER.pdf) — Sơ đồ TN đo điện áp & dòng điện khi tải là bóng đèn (tải R)",
          reportTableTitle: "Bảng 1.3 Thay đổi điện áp Usec(V) và dòng Isec(mA) theo tải (Không tải / R / C / L)",
          steps: [
            "B1: Lắp mạch theo Hình 1.4 nối tải thuần trở (bóng đèn) vào thứ cấp.",
            "B2: Đo Usec và Isec ở chế độ không tải và khi đóng tải R.",
            "B3: Nhấn ⚡ Đo theo bảng báo cáo EIU để quét đủ 4 dòng: Không tải, R, C, L.",
          ],
          analysisHint: "Với tải thuần trở R, điện áp thứ cấp Usec giảm nhẹ khi tăng dòng tải Isec (VR% dương nhỏ) do sụt áp trên Req. Tải R giữ cosφ ≈ 1.",
        },
        L: {
          cadImg: "../assets/images/labs/lab01/lab01_fig17.png",
          cadCaption: "Hình 1.5 (1. TRANSFORMER.pdf) — Sơ đồ TN đo điện áp & dòng điện khi tải là cuộn dây (tải L)",
          reportTableTitle: "Bảng 1.3 Thay đổi điện áp Usec(V) và dòng Isec(mA) theo tải (Không tải / R / C / L)",
          steps: [
            "B1: Lắp mạch theo Hình 1.5 nối tải cuộn cảm (L) vào thứ cấp.",
            "B2: Đóng nguồn và đo Usec(V), Isec(mA), quan sát độ sụt áp mạnh hơn tải R.",
            "B3: So sánh trực tiếp VR% của tải L với tải R và tải C.",
          ],
          analysisHint: "Tải cảm (L) làm dòng trễ pha nên sụt áp thành phần Xeq·sinφ cộng cùng Req·cosφ → điện áp Usec sụt mạnh nhất (VR% dương lớn nhất)!",
        },
        C: {
          cadImg: "../assets/images/labs/lab01/lab01_fig16.png",
          cadCaption: "Hình 1.6 (1. TRANSFORMER.pdf) — Sơ đồ TN đo điện áp & dòng điện khi tải là tụ điện (tải C)",
          reportTableTitle: "Bảng 1.3 Thay đổi điện áp Usec(V) và dòng Isec(mA) theo tải (Không tải / R / C / L)",
          steps: [
            "B1: Lắp mạch theo Hình 1.6 nối tải tụ điện (C) vào thứ cấp.",
            "B2: Đo Usec(V) và Isec(mA), chú ý hiện tượng Usec lớn hơn lúc không tải.",
            "B3: Tính VR% = (U20 − U2)/U2 × 100% (giá trị âm).",
          ],
          analysisHint: "Với tải dung (C), dòng sớm pha làm thành phần Xeq·sinφ âm → điện áp thứ cấp Usec TĂNG cao hơn điện áp không tải (VR% < 0, hiệu ứng tăng áp tải dung).",
        },
        IRON: {
          cadImg: "../assets/images/labs/lab01/lab01_fig19.png",
          cadCaption: "Hình 1.7 (1. TRANSFORMER.pdf) — Sơ đồ thí nghiệm tổn hao sắt từ MBA 1 pha",
          reportTableTitle: "Mục 1.4 Tổn hao sắt từ: U1, I01, P01, S01, cosφ01, IX, IR, RFe, XH",
          steps: [
            "B1: Lắp mạch theo Hình 1.7, để hở mạch thứ cấp, đo bằng SO5127-1Z.",
            "B2: Ghi U1, I01, công suất tác dụng P01, công suất biểu kiến S01 và cosφ01.",
            "B3: Tính IR = I01·cosφ01, IX = I01·sinφ01, RFe = U01/IR, XH = U01/IX.",
          ],
          analysisHint: "Ở trạng thái không tải, dòng I01 rất nhỏ nên tổn hao đồng không đáng kể; P01 đo được chính là tổn hao sắt từ (hysteresis + dòng xoáy Foucault) trong lõi thép. XH nhỏ hơn RFe nhiều vì dòng từ hóa IX chiếm phần lớn I01.",
        },
        SC: {
          cadImg: "../assets/images/labs/lab01/lab01_fig20.png",
          cadCaption: "Hình 1.8 (1. TRANSFORMER.pdf) — Sơ đồ nối dây ngắn mạch MBA 1 pha (giới hạn I1 = 0.145 A)",
          reportTableTitle: "Mục 1.5 Ngắn mạch 1 pha: U1, I1, P1, cosφ1, Req, Xeq, Zeq, un%, unr%, unx%",
          steps: [
            "B1: Ngắn mạch trực tiếp hai đầu thứ cấp, vặn biến áp nguồn về 0 V trước khi đóng điện.",
            "B2: Tăng điện áp thật chậm cho tới dòng định mức I1 ≈ 0.145 A (KHÔNG vượt 25 V!).",
            "B3: Ghi U1, I1, P1, cosφ1; tính Req = P1/I1², Zeq = U1/I1, Xeq = √(Zeq² − Req²) và un%, unr%, unx%.",
          ],
          analysisHint: "Trong thí nghiệm SC, điện áp rất thấp nên từ thông nhỏ → tổn hao sắt từ bỏ qua được, P1 ≈ Pcu (tổn hao đồng). Nếu sơ ý đóng thẳng 230 V sẽ làm cháy cầu chì/hỏng MBA ngay lập tức (Rubric −2đ đến −6đ).",
        },
        "3P": {
          cadImg: "../assets/images/labs/lab01/lab01_fig13.png",
          cadCaption: "Hình 1.9–1.18 (1. TRANSFORMER.pdf) — Khảo sát MBA 3 pha (Yy0, YNy0, Yz11, Dy5) đối xứng & lệch pha",
          reportTableTitle: "Mục 2.1–2.3 MBA 3 pha: U2U, U2V, U2W & I1U, I1V, I1W (Đối xứng / 1 pha lệch / 2 pha lệch)",
          steps: [
            "B1: Chọn tổ đấu dây cần thử: Yy0, YNy0 (có dây trung tính sơ cấp), Yz11 hoặc Dy5.",
            "B2: Thử lần lượt tải Đối xứng → 1 pha không đối xứng → 2 pha không đối xứng.",
            "B3: Ghi đủ 6 thông số U2U, U2V, U2W và I1U, I1V, I1W để so sánh độ dịch điểm trung tính.",
          ],
          analysisHint: "Tổ Yy0 không dây trung tính chịu tải lệch rất kém (trung tính bị dịch chuyển mạnh, áp pha không tải tăng vọt). Nối trung tính sơ cấp (YNy0) hoặc dùng tổ Yz11 / Dy5 giúp giữ ổn định điện áp 3 pha thứ cấp khi tải mất cân bằng!",
        },
      },
    },

    lab2: {
      title: "Bài TN 2 · Máy điện Một chiều (DC)",
      reportFile: "2. DC MACHINES.pdf",
      totalPoints: "50đ (Động cơ: 30đ · Máy phát: 20đ)",
      devices: "SO3636-7A · SO5127-1Z · Nguồn DC 220V · Động cơ/Máy phát DC 0.3 kW · ActiveServo",
      safetyChecks: [
        "Động cơ DC: điện trở khởi động đúng vị trí, đảm bảo có dòng kích từ If trước khi cấp Ua.",
        "TUYỆT ĐỐI không để hở mạch kích từ (If → 0) khi đang cấp Ua > 40 V (vọt tốc −6đ!).",
        "Đặt đúng cực tính nguồn DC và thang đo trung bình trên đồng hồ.",
      ],
      subExps: {
        motor: {
          cadImg: "../assets/images/labs/lab02/lab02_fig18.png",
          cadCaption: "Hình 2.1 / 2.2 (2. DC MACHINES.pdf) — Sơ đồ nối dây động cơ DC kích từ song song",
          reportTableTitle: "Bảng 2.2 Đặc tính tải động cơ DC: M = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2] N·m",
          steps: [
            "B1: Ghi thông số nhãn máy vào Bảng 2.1 (UA, IA, UE, IE, n).",
            "B2: Lắp mạch Hình 2.1, R khởi động = 0 Ω, nguồn DC = 220 V, chọn chế độ Torque Control.",
            "B3: Tăng dần mô-men tải M từ 0.2 đến 1.2 N·m (tối đa 1.5×Iđm), ghi n(rpm), I(A), U(V).",
            "B4: Đảo cực phần ứng (Hình 2.2) để quan sát đảo chiều quay.",
          ],
          analysisHint: "Động cơ DC kích từ song song có đặc tính cơ cứng: khi tăng tải M từ 0.2 → 1.2 N·m, dòng phần ứng Ia tăng gần tuyến tính còn tốc độ n chỉ giảm nhẹ (±3–8%). Muốn đảo chiều quay chỉ cần đảo cực 1 trong 2 mạch (phần ứng HOẶC kích từ).",
        },
        speed: {
          cadImg: "../assets/images/labs/lab02/lab02_fig20.png",
          cadCaption: "Hình 2.3 (2. DC MACHINES.pdf) — Sơ đồ điều khiển tốc độ động cơ DC kích từ độc lập",
          reportTableTitle: "Bảng 2.3 (Ua = 220, 190, 160 V) & Bảng 2.4 (Điều chỉnh từ thông Ikt)",
          steps: [
            "B1: Lắp mạch Hình 2.3 (kích từ độc lập với phần ứng).",
            "B2: Giữ If không đổi, giảm Ua lần lượt 220 → 190 → 160 V, ghi Ia và n (Bảng 2.3).",
            "B3: Giữ Ua = 220 V, tăng dần Rkt để giảm If, ghi n và Ikt (Bảng 2.4). Cấm để If = 0!",
          ],
          analysisHint: "Giảm điện áp phần ứng Ua làm dịch song song đường đặc tính cơ xuống dưới (tốc độ giảm tỷ lệ thuận, độ dốc giữ nguyên). Giảm dòng kích từ If làm tăng tốc độ (n ∝ 1/Φ) nhưng làm mềm đặc tính cơ; nếu mất kích từ sẽ gây vượt tốc cực kỳ nguy hiểm.",
        },
        gen: {
          cadImg: "../assets/images/labs/lab02/lab02_fig22.png",
          cadCaption: "Hình 2.5–2.7 (2. DC MACHINES.pdf) — Sơ đồ thí nghiệm máy phát DC kích từ độc lập",
          reportTableTitle: "Bảng 2.5 (UG theo n & Ikt) · Bảng 2.6/2.7 (UG, P2 theo IG = 0.3..1.4 A)",
          steps: [
            "B1: Lắp mạch Hình 2.5, kéo máy phát bằng Servo ở Speed Control (n = 2000 → 1200 rpm).",
            "B2: Thay đổi Ikt = 40, 70, 90, 130 mA để lập Bảng 2.5 (quan sát áp dư khi Ikt = 0 mA).",
            "B3: Thử đảo cực tính kích từ hoặc đảo chiều quay (Hình 2.6) để kiểm chứng đổi dấu UG.",
            "B4: Mắc tải theo Hình 2.7, ghi UG và P2 tại IG = 0.3, 0.6, 0.8, 1.0, 1.2, 1.4 A (100% và 50% Ikt).",
          ],
          analysisHint: "Suất điện động E0 = kΦn tỷ lệ thuận với tốc độ n và từ thông (bão hòa khi Ikt lớn). Khi Ikt = 0 mA vẫn có một điện áp nhỏ (~4 V) do từ dư (residual magnetism). Khi tăng tải IG, UG giảm nhẹ do sụt áp Ia·Ra và phản ứng phần ứng.",
        },
      },
    },

    lab3: {
      title: "Bài TN 3 · Động cơ Xoay chiều 1 pha",
      reportFile: "3. SIGLE PHASE AC MACHINES.pdf",
      totalPoints: "50đ (Vạn năng: 30đ · Tụ 1φ: 20đ)",
      devices: "SO3636-7A (Speed Control / PC Mode) · SO5127-1Z · Động cơ vạn năng · Động cơ 1φ tụ điện",
      safetyChecks: [
        "Động cơ vạn năng: LUÔN khởi động khi có tải hoặc đặt Speed Control = 3500 rpm (tránh vọt tốc).",
        "Động cơ tụ điện: kiểm tra cầu nối F3–CA khi khởi động bình thường.",
        "Tắt bộ Servo trước khi đổi đấu dây hoặc đảo cực cuộn phụ.",
      ],
      subExps: {
        univ_dc: {
          cadImg: "../assets/images/labs/lab03/lab03_fig08.png",
          cadCaption: "Hình 4.6 (3. SIGLE PHASE AC MACHINES.pdf) — Sơ đồ kết nối động cơ vạn năng với nguồn DC",
          reportTableTitle: "Bảng 4.2 Giá trị đo I(A) và M(N·m) động cơ vạn năng nguồn DC (n = 3500 → 2000 rpm)",
          steps: [
            "B1: Ghi thông số nhãn máy vào Bảng 4.1 (P, UDC, UAC, IDC, IAC, f, n).",
            "B2: Lắp mạch Hình 4.6 cấp nguồn DC 220 V, chọn Servo ở Speed Control = 3500 rpm.",
            "B3: Giảm tốc độ theo từng bậc 250 rpm: 3500, 3250, 3000, 2750, 2500, 2250, 2000 rpm.",
          ],
          analysisHint: "Với nguồn DC, không có điện kháng cảm ứng ωL trên cuộn phần ứng và kích từ → mô-men và tốc độ cao hơn hẳn nguồn AC ở cùng điện áp hiệu dụng 220 V. Đặc tính cơ mềm giống động cơ DC kích từ nối tiếp.",
        },
        univ_ac: {
          cadImg: "../assets/images/labs/lab03/lab03_fig08.png",
          cadCaption: "Hình 4.7 / 4.8 (3. SIGLE PHASE AC MACHINES.pdf) — Động cơ vạn năng nguồn AC 220 V & đảo chiều quay",
          reportTableTitle: "Bảng 4.3 Giá trị đo I(A) và M(N·m) động cơ vạn năng nguồn AC (n = 3500 → 2000 rpm)",
          steps: [
            "B1: Lắp mạch Hình 4.7 cấp nguồn AC 220 V / 50 Hz, đặt Speed Control = 3500 rpm.",
            "B2: Đo I(A), M(N·m) tại 3500 → 2000 rpm (Bảng 4.3) và so sánh với nguồn DC.",
            "B3: Đảo chiều quay bằng cách đảo cực phần ứng hoặc kích từ (Hình 4.8).",
          ],
          analysisHint: "Với nguồn AC, điện kháng X = ωL gây sụt áp phản kháng và làm giảm cosφ → mô-men cực đại khi cấp AC nhỏ hơn so với DC. Nếu đổi cực tính cả nguồn cấp AC cùng lúc thì chiều quay KHÔNG đổi!",
        },
        split: {
          cadImg: "../assets/images/labs/lab03/lab03_fig10.png",
          cadCaption: "Sơ đồ động cơ 1 pha dây quấn phụ điện trở (Split-Phase)",
          reportTableTitle: "Đặc tính cơ & khởi động động cơ 1 pha tách pha điện trở",
          steps: [
            "B1: Đấu cuộn chính và cuộn phụ điện trở song song nguồn AC 220 V.",
            "B2: Quan sát từ trường quay lệch pha tạo mô-men khởi động Tst > 0.",
            "B3: Đảo cực cuộn phụ để kiểm chứng đổi chiều quay.",
          ],
          analysisHint: "Dây quấn phụ có R lớn, X nhỏ giúp dòng phụ sớm pha hơn dòng chính một góc ~25–30° → sinh mô-men khởi động vừa đủ cho quạt/bơm nhỏ.",
        },
        cap: {
          cadImg: "../assets/images/labs/lab03/lab03_fig13.png",
          cadCaption: "Hình 4.11 / 4.12 (3. SIGLE PHASE AC MACHINES.pdf) — Động cơ 1 pha khởi động bằng tụ điện",
          reportTableTitle: "Bảng 4.7 Động cơ 1 pha khởi động tụ (n = 2980, 2950, 2930, 2900, 2870 rpm)",
          steps: [
            "B1: Ghi thông số nhãn máy Bảng 4.6 (Cstart, Cop, UN, IN, cosφ, n).",
            "B2: Lắp mạch Hình 4.11, Servo Speed Control, đo tại 2980, 2950, 2930, 2900, 2870 rpm.",
            "B3: Đảo cực cuộn phụ (Hình 4.12) để quan sát đảo chiều quay.",
            "B4: Thử bật ô 'Ngắt cầu nối F3–CA' để xem phản ứng khi mất tụ khởi động!",
          ],
          analysisHint: "Tụ điện tạo góc lệch pha ~90° giữa dòng cuộn chính và phụ → mô-men khởi động lớn. Khi ngắt cầu nối F3–CA (mất tụ khởi động), động cơ 1 pha chỉ còn từ trường đập mạch (Tst = 0) → KHÔNG tự khởi động được, rung ù và dòng tăng vọt!",
        },
      },
    },

    lab4: {
      title: "Bài TN 4 · Động cơ KĐB 3 pha (Phần 1)",
      reportFile: "4. THREE PHASE ASYNCHRONOUS MOTOR (PART 1).pdf",
      totalPoints: "50đ (Y–Δ: 10đ · Tải: 15đ · Tải động: 15đ · Bù Q: 10đ)",
      devices: "SO3636-7A · SO5127-1Z · Công tắc Y–Δ · Động cơ KĐB 3φ 0.3 kW · Tụ bù 1 μF / 2 μF",
      safetyChecks: [
        "Kiểm tra nhãn máy Bảng 3.1 (400 V Y / 230 V Δ) trước khi đóng điện.",
        "Chỉ chuyển Y → Δ khi đã hiểu rõ dòng khởi động Δ gấp 3 lần Y.",
        "Đảm bảo an toàn khi đấu tụ bù song song ngõ nguồn (xả tụ trước khi tháo dây).",
      ],
      subExps: {
        Y: {
          cadImg: "../assets/images/labs/lab04/lab04_fig05.png",
          cadCaption: "Hình 3.4a / 3.5 (Lab 4 PDF) — Sơ đồ nối dây động cơ KĐB 3 pha đấu Sao (Y)",
          reportTableTitle: "Bảng 5.2a Đặc tính tải khi nối hình Y: M = [0.0, 0.1, 0.3, 0.5, 0.7, 0.9] N·m",
          steps: [
            "B1: Ghi nhãn máy vào Bảng 3.1 (P2, UNY, UNΔ, INΔ, INY, f, cosφ, n).",
            "B2: Lắp mạch Hình 3.4a (đấu Y), đo Upha và Ipha rồi chuyển sang PC Mode.",
            "B3: Ghi đặc tính tải theo Bảng 5.2a (M = 0.0 → 0.9 N·m) và đồ thị M(n), s(n), P2(n), η(n), cosφ(n).",
            "B4: Mục 1.3: Chạy tải Flywheel ở tốc độ chuyển mạch 500 / 1000 / 1500 rpm và tải Calender L1 = 4, L1 = 8.",
            "B5: Mục 1.4: Thử tụ bù Q = 1 μF và 2 μF/pha để theo dõi S, P1, Q và cosφ.",
          ],
          analysisHint: "Khi đấu Sao (Y), điện áp mỗi cuộn dây giảm √3 lần → dòng khởi động Ist_Y = (1/3)Ist_Δ và mô-men khởi động Tst_Y = (1/3)Tst_Δ (rất nhẹ dòng lúc đề-pa). Bù tụ vừa phải (1 μF) nâng cosφ sát 1; bù quá lớn (2 μF lúc non tải) sẽ phát Q ngược lên lưới!",
        },
        D: {
          cadImg: "../assets/images/labs/lab04/lab04_fig07.png",
          cadCaption: "Hình 3.4b / 3.6 (Lab 4 PDF) — Sơ đồ nối dây động cơ KĐB 3 pha đấu Tam giác (Δ) & đảo chiều",
          reportTableTitle: "Bảng 5.2b Đặc tính tải khi nối hình Δ: M = [0.0, 0.5, 1.0, 1.5, 2.0, 2.5] N·m",
          steps: [
            "B1: Lắp mạch Hình 3.4b (đấu Δ), dùng công tắc đổi nối Y–Δ (Hình 3.5).",
            "B2: Ghi Bảng 5.2b (M = 0.0 → 2.5 N·m) và so sánh mô-men cực đại với đấu Y.",
            "B3: Đổi vị trí bất kỳ 2 trong 3 pha (Hình 3.6) để đảo chiều quay.",
          ],
          analysisHint: "Ở cùng điện áp dây, đấu Δ cho điện áp pha lớn hơn √3 lần nên mô-men & công suất gấp 3 lần đấu Y nhưng dòng khởi động cũng gấp 3 lần. Đổi chỗ bất kỳ 2 trong 3 pha nguồn sẽ đảo chiều từ trường quay → đảo chiều quay động cơ.",
        },
      },
    },

    lab5: {
      title: "Bài TN 5 · Động cơ KĐB 3 pha (Phần 2)",
      reportFile: "5. THREE PHASE ASYNCHRONOUS MOTOR (PART 2).pdf",
      totalPoints: "50đ (Dahlander: 20đ · 2 cuộn: 20đ · Mô phỏng lỗi: 10đ)",
      devices: "SO3636-7A · SO5127-1Z · Động cơ Dahlander Δ–YY · Động cơ 2 cuộn dây · Rotor dây quấn · Hộp lỗi 11 công tắc",
      safetyChecks: [
        "Ngắt nguồn hoàn toàn trước khi chuyển đổi dây đấu Dahlander Δ ↔ YY hoặc đo Ohmmeter hộp lỗi.",
        "Kiểm tra đúng thứ tự pha khi đảo chiều Dahlander (Hình 3.10) và 2 cuộn dây (Hình 3.12).",
        "Không cấp nguồn động lực khi đang đo điện trở cách điện (Bảng 5.10–5.12).",
      ],
      subExps: {
        dahlander: {
          cadImg: "../assets/images/labs/lab04/lab04_fig13.png",
          cadCaption: "Hình 3.9 (Lab 5 PDF) — Sơ đồ đổi nối Δ–YY động cơ KĐB mạch Dahlander",
          reportTableTitle: "Bảng 3.4a (Δ: 1400→1000 rpm) & 3.4b (YY: 2800→2000 rpm) · Bảng 3.4c / 5.4d",
          steps: [
            "B1: Ghi nhãn máy Dahlander vào Bảng 3.3 (Δ: 4 cực ~1500 rpm; YY: 2 cực ~3000 rpm).",
            "B2: Đo đặc tính tải Δ (Bảng 3.4a) và YY (Bảng 3.4b), sau đó đảo chiều theo Hình 3.10.",
            "B3: Chạy ActiveServo tải Pump/Fan (Bảng 3.4c) và tải Lifting Drive (Bảng 5.4d).",
          ],
          analysisHint: "Với tải Pump/Fan (M ∝ n²), khi chuyển Δ → YY (tốc độ gấp đôi), mô-men tăng ~4 lần và công suất tăng rất lớn. Với tải Lifting Drive (M ≈ const), P2 tăng ~gấp đôi khi tốc độ tăng gấp đôi!",
        },
        two_wind: {
          cadImg: "../assets/images/labs/lab04/lab04_fig20.png",
          cadCaption: "Hình 3.11 (Lab 5 PDF) — Sơ đồ điều khiển động cơ KĐB 2 cuộn dây phân biệt",
          reportTableTitle: "Bảng 3.6a (Cuộn 1: 1500→1350 rpm) & Bảng 3.6b (Cuộn 2: 2980→2850 rpm)",
          steps: [
            "B1: Ghi thông số định mức hai cuộn riêng biệt vào Bảng 3.5.",
            "B2: Vận hành cuộn tốc độ thấp (4 cực, Bảng 3.6a: 1500 → 1350 rpm) và cuộn tốc độ cao (2 cực, Bảng 3.6b: 2980 → 2850 rpm).",
            "B3: Không cấp nguồn đồng thời cho cả hai cuộn dây!",
          ],
          analysisHint: "Khác với Dahlander (tỷ lệ tốc độ bắt buộc 1:2 trên 1 cuộn dây), động cơ 2 cuộn dây riêng biệt có thể thiết kế các tỷ số cực tùy ý (4/6, 4/8...) nhưng kích thước lớn và giá thành cao hơn.",
        },
        wound: {
          cadImg: "../assets/images/labs/lab04/lab04_fig22.png",
          cadCaption: "Sơ đồ CAD thí nghiệm động cơ KĐB rotor dây quấn mắc biến trở phụ ngoài",
          reportTableTitle: "Đặc tính cơ rotor dây quấn khi thay đổi biến trở R_phụ (0 → 12 Ω)",
          steps: [
            "B1: Đấu biến trở 3 pha vào vành trượt rotor dây quấn (bắt đầu từ R_phụ lớn nhất khi khởi động).",
            "B2: Giảm dần R_phụ từng bước về 0 Ω khi động cơ tăng tốc đến ổn định.",
            "B3: So sánh đỉnh mô-men Tmax và hệ số trượt tới hạn smax giữa các đường cong.",
          ],
          analysisHint: "Tăng R_phụ trên mạch rotor GIỮ NGUYÊN mô-men cực đại Tmax nhưng đẩy smax dịch về phía s = 1 → tăng mạnh mô-men khởi động Tst đồng thời giảm dòng khởi động Ist.",
        },
        fault: {
          cadImg: "../assets/images/labs/lab04/lab04_fig15.png",
          cadCaption: "Mục 3 (Lab 5 PDF) — Mô phỏng 8 trường hợp lỗi cuộn dây & cách điện (Bảng 5.10–5.12)",
          reportTableTitle: "Bảng 5.10 (R cuộn dây) · Bảng 5.11 (Cách điện giữa cuộn) · Bảng 5.12 (Cách điện với vỏ PE)",
          steps: [
            "B1: Ngắt hẳn nguồn 3 pha, chuyển đồng hồ sang thang đo Điện trở (Ω / MΩ).",
            "B2: Lần lượt gạt 8 tổ hợp công tắc lỗi: 2, 5, 11, 1&4, 3&6, 4&5, 5&8, và Tất cả.",
            "B3: Ghi giá trị điện trở cuộn dây (U1-U2, V1-V2, W1-W2), cách điện pha–pha và pha–đất (PE).",
          ],
          analysisHint: "Đo ∞ (hở mạch) trong Bảng 5.10 → đứt cuộn dây. Đo điện trở thấp (<1 MΩ) trong Bảng 5.11 → chập/rò cách điện giữa hai pha. Đo điện trở thấp trong Bảng 5.12 → chạm vỏ/rò đất nguy hiểm giật điện!",
        },
      },
    },

    lab6: {
      title: "Bài TN 6 · Máy điện Đồng bộ 3 pha",
      reportFile: "6. THREE PHASE SYNCHRONOUS MACHINES.pdf",
      totalPoints: "50đ (ĐCĐB: 20đ · MFĐB: 10đ · Đánh giá: 20đ)",
      devices: "SO3636-7A · SO5127-1Z · Máy đồng bộ 3φ 0.3 kW · Bộ hòa đồng bộ 3 đèn + Đồng bộ kế",
      safetyChecks: [
        "Kiểm tra thang đo RMS (AC) và AVG (DC) trên SO5127-1Z; mời GV duyệt trước khi cấp nguồn.",
        "Hòa đồng bộ: CHỈ đóng cầu dao khi đủ 4 điều kiện (ΔU ≈ 0, Δf ≈ 0, đúng thứ tự pha, đèn tối / kim 12h).",
        "Nếu động cơ mất đồng bộ (Pull-out), ngắt nguồn ngay lập tức!",
      ],
      subExps: {
        vcurve: {
          cadImg: "../assets/images/labs/lab05/lab05_fig12.png",
          cadCaption: "Hình 6.10 / 6.11 (6. THREE PHASE SYNCHRONOUS MACHINES.pdf) — Động cơ đồng bộ & V-Curves",
          reportTableTitle: "Bảng 6.1a/b/c (Ikt=0.3/0.5/0.8 A) · Bảng 6.2 (cosφ) · Bảng 6.3a/b/c (V-Curve M=0.6/1.2/2 Nm)",
          steps: [
            "B1: Lắp mạch Hình 6.10, chế độ Torque Control, giữ Ikt = 0.3 / 0.5 / 0.8 A để lập Bảng 6.1.",
            "B2: Giữ M = const (0.1 / 0.5 / 1.0 N·m), thay Ikt = 0.3 → 0.95 A để ghi cosφ (Bảng 6.2).",
            "B3: Lập đường cong hình V: ghi I(Ikt) tại M = 0.6, 1.2, 2.0 N·m (Bảng 6.3).",
          ],
          analysisHint: "Tốc độ động cơ đồng bộ luôn KHÔNG ĐỔI (= 1500 rpm) cho tới khi mất đồng bộ. Điểm đáy chữ V có dòng Ia nhỏ nhất và cosφ = 1. Quá kích từ → máy phát Q bù lưới (leading PF); thiếu kích từ → máy nhận Q (lagging PF).",
        },
        gen: {
          cadImg: "../assets/images/labs/lab05/lab05_fig18.png",
          cadCaption: "Hình 6.12 / 6.13 (6. THREE PHASE SYNCHRONOUS MACHINES.pdf) — Máy phát đồng bộ 3 pha",
          reportTableTitle: "Bảng 6.4 (U2 theo Ikt) · Bảng 6.5 (U2 theo n, Ikt=0.8A) · Bảng 6.6 (R=1100..2000 Ω)",
          steps: [
            "B1: Lắp mạch Hình 6.12, chọn Speed Control = 1500 rpm, tăng Ikt = 0.2 → 0.95 A ghi U2 (Bảng 6.4).",
            "B2: Giữ Ikt = 0.8 A, thay n = 500, 750, 1000, 1250, 1500 rpm ghi U2 (Bảng 6.5).",
            "B3: Mắc tải theo Hình 6.13, thay R = 1100, 1200, 1300, 1500, 2000 Ω đo U2, I, S (Bảng 6.6).",
          ],
          analysisHint: "Suất điện động máy phát tỷ lệ thuận với n và Ikt (bão hòa ở Ikt cao). Khi giảm điện trở tải R (tăng dòng I), điện áp U2 giảm nhẹ và công suất biểu kiến S tăng dần.",
        },
        sync: {
          cadImg: "../assets/images/labs/lab05/lab05_fig18.png",
          cadCaption: "Hình 6.14 / 6.15 (6. THREE PHASE SYNCHRONOUS MACHINES.pdf) — Hòa đồng bộ 3 đèn & Cấp công suất",
          reportTableTitle: "Mục 3.1 Hòa lưới (4 điều kiện) · Bảng 6.7 Cấp công suất (M = −0.4 N·m, Ikt = 0.2..0.95 A)",
          steps: [
            "B1: Lắp mạch Hình 6.14 (kiểu đèn tối) hoặc Hình 6.15 (2 vôn kế, 2 tần số kế, đồng bộ kế).",
            "B2: Nếu 3 đèn sáng luân phiên → đảo 2 trong 3 pha phía máy phát (bật đúng thứ tự pha!).",
            "B3: Chỉnh Ug ≈ 400 V, fg ≈ 50 Hz; chờ cả 3 đèn tối hẳn (kim đồng bộ kế 12h) → ĐÓNG CẦU DAO.",
            "B4: Sau khi hòa lưới thành công, chuyển sang mục 3.2 (M = −0.4 N·m) và quét Bảng 6.7 (Ikt → P, Q, cosφ).",
          ],
          analysisHint: "Nếu đóng cầu dao khi sai điện áp, tần số, thứ tự pha hoặc góc lệch pha sẽ sinh dòng ngắn mạch cực lớn nguy hiểm cho người và máy (Rubric −2đ). Sau khi hòa, tăng kích từ Ikt phát Q (tính cảm/dung tùy góc nhìn nguồn–tải), giữ mô-men −0.4 N·m giữ P gần không đổi.",
        },
      },
    },

    lab7: {
      title: "Bài TN 7 · Khí cụ điện Bảo vệ Động cơ",
      reportFile: "7. APPARATUS.pdf",
      totalPoints: "50đ (CB: 20đ · Relay nhiệt: 15đ · Thermistor PTC: 15đ)",
      devices: "SO3636-7A (Timing Diagram 100 s, RMS) · CO3213-7X (CB / Rơ-le nhiệt / Thermistor PTC) · Flywheel",
      safetyChecks: [
        "Vào View → Timing diagram, bật thang đo RMS và thời gian đo = 100 s.",
        "Phần 3 (PTC): chọn Load/Inertia Wheel/Flywheel với mass = 400, Friction level = 20, step = 5 s.",
        "Chờ rơ-le nhiệt / PTC nguội bớt trước khi nhấn Reset chạy lại.",
      ],
      subExps: {
        cb: {
          cadImg: "../assets/images/labs/lab06/lab06_fig05.png",
          cadCaption: "Hình 5.1 / 5.2 (7. APPARATUS.pdf) — Sơ đồ bảo vệ động cơ bằng CB (20đ)",
          reportTableTitle: "Timing Diagram 100 s RMS — Đặc tính I(t), M(t), n(t) & Thời điểm cắt của CB",
          steps: [
            "B1: Lắp mạch theo Hình 5.1 (CO3213-7X nhánh CB).",
            "B2: Cài ActiveServo: Timing diagram, thêm kênh dòng điện RMS, thời gian đo 100 s.",
            "B3: Chạy mô phỏng với mức quá tải (1.5×–3×Ir) và ngắn mạch (≥6×Ir) để so sánh thời gian cắt.",
          ],
          analysisHint: "CB có 2 cơ cấu bảo vệ: móc nhiệt (cắt trễ ngược với thời gian khi quá tải) và móc điện từ (cắt tức thời <0.1 s khi dòng ngắn mạch I ≥ 6×Ir).",
        },
        ol: {
          cadImg: "../assets/images/labs/lab06/lab06_fig07.png",
          cadCaption: "Hình 5.3 / 5.4 (7. APPARATUS.pdf) — Sơ đồ bảo vệ quá tải bằng Rơ-le nhiệt (15đ)",
          reportTableTitle: "Timing Diagram 100 s RMS — Độ cong phiến lưỡng kim & thời gian mở 95–96",
          steps: [
            "B1: Lắp mạch theo Hình 5.3 qua phần tử đốt nóng rơ-le nhiệt (tiếp điểm 95–96 nối mạch cuộn hút contactor).",
            "B2: Cài đặc tính mô-men tải Hình 5.4, thời gian đo 100 s, bật RMS.",
            "B3: Quan sát nhiệt độ phiến lưỡng kim tăng dần theo I²t cho đến khi mở tiếp điểm 95–96.",
          ],
          analysisHint: "Rơ-le nhiệt có quán tính nhiệt lớn (chỉ bảo vệ quá tải kéo dài, KHÔNG cắt được ngắn mạch tức thời nên luôn phải phối hợp cùng CB hoặc cầu chì!).",
        },
        ptc: {
          cadImg: "../assets/images/labs/lab06/lab06_fig09.png",
          cadCaption: "Hình 5.5 / 5.6 (7. APPARATUS.pdf) — Sơ đồ bảo vệ động cơ bằng Thermistor PTC + Flywheel (15đ)",
          reportTableTitle: "Timing Diagram 100 s (bước 5 s) — Flywheel mass=400, Friction=20, T(°C) & R_PTC(Ω)",
          steps: [
            "B1: Lắp mạch Hình 5.5 đấu cảm biến PTC nhúng trong cuộn dây động cơ vào rơ-le bảo vệ nhiệt.",
            "B2: ActiveServo: Settings → Load → Inertia Wheel / Flywheel, đặt mass = 400, Friction level = 20.",
            "B3: Đặt thời gian đo = 100 s, tỷ lệ chia (step) = 5 s, kích hoạt RMS và nhấn Run.",
          ],
          analysisHint: "Tải bánh đà quán tính lớn kéo dài dòng khởi động → nhiệt độ cuộn dây tăng vọt. Khi T vượt ngưỡng ~110 °C, điện trở PTC tăng theo hàm mũ từ ~100 Ω lên >4000 Ω khiến rơ-le cắt bảo vệ chính xác nhiệt độ thực của cuộn dây (kể cả khi mất gió làm mát!).",
        },
      },
    },
  };
})();
