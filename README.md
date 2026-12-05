# Computer Shop

Computer Shop là website thương mại điện tử chuyên kinh doanh máy tính và phụ kiện, được xây dựng theo mô hình full-stack với frontend Next.js và backend Express. Hệ thống hỗ trợ khách hàng mua sắm, nhân viên vận hành cửa hàng và quản lý theo dõi hoạt động kinh doanh.

## Tính năng chính

### Khách hàng

- Đăng ký, đăng nhập, đổi mật khẩu và quản lý thông tin tài khoản.
- Xem danh sách sản phẩm, tìm kiếm, lọc theo hãng/danh mục và xem chi tiết sản phẩm.
- Quản lý giỏ hàng, địa chỉ giao hàng và danh sách sản phẩm yêu thích.
- Đặt hàng, theo dõi trạng thái đơn hàng và hủy đơn khi được phép.
- Thanh toán qua PayOS, xem mã QR và nhận trạng thái thanh toán.
- Gửi đánh giá, điểm sao và nội dung nhận xét cho sản phẩm.

### Nhân viên

- Quản lý danh mục, hãng, sản phẩm, tồn kho và hình ảnh sản phẩm.
- Quản lý đơn hàng, cập nhật trạng thái, tạo vận đơn và theo dõi GHN.
- Lập phiếu nhập kho, quản lý nhà cung cấp và cập nhật giá nhập.
- Quản lý tài khoản khách hàng và tài khoản nhân viên.
- Cập nhật nội dung footer của cửa hàng.

### Quản lý

- Xem báo cáo doanh thu theo ngày, tháng hoặc năm.
- Theo dõi số đơn, trạng thái đơn, doanh thu, lợi nhuận và tồn kho.
- Phân tích hiệu quả theo hãng và sản phẩm.
- Phân quyền tài khoản nhân viên.

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Cơ sở dữ liệu | MySQL, mysql2 |
| Xác thực | Session cookie, HttpOnly cookie |
| Thanh toán | PayOS |
| Vận chuyển | Giao Hàng Nhanh (GHN) |
| Upload ảnh | Multer, lưu BLOB trong MySQL |

## Cấu trúc dự án

```text
computer-shop/
├── backend/
│   ├── config/       # Kết nối MySQL
│   ├── controllers/  # Logic xử lý request
│   ├── middleware/   # Xác thực và upload ảnh
│   ├── models/       # Truy vấn và thao tác dữ liệu
│   ├── routes/       # Các endpoint REST API
│   ├── scripts/      # Migration và seed dữ liệu
│   ├── uploads/      # Dữ liệu upload cục bộ
│   └── utils/        # Auth, GHN và PayOS
├── frontend/
│   ├── app/          # Route và layout Next.js App Router
│   ├── components/   # Component theo auth, layout và sản phẩm
│   ├── public/       # Ảnh và tài nguyên tĩnh
│   └── services/     # API client gọi backend
└── ngrok/            # Công cụ tunnel cho môi trường phát triển
```

## Yêu cầu môi trường

- Node.js 20 trở lên.
- MySQL 8 trở lên hoặc MariaDB tương thích.
- Tài khoản PayOS khi cần thử thanh toán.
- Tài khoản GHN khi cần tạo vận đơn.

## Cấu hình backend

Tạo file `backend/.env`:

```env
PORT=5000
FRONTEND_URL=http://localhost:3000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=computer_shop
DB_PORT=3306

SESSION_SECRET=your-long-random-secret
NODE_ENV=development

INITIAL_STAFF_NAME=Store Manager
INITIAL_STAFF_EMAIL=manager@example.com
INITIAL_STAFF_PASSWORD=replace-with-a-strong-password

PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
BACKEND_PUBLIC_URL=http://localhost:5000

GHN_API_URL=https://dev-online-gateway.ghn.vn/shiip/public-api
GHN_TOKEN=
GHN_SHOP_ID=
GHN_FROM_DISTRICT_ID=
GHN_FROM_WARD_CODE=
```

Frontend đọc biến `NEXT_PUBLIC_API_URL` để xác định địa chỉ backend. Nếu không đặt, mặc định là `http://localhost:5000`.

## Chạy dự án

Cài dependency cho backend:

```powershell
cd backend
npm install
npm run dev
```

Cài dependency cho frontend ở terminal khác:

```powershell
cd frontend
npm install
npm run dev
```

Sau khi chạy:

- Website: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Kiểm tra backend: `http://localhost:5000/api/test-db`

## Khởi tạo dữ liệu

Seed hãng và danh mục mẫu:

```powershell
cd backend
npm run seed:catalog
```

Chạy migration lưu ảnh sản phẩm dưới dạng BLOB:

```powershell
cd backend
npm run migrate:product-images
```

Nên cấu hình tài khoản quản lý ban đầu trong `backend/.env` trước lần khởi động đầu tiên hoặc lần gọi API xác thực đầu tiên.

## Kiểm tra

Frontend:

```powershell
cd frontend
npm run lint
npm run build
```

Backend:

```powershell
cd backend
npm start
```
