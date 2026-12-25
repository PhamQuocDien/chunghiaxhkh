# CNXHKH UTE V4 — Dự án độc lập

Ứng dụng luyện tập và thi thử CNXHKH UTE V4 được tách riêng, không phụ thuộc `hanhtrinhmoi`.

## Trạng thái tích hợp

- Backend Node.js/Express, giao diện tài khoản và cấu hình Render đã được commit.
- Bộ dữ liệu offline gốc được đóng gói trong 28 mảnh `assets/v4.zip.b64.00` đến `assets/v4.zip.b64.27`.
- **Bước bắt buộc trước khi chạy:** giải nén gói `cnxhkh-ute-v4-standalone-project.zip` và chép thư mục `assets/` vào repository này. Hiện các mảnh archive chưa được đưa vào repository, vì vậy server sẽ chủ động dừng nếu thiếu chúng.
- ZIP gốc: 162.812 byte; SHA-256 `653f8d969faa94cb1efa7ff6a27262606b68f1318b87349501718403781c39ed`.

## Sao chép source hoàn chỉnh

Giải nén gói dự án độc lập; chép thư mục `assets/` cùng các file dự án vào thư mục gốc repo, giữ nguyên thư mục `.git`. Commit và push nhánh `main`.

## Tính năng

- Đăng ký và đăng nhập bằng email hoặc tên đăng nhập.
- Lưu tài khoản và tiến độ qua MongoDB Atlas: thống kê câu hỏi, câu sai, câu đánh dấu và lịch sử làm bài.
- Không đăng nhập vẫn luyện offline bằng `localStorage` như V4 gốc.
- Đăng xuất không xóa dữ liệu offline trên thiết bị.
- Mật khẩu băm PBKDF2-SHA512 với salt riêng; JWT thời hạn 14 ngày.

## Chạy local

```bash
npm install
cp .env.example .env
# Điền MONGODB_URI và JWT_SECRET trong .env
npm start
```

Mở `http://localhost:10000`. Health check: `/api/health`.

## Render

Kết nối repo private này trong Render → Account Settings → Git Deployment Credentials. Tạo Blueprint từ `render.yaml`, workspace riêng và vùng Singapore. Cấu hình `MONGODB_URI`, `MONGODB_DB=cnxhkh_ute_v4` và `JWT_SECRET`; không commit file `.env` hoặc bí mật lên GitHub.

Nếu archive bị thiếu hoặc sai SHA-256, server dừng thay vì phục vụ ngân hàng câu hỏi lỗi.
