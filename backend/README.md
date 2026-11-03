# CPTStore backend

## Tài khoản khách hàng và nhân viên

Backend tự tạo bảng `TaiKhoan` khi lần đầu gọi API xác thực. Khách hàng có thể
tự đăng ký; tài khoản nhân viên không thể đăng ký từ giao diện.

Để cấp tài khoản nhân viên đầu tiên, cấu hình các biến môi trường sau trong
`backend/.env` rồi khởi động backend:

```env
SESSION_SECRET=replace-with-a-long-random-secret
INITIAL_STAFF_NAME=Store Manager
INITIAL_STAFF_EMAIL=manager@example.com
INITIAL_STAFF_PASSWORD=replace-with-a-strong-password
FRONTEND_URL=http://localhost:3000
```

Tài khoản nhân viên ban đầu chỉ được tạo nếu email đó chưa tồn tại. Mật khẩu
được lưu dưới dạng băm scrypt. Không dùng mật khẩu ví dụ hoặc secret mẫu trong
môi trường triển khai thực tế. `SESSION_SECRET` là bắt buộc trong production.

Các API đăng nhập trả phiên qua cookie `HttpOnly`; trình duyệt phải gửi request
đến backend với credentials. API thêm sản phẩm chỉ chấp nhận phiên nhân viên.

## Dữ liệu hãng và danh mục mẫu

Nếu database chưa có hãng hoặc danh mục để chọn khi tạo sản phẩm, chạy lệnh sau
trong thư mục `backend`:

```bash
npm run seed:catalog
```

Lệnh này thêm các hãng Dell, HP, ASUS, Lenovo, Apple, Acer, MSI và các danh mục
Ultrabook, Gaming, Doanh nhân cho từng hãng. Các mục đã tồn tại sẽ được giữ
nguyên; có thể chạy lại lệnh an toàn.
