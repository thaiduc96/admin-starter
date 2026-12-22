# Admin Starter

Khung trang quản trị dùng chung cho nhiều dự án. Giao diện là một ứng dụng React chạy riêng, nói chuyện với backend qua một hợp đồng API (`contract/openapi.yaml`), nên backend viết bằng Go, Rust, Ruby, PHP hay ngôn ngữ khác đều được.

## Chạy thử

Cần Node 24 trở lên.

```bash
npm install
npm run dev
```

Mở địa chỉ hiện ra trong terminal. Không cần backend: API được giả lập ngay trong trình duyệt, dữ liệu mất khi đóng tab.

| Tài khoản             | Mật khẩu   | Quyền      |
| --------------------- | ---------- | ---------- |
| `admin@example.test`  | `password` | Toàn quyền |
| `viewer@example.test` | `password` | Chỉ xem    |

## Có sẵn

- Đăng nhập bằng mật khẩu và Microsoft, đổi mật khẩu, hồ sơ cá nhân có ảnh đại diện
- Người dùng, vai trò, quyền, nhật ký thao tác
- Bảng điều khiển với chỉ số và biểu đồ
- Báo cáo mẫu: gộp nhóm, lọc theo ngày, biểu đồ, bảng có dòng tổng, xuất CSV, in
- Trang thông báo: lọc chưa đọc, đánh dấu từng dòng hoặc tất cả
- Màn hình mẫu "Sản phẩm": tìm, lọc, sắp xếp, phân trang, chọn nhiều, thêm, sửa, xóa, tải ảnh, nhập và xuất Excel chạy nền
- Hai kiểu form mẫu: ngăn kéo (sản phẩm, vai trò) và cả trang (người dùng)
- Tìm nhanh (⌘K hoặc Ctrl K), trang lỗi
- Sáng và tối, tiếng Việt và tiếng Anh, dùng được trên điện thoại và máy tính bảng
- Mỗi người tự chọn màu chính, màu được lưu theo tài khoản

## Bắt đầu dự án mới

1. Bấm **Use this template** trên GitHub, hoặc chạy lệnh dưới đây. Sau đó đổi `name` trong `package.json`.

   ```bash
   gh repo create <tổ-chức>/<dự-án> --private --clone --template thaiduc96/admin-starter
   ```

2. Đổi tên và màu mặc định trong `.env` (xem [docs/theming.md](docs/theming.md)).
3. Viết backend theo [docs/backend-guide.md](docs/backend-guide.md).
4. Thêm màn hình theo [docs/new-screen.md](docs/new-screen.md), rồi xóa phần sản phẩm mẫu.
5. Đưa lên máy chủ theo [docs/deployment.md](docs/deployment.md).

## Nối với backend thật khi lập trình

Tạo `.env.local` (không được commit):

```bash
VITE_API_MOCK=false
API_PROXY_TARGET=http://127.0.0.1:8000
```

Mọi request tới `/api` sẽ được chuyển sang backend đó, nên cookie hoạt động như trên máy chủ thật.

## Lệnh

| Lệnh                    | Việc                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| `npm run dev`           | Chạy khi lập trình                                                  |
| `npm run build`         | Tạo bản chạy thật trong `dist/`                                     |
| `npm run check`         | Định dạng, lint, kiểm tra hợp đồng, kiểu dữ liệu và test (giống CI) |
| `npm run format`        | Tự sửa định dạng                                                    |
| `npm run api:types`     | Sinh lại `src/api/schema.d.ts` sau khi sửa hợp đồng                 |
| `npm run test:contract` | Kiểm tra một backend có đúng hợp đồng không                         |

## Thư mục

```text
contract/          hợp đồng API và bộ test kiểm tra backend
docs/              tài liệu
src/api/           gọi API, kiểu dữ liệu sinh từ hợp đồng
src/app/           router, đăng nhập và quyền, menu, màu, ngôn ngữ
src/components/    thành phần dùng chung (ui/ là shadcn/ui)
src/features/      mỗi màn hình một thư mục
src/locales/       chữ tiếng Việt và tiếng Anh
src/mocks/         API giả lập
```
