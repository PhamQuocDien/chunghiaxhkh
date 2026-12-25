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
- Phân tích kết quả theo chủ đề, chương và Level; gợi ý ôn trọng tâm theo câu sai/chưa vững.
- Khôi phục lượt luyện tập dở trên thiết bị; bài thi trực tuyến dùng phiên máy chủ.
- Các vòng hiệu đính thủ công được theo dõi riêng; câu mơ hồ hoặc thiếu trang nguồn được đưa vào hàng đợi xác minh.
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
