<p align="left">
  <img src="assets/images/eiu_logo.png" alt="Logo Eastern International University (EIU)" height="76" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="assets/images/roy_logo.png" alt="Logo RoyEngineering" height="60" />
</p>

# EE 301 — Máy điện và Khí cụ điện (Electrical Machines and Apparatus)

> **📌 EIU — Tài liệu hỗ trợ học qua môn EE 301, tổng hợp từ tài liệu biên soạn của thầy Cao Thanh Việt** (Giảng viên tại **Eastern International University — Trường Đại học Quốc tế Miền Đông**).

🌐 **Đọc trực tuyến (GitHub Pages):** https://royengineer.github.io/EE301-Electrical-Machines-Ebook/

Hệ thống **HTML Ebook tương tác chạy 100% offline**, biên soạn theo đúng định dạng trình đọc của `DataGame` từ toàn bộ bài giảng PDF, tài liệu tham khảo thí nghiệm `.docx`, mẫu báo cáo `.pdf` và `Rubric (1).pdf` của môn học **EE 301**.

Toàn bộ hình minh họa lý thuyết đã được **gõ lại sạch đẹp kèm 29 sơ đồ vector SVG sắc nét** (không dùng ảnh chụp slide bị mờ). Riêng phần thí nghiệm giữ nguyên các sơ đồ mạch CAD rõ nét trích xuất trực tiếp từ file `.docx` gốc.

## Cách đọc offline trên máy
Mở trực tiếp **`index.html`** bằng trình duyệt bất kỳ — không cần Internet hay server. Hệ thống được **tách riêng 2 không gian rõ ràng**:
- 📚 **Phòng Lý thuyết (`chapters/ly_thuyet.html`):** 15 bài học (Mở đầu, 7 chương lý thuyết với 29 sơ đồ SVG, **10 mô phỏng tương tác vật lý trực quan nhúng ngay trong bài giảng**, đủ ví dụ & bài tập có lời giải chi tiết, 4 phụ lục ôn thi với 18 bài tập), Trắc nghiệm 120 câu, Bảng công thức KaTeX & Từ điển 177 thuật ngữ.
- 🔬 **Phòng Lab (`chapters/phong_lab.html` + `chapters/vlab.html`):** Lab 0 (9 thiết bị 0.3 kW & ActiveServo), cẩm nang đủ 7 bài thí nghiệm với sơ đồ CAD gốc, và Phòng Lab ảo tương tác 100% offline bám sát 7 file PDF báo cáo EIU.

## Lộ trình 6 chặng (23 bài học — đủ 7 bài Lab riêng biệt)
- **Chặng 0 · Tổng quan & Thiết bị Lab 0** *(🟢 Cơ bản)*: Cấu trúc môn học, Rubric 100 điểm, 9 thiết bị 0.3 kW & phần mềm ActiveServo (`mo_dau.html`, `lab00_thiet_bi.html`).
- **Chặng 1 · Nền tảng Điện từ & Máy biến áp** *(🟢 Cơ bản / 🟡 Trung bình)*: Chương 1 (`c01.html`), Chương 2A (`c02a.html`), Chương 2B (`c02b.html`) — đủ ví dụ slide & trọn bộ Assignment #2 có lời giải chi tiết.
- **Chặng 2 · Máy điện Một chiều & KĐB 3 pha** *(🟡 Trung bình)*: Chương 3A (`c03a.html`), Chương 3B (`c03b.html`), Chương 4A (`c04a.html`), Chương 4B (`c04b.html`) — đủ toàn bộ bài toán mẫu Thevenin/Kloss/mạch tương đương có lời giải chi tiết.
- **Chặng 3 · Đồng bộ, Động cơ 1 pha & Khí cụ điện** *(🟡 Trung bình / 🟢 Cơ bản)*: Chương 5 (`c05.html` — đủ Ex 5.1, 6-2, 6-3), Chương 6 (`c06.html`), Chương 7 (`c07.html`).
- **Chặng 4 · Cẩm nang đủ 7 Bài Thí nghiệm Thực hành** *(🔵 Thực hành Lab)*:
  - Lab 1: Máy biến áp (`lab01_mba.html`)
  - Lab 2: Máy điện DC (`lab02_dc.html`)
  - Lab 3: Động cơ AC 1 pha (`lab03_1pha.html`)
  - Lab 4: Động cơ KĐB 3 pha — Phần 1 (`lab04_kdb1.html` — kèm đáp án 6 câu ôn tập)
  - Lab 5: Động cơ KĐB 3 pha — Phần 2 (`lab05_kdb2.html` — Dahlander, 2 cuộn dây, mô phỏng lỗi & đáp án 2 câu ôn tập)
  - Lab 6: Máy điện Đồng bộ 3 pha (`lab06_db.html`)
  - Lab 7: Khí cụ điện Bảo vệ Động cơ (`lab07_khicu.html` — đủ cả CB, Rơ-le nhiệt & Thermistor PTC)
- **Chặng 5 · Kho tra cứu nhanh, Bài tập Ôn thi & Phụ lục** *(📖 Tra cứu)*: Hệ thống công thức (`plA_congthuc.html`), **18 bài tập ôn thi có lời giải từng bước & nút ẩn/hiện đáp án** (`plB_baitap.html`), Bảng so sánh & checklist an toàn (`plC_sosanh.html`), Thuật ngữ (`plD_thuatngu.html`).

## 5 công cụ tương tác & Tệp xuất bản
- 🖍 **Highlight 4 màu & Ghi chú trực tiếp trên văn bản:** bôi đen đoạn chữ bất kỳ để tô màu (Vàng / Xanh lá / Xanh dương / Hồng), gắn ghi chú, xem & nhảy nhanh trong Drawer (`🖍`), xuất/nhập cùng file `.json`.
- 🔬 **Phòng Lab ảo v3 — đủ 7 bài thí nghiệm (Lucas-Nülle 0.3 kW / ActiveServo, 100% offline):** `chapters/vlab.html` (mã sản phẩm thật `SO/SE/CO`, di chuột/chuột phải xem giải thích thiết bị & chốt cắm, hướng dẫn từng bước, tối ưu cảm ứng + 4 bước: ① Đấu dây tương tác & Preset nhãn máy · ② Vận hành & ActiveServo đa kênh · ③ 38 câu hỏi đánh giá · ④ Phiếu Báo Cáo EIU In / Lưu PDF & xuất CSV)
- 🧭 **Lộ trình & 8 nhóm công thức KaTeX offline:** `chapters/roadmap.html`
- 📝 **Trắc nghiệm 120 câu (8 chủ đề, 15 câu/chủ đề):** `chapters/quiz.html` (Thi thử 32 câu, ôn theo chủ đề, làm lại câu sai, xem toàn bộ đáp án)
- 🔍 **Tìm kiếm toàn văn (có dấu / không dấu):** `chapters/search.html`
- 📖 **Từ điển thuật ngữ Anh–Việt (177 thuật ngữ):** `chapters/glossary.html`
- 📱 **EPUB 3:** `EE301_May_Dien_va_Khi_Cu_Dien.epub`
- 📥 **Từ vựng Anki (UTF-8 BOM):** `EE301_Glossary_Anki.csv`
- 📂 **Tài liệu gốc:** Toàn bộ 8 PDF bài giảng, 2 file `.zip` gốc, 6 file `.docx` (`tai_lieu/references/`) và 9 file `.pdf` báo cáo/Rubric (`tai_lieu/reports_rubric/`) được liên kết đầy đủ ở mục Tải xuống trên `index.html`.
