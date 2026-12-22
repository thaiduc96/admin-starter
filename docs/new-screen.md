# Thêm một màn hình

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
- `FormSheet`, `Field`, `ImageField`, `FileDrop`: form. Lỗi từ máy chủ tự vào đúng ô, đóng form khi chưa lưu sẽ hỏi lại
- `useConfirm`: hỏi trước khi làm việc không lấy lại được
- `Can`, `useCan`: ẩn theo quyền
- `StatusBadge`, `PageHeader`, `EmptyState`

Thêm thành phần của shadcn/ui: `npx shadcn@latest add <tên>`.
