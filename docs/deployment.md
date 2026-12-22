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

Phù hợp khi muốn chạy dưới một thư mục, ví dụ `/quan-tri/`. Có hai cách.

### Biết trước thư mục khi build

```bash
VITE_BASE_PATH=/quan-tri/ npm run build
```

Chép `dist/` vào thư mục public của backend, rồi cấu hình:

- Đường dẫn dưới `/quan-tri/` không trùng file nào thì trả `index.html`, trừ `assets/`: file đã mất ở đó phải trả `404`.
- `index.html`: `Cache-Control: no-cache`.
- `assets/`: `Cache-Control: public, max-age=31536000, immutable`.
- Nên thêm các header bảo mật như trong `docker/nginx.conf.template`.

### Để backend quyết định lúc chạy

Một bản build chạy được dưới mọi thư mục. Có hai địa chỉ khác nhau:

| Địa chỉ                                       | Lấy từ                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| Nơi để các file đã build, ví dụ `/admin-app/` | `base` trong `vite.config.ts`, hoặc `npx vite build --base /admin-app/` |
| Nơi mở ứng dụng, ví dụ `/quan-tri`            | Thẻ `<meta name="base-path">` trong `index.html`                        |

Khi trả `index.html`, backend thay `content` của thẻ đó bằng địa chỉ thật. Không thay thì ứng dụng dùng `VITE_BASE_PATH`. Nếu API cũng nằm dưới thư mục của ứng dụng (`/quan-tri/api/v1`), build với `VITE_API_URL=api/v1`, không có dấu `/` ở đầu. Ví dụ đầy đủ: [laravel.md](laravel.md).

## Khi có bản mới

Tên file trong `assets/` đổi theo nội dung. Tab đang mở từ trước vẫn hỏi file của bản cũ. Khi file đó không còn, ứng dụng tự tải lại trang một lần để lấy bản mới. Cách này chỉ chạy khi file đã mất trả `404` và `index.html` không bị giữ trong bộ nhớ đệm.

## Lưu ý

Không build bản chạy thật với `VITE_API_MOCK=true`: khi đó giao diện dùng dữ liệu giả và ai cũng đăng nhập được bằng tài khoản mẫu. Mặc định là `false`, và bản build không chứa API giả lập.
