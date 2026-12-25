# CNXHKH UTE V4 — Ứng dụng độc lập

Dự án triển khai độc lập bộ luyện tập **CNXHKH UTE Offline V4**. Không phụ thuộc và không chỉnh sửa repository `hanhtrinhmoi`.

## Nội dung V4

- Thư mục `assets/` chứa đầy đủ 57 mảnh mã hóa của ZIP V4 gốc, từ `v4.zip.b64.00` đến `v4.zip.b64.27`.
- Máy chủ ghép các mảnh theo thứ tự, giải mã ZIP và xác minh SHA-256 trước khi khởi động.
- SHA-256 ZIP gốc: `653f8d969faa94cb1efa7ff6a27262606b68f1318b87349501718403781c39ed`.
- Sáu tệp gốc được giữ nguyên: `index.html`, `questions.js`, `START.bat`, `README.txt`, `bank-manifest.json`, `validation-report.json`.
- Nội dung câu hỏi và dữ liệu gốc V4 không bị sửa đổi.

## Tính năng nền tảng

- Đăng ký và đăng nhập bằng email hoặc tên đăng nhập.
- Lưu tài khoản và đồng bộ tiến độ học qua MongoDB Atlas.
- Đồng bộ lịch sử làm bài, câu sai, câu đánh dấu, thống kê câu hỏi và tiến độ.
- Không đăng nhập vẫn sử dụng đầy đủ chế độ offline; dữ liệu trên thiết bị không bị xóa khi đăng xuất.
- Mật khẩu được băm PBKDF2-SHA512 với salt riêng; phiên đăng nhập JWT có thời hạn 14 ngày.

## Chạy local

Yêu cầu Node.js 20 trở lên và MongoDB.

```bash
npm install
cp .env.example .env
# Điền MONGODB_URI và JWT_SECRET trong .env
npm run check
npm start
```

Mở `http://localhost:10000`. Health check: `/api/health`. Tải bộ V4 nguyên bản: `/downloads/CNXHKH_UTE_Offline_V4.zip`.

## Triển khai Render

Blueprint `render.yaml` tạo dịch vụ Node.js ở Singapore trên gói Free. Cấu hình biến môi trường `MONGODB_URI`, `MONGODB_DB=cnxhkh_ute_v4` và `JWT_SECRET` trong Render. Không đưa file `.env` hoặc thông tin bí mật vào GitHub.

Nếu thiếu một mảnh archive, sai thứ tự hoặc SHA-256 không khớp, máy chủ sẽ dừng khởi động thay vì phục vụ bộ câu hỏi không đầy đủ.

## Quản trị ngân hàng và thi thử trực tuyến

- Sau khi đăng nhập tại trang chính, mở `/admin` để xem tổng quan ngân hàng, lọc câu hỏi theo chương/Level/trạng thái, sửa hoặc thêm câu, nhập/xuất JSON/CSV, quét trùng câu dẫn và duyệt câu đã chọn.
- Câu hỏi được đưa vào MongoDB một lần từ gói V4 đã xác minh SHA-256. Khi khởi động lại, ngân hàng đã có sẽ được giữ nguyên, không tự ghi đè các chỉnh sửa của Admin.
- 1.000 câu V4 ban đầu mang trạng thái `automated-validation-passed`. Đây là kết quả kiểm tra cấu trúc tự động, không phải xác nhận duyệt thủ công. Admin cần đọc và duyệt câu hỏi sang trạng thái `approved`; chỉ câu đã duyệt mới được lấy vào bài thi trực tuyến.
- Để thiết lập Admin đầu tiên, đăng ký/đăng nhập tài khoản rồi đặt biến môi trường `ADMIN_SETUP_TOKEN` có tối thiểu 32 ký tự trên Render. Mở `/admin`, nhập mã thiết lập một lần. Cơ sở dữ liệu có unique partial index để ngăn tạo hai Admin.
- Mở `/thi-thu-online` để làm đề 40 câu/50 phút. Đáp án không được trả xuống trình duyệt khi đang thi; máy chủ lưu đáp án đúng, nhận câu trả lời, tự nộp khi hết giờ và tính điểm. Mỗi đề áp dụng ma trận Level 1–10 theo phương pháp phần dư lớn nhất.
- Các API quản trị yêu cầu JWT hợp lệ và role Admin; bài thi được gắn với tài khoản tạo đề. Người dùng không thể đọc hoặc thay đổi đề của tài khoản khác.

### Vận hành Admin

1. Cấu hình `MONGODB_URI`, `JWT_SECRET` và `ADMIN_SETUP_TOKEN` trên Render.
2. Đăng ký tài khoản người quản trị, rồi dùng mã thiết lập một lần tại `/admin`.
3. Kiểm duyệt ngân hàng. Có thể lọc theo chương/Level và duyệt từng nhóm đã đọc.
4. Chỉ sau khi câu hỏi được chuyển sang `approved`, chúng mới xuất hiện trong kho đề online.

### API mới

- `GET /api/admin/overview`, `GET /api/admin/questions`, `POST/PUT/DELETE /api/admin/questions`, `POST /api/admin/questions/import`, `GET /api/admin/questions/export`, `POST /api/admin/questions/bulk-review`.
- `POST /api/exams`, `GET /api/exams/:id`, `PUT /api/exams/:id/answers`, `POST /api/exams/:id/submit`.

