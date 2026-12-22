# Thêm một màn hình

## Chọn mẫu để chép

| Cần làm                        | Chép từ                                                 |
| ------------------------------ | ------------------------------------------------------- |
| Danh sách có lọc, form ngắn    | `src/features/products` (form trong ngăn kéo)           |
| Form dài, nhiều nhóm thông tin | `src/features/users/user-form-page.tsx` (form cả trang) |
| Xem chi tiết, không sửa        | `src/features/activity` (ngăn kéo chỉ đọc)              |
| Báo cáo                        | `src/features/reports`                                  |
| Chỉ số và biểu đồ              | `src/features/dashboard`                                |
| Danh sách không phải bảng      | `src/features/notifications`                            |

Bộ lọc, trang đang xem và form đang mở luôn nằm trên địa chỉ, để gửi link và bấm nút quay lại được.

## Các bước

Ví dụ thêm màn hình "Đơn hàng" (`orders`), chép từ màn hình mẫu `products`.

1. **Hợp đồng.** Trong `contract/openapi.yaml`, thêm các đường dẫn `/orders`, schema `Order` và `OrderInput`, và quyền `orders.view`, `orders.create`... vào `Permission`. Rồi chạy:

   ```bash
   npm run api:lint && npm run api:types
   ```

2. **Kiểu dữ liệu.** Thêm `Order`, `OrderInput` vào `src/api/types.ts`.

3. **API giả lập.** Thêm dữ liệu mẫu vào `src/mocks/db.ts` và endpoint vào `src/mocks/handlers.ts`. Nhờ vậy làm giao diện được trước khi có backend.

4. **Màn hình.** Chép `src/features/products` thành `src/features/orders`:

   | File                | Nội dung                              |
   | ------------------- | ------------------------------------- |
   | `api.ts`            | Các hook gọi API                      |
   | `options.ts`        | Danh sách trạng thái và màu của chúng |
   | `search.ts`         | Bộ lọc nằm trên địa chỉ trang         |
   | `product-form.tsx`  | Form thêm và sửa                      |
   | `import-dialog.tsx` | Hộp nhập Excel (xóa nếu không cần)    |
   | `products-page.tsx` | Trang danh sách                       |

5. **Đường dẫn.** Thêm route trong `src/app/router.tsx`, bọc bằng `guarded([...])` với quyền cần có.

6. **Menu.** Thêm một mục trong `src/app/navigation.ts`. Menu bên, đường dẫn đầu trang và tìm nhanh đều đọc từ đây.

7. **Chữ.** Thêm vào `src/locales/vi.ts` trước. TypeScript sẽ báo lỗi cho tới khi `en.ts` có đủ.

8. **Kiểm tra.** Thêm test vào `src/test/` và `contract/conformance.test.ts`, rồi chạy `npm run check`.

## Thành phần dùng chung

Khi chạy `npm run dev`, mục "Thư viện giao diện" (`/ui-kit`) trong menu cho xem các thành phần. Dùng lại trước khi viết mới:

- `DataTable`, `SelectFilter`, `PeriodFilter`, `RowMenu`: danh sách
- `FormPage`, `FormSection`: form cả trang
- `useUnsavedChangesGuard`: mọi form đều gọi, để hỏi lại khi rời đi mà chưa lưu. Lưu xong thì rời đi bằng `leave(...)`. Ngăn kéo phải mở bằng `?form=` trên địa chỉ
- `FormSheet`, `Field`, `ImageField`, `FileDrop`: form. Lỗi từ máy chủ tự vào đúng ô, đóng form khi chưa lưu sẽ hỏi lại
- `useConfirm`: hỏi trước khi làm việc không lấy lại được
- `Can`, `useCan`: ẩn theo quyền
- `StatTile`, `ChartCard`, `RankedBars`, `downloadCsv`: bảng điều khiển và báo cáo
- `StatusBadge`, `PageHeader`, `EmptyState`

Form gọi API phải khai báo `meta: { showsFieldErrors: true }` trong `useMutation`. Thiếu dòng này, lỗi `422` vừa hiện ở ô nhập vừa hiện thành thông báo.

Thêm thành phần của shadcn/ui: `npx shadcn@latest add <tên>`.
