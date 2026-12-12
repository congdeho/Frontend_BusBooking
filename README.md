# BusBooking Frontend

Ứng dụng React, Vite và Tailwind CSS cho khách đặt vé xe. Khách có thể tìm chuyến, chọn ghế, thanh toán và xem lịch sử đặt vé. Ứng dụng dùng REST API và WebSocket của Spring Boot.

## Cài đặt và chạy

Cần Node.js 22.12+ và npm. Khởi động API, MySQL và nạp bộ SQL theo [README Backend_BusBooking](https://github.com/congdeho/Backend_BusBooking/tree/main#ch%E1%BA%A1y-backend-v%C3%A0-n%E1%BA%A1p-d%E1%BB%AF-li%E1%BB%87u-test).

```bash
git clone -b main https://github.com/congdeho/Frontend_BusBooking.git
cd Frontend_BusBooking
npm ci
cp .env.example .env.local
npm run dev
```

Mở [localhost:3000/login](http://localhost:3000/login). Tài khoản khách demo là `lan.anh@example.com` / `demo1234`. Tìm tuyến TP.HCM → Đà Lạt hoặc mở [Vé của tôi](http://localhost:3000/my-bookings) để kiểm tra đơn đã thanh toán `DEMO-BK-001`.

Trang quản trị đầy đủ dùng chung database và nằm trong [admin-web của backend](https://github.com/congdeho/Backend_BusBooking/tree/main/admin-web). Chạy trang đó ở cổng 5173 và đăng nhập bằng `admin@busbooking.local` / `admin123`.

## Biến môi trường

Khi chạy local, giữ `VITE_API_BASE` và `VITE_WS_BASE` trống để Vite chuyển tiếp `/api` và `/ws` đến backend.

- `VITE_DEV_API_PROXY_TARGET` mặc định trong file mẫu là `http://localhost:8080`. Cần có biến này khi chạy Vite và khi build.
- `VITE_DEV_PORT` là cổng frontend, mặc định `3000`.
- `VITE_API_BASE` đặt URL API nếu gọi backend trực tiếp, ví dụ `http://localhost:8080/api`.
- `VITE_WS_BASE` đặt URL SockJS nếu gọi backend trực tiếp, ví dụ `http://localhost:8080/ws`.
- `VITE_GOOGLE_CLIENT_ID` dùng cho Google Sign-In và cần khớp với `GOOGLE_CLIENT_ID` của backend. Tài khoản demo dùng email và mật khẩu.

## Build

```bash
npm run build
```

Vite xuất file vào `dist/`. Khi triển khai, cấu hình máy chủ phục vụ `index.html` cho các đường dẫn React Router và chuyển tiếp `/api`, `/ws` đến backend nếu dùng cùng tên miền. Nếu gọi backend qua tên miền khác, khai báo origin của frontend trong `CORS_ALLOWED_ORIGINS` ở backend.

## Nguồn ảnh

Ảnh Bãi Trước, Vũng Tàu của NDTK08, bản thu nhỏ 1280 px từ [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bai_Truoc_Vung_Tau.jpg), theo giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
