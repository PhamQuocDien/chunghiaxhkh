# CNXHKH UTE V4 — Dự án độc lập

Ứng dụng luyện tập và thi thử CNXHKH UTE V4 được tách thành một dự án riêng, không phụ thuộc `hanhtrinhmoi`.

## Phần V4 gốc

- Ngân hàng gốc: 1.000 câu, 7 chương, 20 Level câu hỏi và 10 Level đề.
- Toàn bộ ZIP nguồn V4 được lưu trong `assets/v4.zip.b64.*`; máy chủ ghép các phần, xác minh SHA-256 rồi mới giải nén.
- Ứng dụng tiếp tục lưu tiến độ trong `localStorage` và vẫn luyện offline sau khi tải trang.

## Tài khoản và đồng bộ

- Đăng ký, đăng nhập bằng email hoặc tên đăng nhập.
- Đồng bộ tiến độ, thống kê từng câu, câu sai, câu đánh dấu và lịch sử làm bài lên MongoDB Atlas.
- Không đăng nhập vẫn sử dụng đầy đủ chế độ offline. Đăng xuất không xóa dữ liệu trên thiết bị.
- Mật khẩu được băm PBKDF2-SHA512 với salt riêng; API dùng JWT có thời hạn.

## Chạy local

```bash
npm install
cp .env.example .env
# Điền MONGODB_URI và JWT_SECRET vào .env
npm start
```

Mở `http://localhost:10000`.

## Cấu hình Render

Biến môi trường bắt buộc: `MONGODB_URI`, `JWT_SECRET`. Cơ sở dữ liệu mặc định: `cnxhkh_ute_v4`. Health check: `/api/health`.

## Kiểm tra

```bash
npm run check
```

Nếu archive gốc bị thiếu hoặc sai SHA-256, server sẽ dừng thay vì phục vụ bộ câu hỏi bị hỏng.
