# Tính GPA HaUI

Web app tĩnh tính GPA theo học kỳ, CPA tích lũy và mục tiêu CPA cho sinh viên Trường Đại học Công nghiệp Hà Nội (HaUI). Chạy hoàn toàn trên trình duyệt, dữ liệu lưu cục bộ bằng `localStorage`, không gửi lên máy chủ.

## Tính năng
- **Nhập tay** hoặc **dán (paste) bảng điểm** copy trực tiếp từ `sv.haui.edu.vn` có bước xem trước & chỉnh ánh xạ cột.
- **Thang điểm HaUI mặc định (`7.7 / 6.2 / 4.7`)**, có sẵn preset **Thông tư 08 (`8.0 / 6.5 / 5.0`)** và cho phép tự chỉnh ngưỡng trong mục *Thang điểm*.
- **Ưu tiên giữ `Điểm chữ` gốc** khi bảng điểm dán vào có cả `Điểm 10` và `Điểm chữ`.
- **Học lại / cải thiện:** mặc định **lấy lần học gần nhất** (khớp `sv.haui.edu.vn`), có tùy chọn chuyển sang **lấy điểm cao nhất**.
- **Môn loại trừ tự động:** tự bỏ chọn *Tính GPA* cho các học phần Tiếng Anh (`FL*`) và GDQP-AN (`DC*`, `QP*`), vẫn cho phép bật/tắt thủ công từng môn.
- **Tính điểm mục tiêu (Target CPA):** tính mức điểm trung bình hệ 4 tối thiểu cần đạt trong số tín chỉ còn lại để đạt Khá / Giỏi / Xuất sắc.
- **Trang hướng dẫn sử dụng** tích hợp ngay trong app.

## Chạy ở máy cá nhân

```bash
npm install
npm run dev
```

## Kiểm tra & build

```bash
npm test
npm run lint
npm run build
```

## Công nghệ
- React + TypeScript + Vite
- Tailwind CSS
- Lucide Icons
- Vitest
