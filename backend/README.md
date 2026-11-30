# CPTStore backend

## Tài khoản khách hàng và nhân viên

Backend tự tạo bảng `TaiKhoan` khi lần đầu gọi API xác thực. Khách hàng có thể
tự đăng ký; tài khoản nhân viên không thể đăng ký từ giao diện. Nhân viên có
cấp quyền `quan_ly` hoặc `nhan_vien`; chỉ quản lý mới xem được báo cáo thống kê
và quản lý tài khoản nhân viên.

Để cấp tài khoản nhân viên đầu tiên, cấu hình các biến môi trường sau trong
`backend/.env` rồi khởi động backend:

```env
SESSION_SECRET=replace-with-a-long-random-secret
INITIAL_STAFF_NAME=Store Manager
INITIAL_STAFF_EMAIL=manager@example.com
INITIAL_STAFF_PASSWORD=replace-with-a-strong-password
FRONTEND_URL=http://localhost:3000
```

Tài khoản ban đầu được tạo với cấp quyền quản lý nếu email đó chưa tồn tại;
nếu tài khoản nhân viên cùng email đã có, tài khoản sẽ được nâng cấp thành quản
lý. Khi cập nhật cơ sở dữ liệu cũ lần đầu, tài khoản nhân viên được tạo sớm nhất
sẽ được nâng cấp thành quản lý nếu chưa cấu hình `INITIAL_STAFF_EMAIL`. Quản lý
có thể gán cấp quyền cho tài khoản nhân viên tại trang quản lý nhân viên. Mật
khẩu được lưu dưới dạng băm scrypt. Không dùng mật khẩu ví dụ hoặc secret mẫu
trong môi trường triển khai thực tế. `SESSION_SECRET` là bắt buộc trong
production.

Các API đăng nhập trả phiên qua cookie `HttpOnly`; trình duyệt phải gửi request
đến backend với credentials. API thêm sản phẩm chỉ chấp nhận phiên nhân viên.
Khách hàng và nhân viên dùng chung form đăng nhập tại `/login`; API
`POST /api/auth/login` tự nhận diện khách hàng bằng email/số điện thoại và nhân
viên bằng email/mã tài khoản. Sau khi đăng nhập, giao diện chuyển tài khoản đến
trang phù hợp với vai trò và cấp quyền.

## Tài khoản khách hàng

Các API dưới đây yêu cầu khách hàng đăng nhập. Bảng `DiaChiKhachHang` và
`SanPhamYeuThich` được tạo tự động khi gọi API lần đầu.

- `GET /api/customer/addresses`: lấy sổ địa chỉ.
- `POST /api/customer/addresses` với `recipientName`, `phone`, `address` và
  `isDefault`: thêm địa chỉ giao hàng.
- `PATCH /api/customer/addresses/:addressId`: cập nhật địa chỉ.
- `DELETE /api/customer/addresses/:addressId`: xóa địa chỉ.
- `GET /api/customer/favorites`: lấy danh sách sản phẩm yêu thích.
- `GET /api/customer/favorites/:productId`: kiểm tra trạng thái yêu thích.
- `POST /api/customer/favorites` với `{ "MaSP": 1 }`: lưu sản phẩm yêu thích.
- `DELETE /api/customer/favorites/:productId`: bỏ lưu sản phẩm yêu thích.
- `POST /api/customer/password` với `currentPassword`, `newPassword` và
  `confirmPassword`: đổi mật khẩu; mật khẩu mới phải dài từ 8 đến 128 ký tự.

Lịch sử đơn hàng chưa có API vì luồng đặt hàng và bảng đơn hàng chưa được triển
khai.

## Giỏ hàng

Giỏ hàng yêu cầu khách hàng đăng nhập. API dùng `TaiKhoan.Email` để liên kết
tài khoản với `KhachHang.Email`, sau đó đọc và cập nhật `GioHang` cùng
`ChiTietGioHang`. Khi đăng ký khách hàng mới, backend tạo đồng thời hồ sơ ở cả
hai bảng trong cùng transaction.

- `GET /api/cart`: đọc giỏ hàng hiện tại.
- `POST /api/cart/items` với `{ "MaSP": 1, "SoLuong": 1 }`: thêm sản phẩm.
- `PATCH /api/cart/items/:productId` với `{ "SoLuong": 2 }`: cập nhật số lượng.
- `DELETE /api/cart/items/:productId`: xóa một sản phẩm.
- `DELETE /api/cart`: xóa toàn bộ sản phẩm.

Số lượng được kiểm tra với tồn kho hiện tại trong MySQL.

## Đánh giá sản phẩm

Đánh giá sử dụng bảng `DanhGiaSanPham` hiện có (`MaSP`, `MaTK`, `SoSao`,
`NoiDung`, `NgayTao`, `NgayCapNhat`) và nối tên khách hàng từ bảng `TaiKhoan`.
Danh sách, số lượng và điểm trung bình được lọc riêng theo từng sản phẩm. Khách
hàng đăng nhập có thể gửi và cập nhật đánh giá của mình cho từng sản phẩm.

## Phiếu nhập kho

Trang quản trị lập phiếu nhập trên các bảng `phieunhapkho` và
`chitietphieunhap` hiện có. Mỗi chi tiết lưu số lượng và đơn giá thực tế của
lần nhập; việc tạo phiếu và cộng tồn kho được thực hiện trong cùng transaction.
`SanPham.GiaNhap` được cập nhật bằng đơn giá của lần nhập mới nhất, còn đơn giá
gốc từng phiếu vẫn được giữ nguyên trong chi tiết phiếu.

API nhân viên:

- `GET /api/purchases/suppliers`: danh sách nhà cung cấp.
- `POST /api/purchases/suppliers` với `TenNCC`, `SDT` và `DiaChi`: thêm nhà
  cung cấp.
- `PUT /api/purchases/suppliers/:id` với `TenNCC`, `SDT` và `DiaChi`: sửa nhà
  cung cấp.
- `DELETE /api/purchases/suppliers/:id`: xóa nhà cung cấp chưa được dùng trong
  phiếu nhập; nhà cung cấp đã có phiếu không thể xóa để giữ lịch sử.
- `GET /api/purchases`: 100 phiếu nhập gần nhất.
- `GET /api/purchases/:id`: chi tiết một phiếu nhập.
- `POST /api/purchases` với `MaNCC`, `GhiChu` và `items` gồm `MaSP`,
  `SoLuong`, `GiaNhap`: tạo phiếu nhập.

Các API yêu cầu tài khoản nhân viên. Nếu chưa có hồ sơ nhân viên trùng email
trong bảng `NhanVien`, hồ sơ kho được tạo từ tài khoản đang đăng nhập để lưu
người lập phiếu.

## Nội dung footer

Footer cửa hàng được lưu trong bảng `CauHinhFooter`, tự khởi tạo cấu hình mặc
định khi API được gọi lần đầu. `GET /api/footer` cung cấp nội dung công khai;
`PUT /api/footer` cập nhật nội dung và danh sách liên kết, yêu cầu tài khoản
nhân viên. Đường dẫn liên kết chấp nhận URL nội bộ, HTTP(S), `mailto:` và `tel:`.

## Dữ liệu hãng và danh mục mẫu

Nếu database chưa có hãng hoặc danh mục để chọn khi tạo sản phẩm, chạy lệnh sau
trong thư mục `backend`:

```bash
npm run seed:catalog
```

Lệnh này thêm các hãng Dell, HP, ASUS, Lenovo, Apple, Acer, MSI và các danh mục
Ultrabook, Gaming, Doanh nhân cho từng hãng. Các mục đã tồn tại sẽ được giữ
nguyên; có thể chạy lại lệnh an toàn.

Nhân viên đăng nhập có thể thêm, sửa và xóa hãng/danh mục ngay trong trang quản
lý sản phẩm. Khi thêm hãng từ giao diện, hệ thống vẫn tạo kèm ba danh mục mẫu
Ultrabook, Gaming và Doanh nhân. Hãng không thể xóa nếu còn sản phẩm; danh mục
cũng không thể xóa hoặc chuyển sang hãng khác khi đang được sản phẩm sử dụng.

## Lưu ảnh sản phẩm trong MySQL

Ảnh tải từ trang quản lý được lưu dạng nhị phân trong bảng `HinhAnh`; ảnh cũ
dùng đường dẫn vẫn được hỗ trợ. Trước khi tải ảnh mới, chạy migration một lần
trong thư mục `backend`:

```bash
npm run migrate:product-images
```

Migration chỉ thêm hai cột nullable `DuLieuAnh` (`LONGBLOB`) và `LoaiMime` vào
bảng `HinhAnh`, giữ nguyên các cột và ảnh hiện có. Ảnh JPEG, PNG, WebP tối đa
5 MB mỗi ảnh; tối đa 8 ảnh tải từ thiết bị cho mỗi sản phẩm.

Trong quản lý sản phẩm, mỗi màu có thể chọn ảnh đại diện từ thư viện ảnh chung
của sản phẩm. Ảnh không được tải riêng theo màu. Có thể kéo thả ảnh để sắp xếp;
ảnh đầu tiên được dùng làm ảnh chính. Cột `ThuTuAnh` được thêm tự động khi API
lần đầu đọc hoặc ghi danh sách ảnh.

## Báo cáo thống kê cửa hàng

Trang tổng quan quản trị sử dụng `GET /api/reports/store` (yêu cầu nhân viên),
nhận `startDate`, `endDate` theo định dạng `YYYY-MM-DD` và `groupBy` là `day`,
`month` hoặc `year`. Báo cáo gồm doanh thu theo khoảng thời gian, hãng và sản
phẩm; số đơn, trạng thái đơn, khách hàng, tồn kho và lợi nhuận ước tính.

Do chi tiết đơn hiện chưa lưu giá vốn tại thời điểm bán, lợi nhuận được ước tính
từ giá bán trong đơn trừ `SanPham.GiaNhap` hiện tại; số liệu lịch sử có thể thay
đổi nếu giá nhập sản phẩm được cập nhật.
