# Viết backend cho template

Backend dùng ngôn ngữ nào cũng được, miễn trả lời đúng `contract/openapi.yaml`. File đó ghi từng endpoint, còn trang này ghi các quy tắc chung mà OpenAPI không diễn tả hết. API giả lập trong `src/mocks/handlers.ts` tuân theo cùng quy tắc, có thể đọc làm mẫu.

Dùng Laravel thì đọc thêm [laravel.md](laravel.md).

Phần lớn ngôn ngữ có công cụ sinh code từ OpenAPI: `oapi-codegen` (Go), `openapi-generator` (Rust, Ruby, PHP và nhiều ngôn ngữ khác).

## Địa chỉ và phiên đăng nhập

- Mọi endpoint nằm dưới `/api/v1`, **cùng tên miền** với giao diện. Nhờ vậy không cần CORS. Muốn đặt API dưới thư mục của ứng dụng, xem [deployment.md](deployment.md).
- Đăng nhập xong, backend đặt cookie phiên `HttpOnly; Secure; SameSite=Lax`. Tên cookie tùy backend. Không trả token cho JavaScript.
- Cấp mã phiên mới khi đăng nhập, hủy phiên phía máy chủ khi đăng xuất.
- Khi tài khoản bị khóa hoặc bị xóa, các phiên đang mở của tài khoản đó phải hết hiệu lực.
- Khi phiên đã hết, mọi endpoint cần đăng nhập trả `401`, không chuyển hướng. Giao diện giữ nguyên trang và hiện hộp đăng nhập phía trên, nên người dùng không mất những gì đang nhập. Người khác đăng nhập vào hộp đó thì giao diện bỏ hết dữ liệu của người trước.
- Giao diện gọi lại `GET /auth/me` mỗi khi người dùng quay lại cửa sổ, để nhận ra người khác đã đăng nhập ở thẻ khác. Endpoint này cần trả lời nhanh.
- Giới hạn số lần đăng nhập sai và trả `429`.
- `/auth/config` cho trang đăng nhập biết cần hiện cách đăng nhập nào.

### Chống CSRF

Giao diện gửi header `X-Requested-With: XMLHttpRequest` trong mọi request. Backend phải trả `403` cho mọi `POST`, `PUT`, `PATCH`, `DELETE` thiếu header này. Trang web khác không gửi được header riêng nếu backend không bật CORS cho nó, nên đừng bật CORS kèm cookie.

### Đăng nhập Microsoft

1. Trình duyệt mở `GET /auth/microsoft/redirect?return_to=/products`.
2. Backend chạy luồng OAuth (có `state` và PKCE), kiểm tra tài khoản có trong hệ thống, rồi đặt cookie phiên.
3. Backend đưa trình duyệt về `return_to`. Chỉ nhận đường dẫn nội bộ: bắt đầu bằng đúng một dấu `/`, không chứa `\`, `..` (cả dạng `%2e%2e`) hay ký tự điều khiển.
4. Nếu từ chối, đưa về `/login?error=<mã>`.

`return_to` không chứa thư mục gốc của ứng dụng. Nếu giao diện chạy dưới `/quan-tri/`, backend tự thêm phần đó vào trước.

## Dữ liệu

- JSON, tên trường kiểu `snake_case`.
- `id` luôn là chuỗi, kể cả khi trong cơ sở dữ liệu là số.
- Thời điểm theo ISO 8601 có múi giờ (`2026-12-22T07:30:00Z`). Ngày là `2026-12-22`.
- Tiền là số nguyên, đơn vị đồng.
- Trường không có giá trị trả `null`, không bỏ trường.
- Một bản ghi: `{ "data": { ... } }`. Tạo mới trả `201`, xóa trả `204` không có nội dung.

## Danh sách

```text
GET /products?page=2&per_page=20&sort=-created_at&q=quat&status=active
```

```json
{ "data": [], "meta": { "page": 2, "per_page": 20, "total": 128 } }
```

- `page` bắt đầu từ 1. Trang vượt quá cuối trả `data` rỗng, không trả lỗi.
- `per_page` mặc định 20, tối đa 100.
- `sort` là tên trường, thêm `-` ở đầu để giảm dần. Chỉ cho sắp theo danh sách trường đã định, trường lạ thì bỏ qua. **Không ghép giá trị này thẳng vào SQL.**
- Thêm `id` làm tiêu chí sắp xếp cuối để các dòng không nhảy trang khi trùng giá trị.
- `q` nên tìm được cả khi gõ không dấu (`quat` ra `Quạt`). Với PostgreSQL, dùng extension `unaccent`.
- `created_from` và `created_to` tính cả hai đầu, theo giờ Việt Nam. Mỗi đầu là một ngày (`2026-12-22`) hoặc một phút trong ngày (`2026-12-22T08:30`). `created_to` tính hết ngày đó, hoặc hết phút đó khi có giờ. Giao diện cũng hiện mọi thời điểm theo giờ Việt Nam, dù máy người dùng đặt múi giờ khác.
- Bộ lọc chữ như `sku`, `description`, `email`, `ip` tìm một phần của chữ, theo cùng cách với `q`.
- `id` giữ lại đúng một bản ghi. Id không tồn tại, hoặc không giống một id (`id=abc`), trả danh sách rỗng, không trả lỗi.
- Bộ lọc bật/tắt như `out_of_stock` chỉ được gửi khi bật (`out_of_stock=true`).
- `ids` (xóa nhiều, xuất các dòng đã chọn) nhận từ 1 đến 100 id. Danh sách rỗng trả `422`, không hiểu là "tất cả". Khi xóa nhiều hơn, giao diện tự chia thành nhiều lần gửi.
- Trên địa chỉ, danh sách id viết thành `ids[]=3&ids[]=8`: PHP và Ruby chỉ đọc được cả danh sách khi tên có `[]`. Không có `ids[]` nghĩa là lấy theo bộ lọc. Nhiều hơn 100 id trả `422`.

## Lỗi

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Dữ liệu chưa hợp lệ.",
    "fields": { "sku": ["Mã SKU này đã có."] }
  }
}
```

| HTTP | `code`              | Khi nào                                                                                                      |
| ---- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| 401  | `unauthenticated`   | Chưa đăng nhập hoặc hết phiên                                                                                |
| 403  | `forbidden`         | Không có quyền, hoặc thiếu header CSRF                                                                       |
| 404  | `not_found`         | Không có bản ghi                                                                                             |
| 409  | `conflict`          | Trạng thái hiện tại không cho phép, ví dụ xóa vai trò đang có người dùng, hoặc bản ghi vừa bị người khác sửa |
| 422  | `validation_failed` | Dữ liệu gửi lên sai                                                                                          |
| 429  | `too_many_requests` | Thử quá nhiều lần                                                                                            |
| 500  | `server_error`      | Lỗi máy chủ. Không trả chi tiết kỹ thuật                                                                     |

- `message` và `fields` hiện thẳng cho người dùng, nên viết theo ngôn ngữ trong `Accept-Language` (`vi` hoặc `en`).
- Khóa trong `fields` trùng tên trường đã gửi, để giao diện đặt lỗi đúng ô nhập.
- Trả mọi trường sai trong một lần.

## Hai người cùng sửa một bản ghi

Mỗi bản ghi mà form sửa được (sản phẩm, người dùng, vai trò) có trường `version`. Khi sửa, giao diện gửi lại `version` của bản ghi lúc mở form. Nếu bản ghi đã có `version` khác, trả `409` và không lưu gì. Thiếu bước này, người lưu sau xóa mất thay đổi của người lưu trước mà không ai biết.

- `version` là mã băm của **mọi trường form sửa được**, kể cả phần nằm ở bảng khác: vai trò của tài khoản, quyền của vai trò. Sắp xếp các danh sách đó trước khi băm. Giao diện không đọc nội dung của `version`, chỉ gửi lại.
- Đừng dùng `updated_at` thay cho `version`. Lưu ở bảng nối không làm nó đổi, dữ liệu cũ có thể để trống, và nó đổi cả khi người dùng chỉ đăng nhập.
- Không đưa mật khẩu vào mã băm: form để trống ô này thì mật khẩu giữ nguyên, nên không ghi đè gì.
- So sánh **trong transaction, sau khi khóa dòng** của bản ghi. So sánh trước khi khóa thì hai lần lưu cùng lúc đều qua được.
- Không gửi `version` thì bỏ qua bước này. Khi tạo mới cũng bỏ qua.

## Quyền

- Tên quyền có dạng `<đối tượng>.<việc>`, danh sách đầy đủ ở schema `Permission`.
- Một người có thể có nhiều vai trò, quyền là hợp của các vai trò đó.
- `GET /auth/me` trả danh sách quyền để giao diện ẩn nút. **Backend vẫn phải tự kiểm tra quyền ở mọi endpoint**, vì ẩn nút không ngăn được ai.
- Vai trò `is_system` không sửa, không xóa được (`409`).
- Không ai tự khóa hoặc tự xóa được chính mình (`409`).
- Không ai thêm vào vai trò, hoặc gỡ khỏi vai trò, một quyền mà chính họ không có (`409`).
- Không ai gán một vai trò có quyền mà họ không có, hoặc sửa, xóa một tài khoản có nhiều quyền hơn họ (`409`). Thiếu hai điều này, quyền "quản lý người dùng" đồng nghĩa với toàn quyền.

## Báo cáo

- `GET /reports/products` trả đủ mọi nhóm, kể cả nhóm không có sản phẩm, và `totals` bằng tổng các dòng.
- `group_by` lạ trả `422`. Không ghép giá trị này thẳng vào SQL.

## Thông báo

- Mỗi người chỉ đọc và đánh dấu được thông báo của chính mình. `id` của người khác trả `404`.
- `unread` đếm mọi thông báo chưa đọc, không phụ thuộc trang hay bộ lọc.
- `link` là đường dẫn nội bộ, bắt đầu bằng một dấu `/`.

## File, nhập và xuất

- `POST /files` nhận file, trả `id` và `url`. Bản ghi giữ file bằng `image_id`, ảnh đại diện bằng `avatar_id`. Giao diện chỉ tải ảnh lên khi người dùng bấm Lưu.
- Kiểm tra loại file theo nội dung, không theo đuôi file. Không nhận SVG, vì SVG chạy được mã.
- Nên dọn các file đã tải lên mà không bản ghi nào dùng.
- Nhập và xuất trả `202` kèm một `Transfer` ở trạng thái `queued`, rồi chạy trong hàng đợi. Giao diện tự hỏi lại tiến độ.
- Dòng lỗi khi nhập không làm hỏng các dòng khác: đếm vào `failed` và ghi lý do vào `errors` (tối đa 100 dòng).
- Có hai cách xuất. `POST /products/export` chạy trong hàng đợi như trên, hợp với danh sách dài. `GET /users/export` và `GET /activity/export` trả file ngay, hợp với danh sách ngắn, hoặc với file ghi dần ra được như nhật ký (đừng nạp hết vào bộ nhớ). Khi làm màn hình mới, chọn một trong hai.
- Cả hai cách đều nhận bộ lọc và `sort` của danh sách, hoặc `ids` của các dòng đã chọn. Có `ids` thì bỏ qua bộ lọc.
- Khai báo `/users/export` trước `/users/{id}`, nếu không `export` bị hiểu là một id.
- Khi xuất, ô bắt đầu bằng `=`, `+`, `-`, `@` phải được ghi dạng chữ, để Excel không chạy như công thức.
- `/transfers/{id}/download` trả file với `Content-Disposition: attachment`. Tên file có dấu ghi trong `filename*=UTF-8''...`. Giao diện tải file bằng `fetch`, nên khi từ chối hãy trả lỗi JSON như mọi endpoint khác.

### Gửi file cùng biểu mẫu

Hợp đồng mẫu tách hai bước: `POST /files`, rồi gửi `image_id`. Chọn cách này khi làm mới, vì bản ghi luôn là JSON và một ảnh dùng được ở nhiều nơi.

Backend có sẵn thường nhận file ngay trong biểu mẫu của bản ghi. Khi đó khai báo `multipart/form-data` trong hợp đồng và gửi bằng `multipart(...)` của `src/api/client.ts`:

```ts
api.POST('/products/{id}', { params: { path: { id } }, ...multipart({ name, image: file }) })
```

Biểu mẫu chỉ chứa chữ và file, nên backend nhận: `true`/`false` thành `1`/`0`, `null` và danh sách rỗng thành chữ rỗng, danh sách thành `ten[]`. Trường không đổi thì không gửi.

## Nhật ký thao tác

Ghi lại khi thêm, sửa, xóa, nhập, xuất và đăng nhập. `changes` chỉ gồm trường đã đổi. Không bao giờ ghi mật khẩu. `GET /activity?user_id=` lọc theo người thực hiện.

## Kiểm tra backend

```bash
API_URL=http://127.0.0.1:8000/api/v1 \
API_EMAIL=admin@example.test API_PASSWORD=... \
npm run test:contract
```

Bộ test gọi API thật và đối chiếu từng câu trả lời với hợp đồng. Nó **tạo và xóa dữ liệu**, nên chỉ chạy với cơ sở dữ liệu thử nghiệm. Tài khoản dùng để chạy cần có đủ quyền. Nếu cookie phiên có `Secure`, bộ test vẫn gửi được qua `http`.

Nên chạy lệnh này trong CI của backend. Bộ test gọi mọi endpoint, trừ chuyển hướng sang Microsoft. Nó chưa kiểm tra luồng đăng nhập Microsoft, việc đổi mật khẩu thành công (để không làm hỏng tài khoản dùng để test), giới hạn số lần đăng nhập sai, việc hủy phiên khi khóa tài khoản và ảnh đại diện; backend cần tự test các phần đó.
