# Đưa lên máy chủ

Giao diện là các file tĩnh. Yêu cầu duy nhất: giao diện và `/api` phải **cùng tên miền**.

## Cách 1: Docker

```bash
docker build -t my-admin .
docker run -p 8080:8080 -e API_UPSTREAM=http://backend:8000 my-admin
```

Container chạy nginx bằng người dùng thường ở cổng 8080, trả giao diện và chuyển `/api/` tới `API_UPSTREAM`. HTTPS do proxy phía trước lo (Caddy, load balancer...). Proxy đó phải tự đặt `X-Forwarded-Proto` và `X-Forwarded-For`, không giữ giá trị do khách gửi. Kiểm tra sống: `GET /healthz`.

Tên trong `API_UPSTREAM` phải phân giải được lúc container khởi động. File tải lên tối đa 20 MB, đổi ở `docker/nginx.conf.template`.

## Cách 2: đặt trong backend có sẵn

Phù hợp khi muốn chạy dưới một thư mục, ví dụ `/quan-tri/`:

```bash
VITE_BASE_PATH=/quan-tri/ npm run build
```

Chép `dist/` vào thư mục public của backend, rồi cấu hình:

- Đường dẫn dưới `/quan-tri/` không trùng file nào thì trả `index.html`.
- `index.html`: `Cache-Control: no-cache`.
- `assets/`: `Cache-Control: public, max-age=31536000, immutable`.
- Nên thêm các header bảo mật như trong `docker/nginx.conf.template`.

## Lưu ý

Không build bản chạy thật với `VITE_API_MOCK=true`: khi đó giao diện dùng dữ liệu giả và ai cũng đăng nhập được bằng tài khoản mẫu. Mặc định là `false`, và bản build không chứa API giả lập.
