# Thêm một màn hình

## Chọn mẫu để chép

| Cần làm                        | Chép từ                                                   |
| ------------------------------ | --------------------------------------------------------- |
| Danh sách có lọc, form ngắn    | `src/features/products` (chi tiết và form trong ngăn kéo) |
| Form dài, nhiều nhóm thông tin | `src/features/users/user-form-page.tsx` (form cả trang)   |
| Xem chi tiết, không sửa        | `src/features/activity` (ngăn kéo chỉ đọc)                |
| Báo cáo                        | `src/features/reports`                                    |
| Chỉ số và biểu đồ              | `src/features/dashboard`                                  |
| Danh sách không phải bảng      | `src/features/notifications`                              |

Bộ lọc, trang đang xem, bản ghi đang xem (`?view=12`) và form đang mở (`?form=12`, `?form=new`) luôn nằm trên địa chỉ, để gửi link và bấm nút quay lại được.

## Các bước

Ví dụ thêm màn hình "Đơn hàng" (`orders`), chép từ màn hình mẫu `products`.

1. **Hợp đồng.** Trong `contract/openapi.yaml`, thêm các đường dẫn `/orders`, schema `Order` và `OrderInput`, và quyền `orders.view`, `orders.create`... vào `Permission`. Rồi chạy:

   ```bash
   npm run api:lint && npm run api:types
   ```

2. **Kiểu dữ liệu.** Thêm `Order`, `OrderInput` vào `src/api/types.ts`.

3. **API giả lập.** Thêm dữ liệu mẫu vào `src/mocks/db.ts` và endpoint vào `src/mocks/handlers.ts`. Nhờ vậy làm giao diện được trước khi có backend.

4. **Màn hình.** Chép `src/features/products` thành `src/features/orders`:

   | File                 | Nội dung                              |
   | -------------------- | ------------------------------------- |
   | `api.ts`             | Các hook gọi API                      |
   | `options.ts`         | Danh sách trạng thái và màu của chúng |
   | `search.ts`          | Bộ lọc nằm trên địa chỉ trang         |
   | `product-detail.tsx` | Ngăn kéo xem chi tiết                 |
   | `product-form.tsx`   | Form thêm và sửa                      |
   | `import-dialog.tsx`  | Hộp nhập Excel (xóa nếu không cần)    |
   | `products-page.tsx`  | Trang danh sách                       |

5. **Đường dẫn.** Thêm route trong `src/app/router.tsx`, bọc bằng `guarded([...])` với quyền cần có.

6. **Menu.** Thêm một mục trong `src/app/navigation.ts`. Menu bên, đường dẫn đầu trang và tìm nhanh đều đọc từ đây.

7. **Chữ.** Thêm vào `src/locales/vi.ts` trước. TypeScript sẽ báo lỗi cho tới khi `en.ts` có đủ.

8. **Kiểm tra.** Thêm test vào `src/test/` và `contract/conformance.test.ts`, rồi chạy `npm run check`. Endpoint nào có trong hợp đồng mà bộ test hợp đồng chưa gọi thì `npm run check` báo lỗi.

## Thành phần dùng chung

Khi chạy `npm run dev`, mục "Thư viện giao diện" (`/ui-kit`) trong menu cho xem các thành phần. Dùng lại trước khi viết mới:

- `DataTable`, `RowMenu`: danh sách. Không truyền `searchPlaceholder` thì không có ô tìm
- `SelectFilter`, `TextFilter`, `PeriodFilter`, `CheckFilter`: bộ lọc. `PeriodFilter` chọn theo ngày, thêm giờ nếu cần. `FilterChip` cho bộ lọc đến từ một link, ví dụ nhật ký của một người
- `MoreFilters`: các bộ lọc chữ ít dùng, gộp sau nút "Bộ lọc khác". Nút cho biết đang dùng mấy bộ lọc
- `ExportMenu`, `ExportSelectedButton`, `useListExport`: xuất tất cả theo bộ lọc, trang hiện tại hoặc các dòng đã chọn. Màn hình tự quyết định cách lấy file: chạy nền (`products`) hoặc tải ngay (`users`, `activity`)
- `RecordName`: ô tên có ảnh, bấm vào để xem chi tiết. `Picture`: ảnh có biểu tượng thay thế
- `useSelection`, `deleteInBatches`: dòng đã chọn giữ nguyên khi sang trang, xóa theo từng nhóm
- `usePanels`, `useOpenRecord`, `DetailSheet`, `Facts`: xem chi tiết bằng `?view=`. Mở được cả khi bản ghi không nằm trên trang đang xem, và tự đóng khi bản ghi không còn
- `FormPage`, `FormSection`: form cả trang
- `useUnsavedChangesGuard`: mọi form đều gọi, để hỏi lại khi rời đi mà chưa lưu. Lưu xong thì rời đi bằng `leave(...)`. Ngăn kéo phải mở bằng `?form=` trên địa chỉ
- `useStartOver`: nút "Đặt lại" và "Lưu và thêm tiếp" của `FormSheet`, `FormPage`. Hook này đặt lại form tại chỗ, nên mọi thứ form giữ, kể cả file, phải nằm trong react-hook-form
- `FormSheet`, `Field`, `ChoiceCards`, `ImageField`, `FileDrop`: form. Đóng form khi chưa lưu sẽ hỏi lại
- `Modal`: hộp thoại giữa trang. Khi đóng, con trỏ bàn phím về lại nút đã mở nó, giống ngăn kéo và câu hỏi có sẵn. Không dùng thẳng `Dialog` của shadcn/ui: nó không làm việc này, và nút đóng của nó chỉ có tiếng Anh
- `showServerErrors`: đưa lỗi `422` vào đúng ô. Tên trường của API khác tên trong form thì khai báo ở tham số cuối, ví dụ `{ image_id: 'image' }`
- `checkImage`, `checkSheet`: kiểm tra file trước khi gửi. `useDownload`: tải file, lỗi hiện thành thông báo
- `useConfirm`: hỏi trước khi làm việc không lấy lại được
- `Can`, `useCan`: ẩn theo quyền
- `StatTile`, `ChartCard`, `RankedBars`, `downloadCsv`: bảng điều khiển và báo cáo
- `StatusBadge`, `PageHeader`, `EmptyState`, `CopyButton`, `ExternalLink`

Thêm một bộ lọc thì sửa đủ năm chỗ: hợp đồng, API giả lập, `search.ts`, `NO_FILTERS` của trang và ô lọc. Thiếu trong `NO_FILTERS` thì nút "Xóa bộ lọc" không bỏ được bộ lọc đó.

Khi form sửa một bản ghi, đọc lại bản ghi từ máy chủ trước khi mở (`useStoredProduct`, dùng `READ_FOR_FORM`), vì danh sách trên màn hình có thể đã cũ. Khi lưu, gửi lại `version` của bản ghi đó, để backend từ chối nếu người khác vừa sửa (xem `useSaveProduct`).

Khi xóa bản ghi đang xem, đóng ngăn kéo, tải lại danh sách nhưng không tải lại chính bản ghi đó, rồi bỏ nó khỏi bộ nhớ đệm (xem `useRefresh` trong `src/features/products/api.ts`). Nếu không, trình duyệt hỏi lại một bản ghi đã mất và nhận `404`.

Form gọi API phải khai báo `meta: { showsFieldErrors: true }` trong `useMutation`. Thiếu dòng này, lỗi `422` và `409` vừa hiện trong form vừa hiện thành thông báo. Lỗi không thuộc ô nào nằm ở `errors.root`: truyền vào `error` của `FormSheet`, `FormPage`, hoặc hiện bằng `FormError`.

Thêm thành phần của shadcn/ui: `npx shadcn@latest add <tên>`.
