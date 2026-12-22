# Đổi tên, màu và logo

## Cho cả dự án

Trong `.env`:

```bash
VITE_APP_NAME="Tên dự án"
VITE_ACCENT_COLOR="#0f766e"
```

- Logo ở trình duyệt: `public/favicon.svg`.
- Logo trong ứng dụng: `BrandMark` ở `src/components/layout/app-sidebar.tsx`, và hình nền ở `src/features/auth/login-page.tsx`.
- Màu nền, viền, màu trạng thái và font: `src/styles/app.css`. Đổi `--background` thì đổi cả trong `public/theme.js`.

Các giá trị `VITE_*` được ghép vào lúc build, đổi xong phải build lại. Chúng hiện trong trình duyệt, nên không đặt mật khẩu hay khóa bí mật ở đây.

## Mỗi người tự chọn

Người dùng vào **Cài đặt > Giao diện**, chọn một trong 8 màu có sẵn hoặc màu bất kỳ. Màu được lưu ở `accent_color` của tài khoản, nên đổi máy vẫn giữ. `null` nghĩa là dùng màu mặc định của dự án.

Màu mặc định là cam `#f26524`.

Từ một màu, `src/lib/accent.ts` tính ra các màu còn lại riêng cho nền sáng và nền tối:

- **Nền nút, biểu đồ, viền đang chọn** (`bg-primary`): giữ đúng màu đã chọn, chỉ chỉnh khi nút gần như chìm vào nền (tương phản dưới 3:1). Chữ trên nút tự chọn trắng hoặc đen, tùy màu nào đọc được.
- **Chữ và liên kết** (`text-primary`): được chỉnh độ sáng để tương phản ít nhất 4,5:1. Vì vậy liên kết màu cam trên nền sáng sẫm hơn nút màu cam.

Trong code, dùng `bg-primary`, `text-primary`, `bg-accent`..., không viết mã màu trực tiếp.
