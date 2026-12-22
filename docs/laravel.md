# Ghép với Laravel

Cách đặt giao diện vào một ứng dụng Laravel có sẵn, chạy dưới một thư mục như `/quan-tri`. Các quy tắc chung của API nằm ở [backend-guide.md](backend-guide.md); trang này chỉ ghi phần riêng của Laravel. Ví dụ viết cho Laravel 12, dùng guard `web`; đổi tên guard và tên model cho khớp dự án.

## Bố cục

```text
admin-ui/                   giao diện (chép từ template)
public/admin-app/           kết quả build, không đưa vào git
routes/admin-ui.php         API và trang của giao diện
app/Http/AdminApi/          controller, middleware, request, resource của API
```

Trong `admin-ui/vite.config.ts`, file build nằm ở `/admin-app/`, còn địa chỉ của ứng dụng do Laravel quyết định lúc chạy. Sửa ba chỗ, giữ nguyên phần còn lại:

```ts
export default defineConfig(({ command, mode }) => {
  // ...
  return {
    base: command === 'build' ? '/admin-app/' : basePath,
    build: {
      outDir: '../public/admin-app',
      emptyOutDir: true,
      // rolldownOptions giữ nguyên
    },
    // ...
  }
})
```

Trong `admin-ui/.env`:

```bash
VITE_BASE_PATH=/quan-tri/
VITE_API_URL=api/v1
```

`VITE_BASE_PATH` là địa chỉ khi chạy `npm run dev`, và là giá trị mặc định của thẻ `<meta name="base-path">`. `VITE_API_URL` không có dấu `/` ở đầu, nên API luôn nằm dưới thư mục của ứng dụng: `/quan-tri/api/v1`.

Thêm vào `.gitignore` của Laravel: `/public/admin-app`. File này thường có sẵn dòng `.env`, tức là bỏ qua cả `admin-ui/.env`: thêm `!/admin-ui/.env` để giữ tên và màu của ứng dụng trong git.

## Trang của giao diện

Mọi địa chỉ dưới `/quan-tri` trả về cùng một file `index.html`, trừ phần API. Laravel ghi địa chỉ thật vào thẻ `<meta name="base-path">`, nhờ vậy một bản build chạy được dưới mọi thư mục.

```php
Route::get('quan-tri/{page?}', WebAppController::class)->where('page', '(?!api(?:/|$)).*');
```

```php
public function __invoke(): Response
{
    $html = File::get(public_path('admin-app/index.html'));

    return new Response(
        preg_replace('/(<meta name="base-path" content=")[^"]*(")/', '${1}/quan-tri${2}', $html, 1),
        headers: [
            'Content-Type' => 'text/html; charset=utf-8',
            'Cache-Control' => 'no-cache, private',
            'Content-Security-Policy' => "default-src 'self'; script-src 'self'; img-src 'self' data: blob: https:; "
                ."style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; object-src 'none'; "
                ."base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
        ],
    );
}
```

Đăng ký file route này **trước** `routes/web.php` nếu trang công khai có route bắt mọi địa chỉ, ví dụ `/{slug}`.

## Route của API

Không dùng nhóm middleware `web`: nó kiểm tra token CSRF, còn giao diện dùng header `X-Requested-With`. Không dùng nhóm `api`: nó không có phiên. Khai báo đúng những gì cần:

```php
Route::prefix('quan-tri/api/v1')->middleware([
    SetApiLocale::class,                  // Accept-Language: vi hoặc en
    EncryptCookies::class,
    AddQueuedCookiesToResponse::class,
    StartSession::class,
    RequireAjaxHeader::class,             // 403 khi ghi mà thiếu header
])->group(function () {
    Route::post('auth/login', [AuthController::class, 'login']);

    Route::middleware(Authenticate::class)->group(function () {
        Route::get('products', [ProductController::class, 'index'])->middleware('can:products.view');
        // ...
    });
});
```

- Kiểm tra quyền **trước** `SubstituteBindings`. Ngược lại, người không có quyền sẽ phân biệt được bản ghi nào tồn tại qua `404` và `403`.
- Giới hạn `{id}` bằng `->where()` trong nhóm này. Đừng dùng `Route::pattern()`: nó áp dụng cho cả ứng dụng.
- Gọi `$request->session()->regenerate()` sau khi đăng nhập, `invalidate()` khi đăng xuất.
- Viết một test duyệt mọi route của API và báo lỗi khi route nào chưa khai báo quyền.

## Lỗi

Mọi lỗi của API phải có chung một dạng, kể cả lỗi xảy ra trước khi vào controller:

```php
$exceptions->render(fn (Throwable $e, Request $request) => $request->is('quan-tri/api/*')
    ? ApiError::render($e)
    : null);
```

| Exception của Laravel                             | HTTP | `code`              |
| ------------------------------------------------- | ---- | ------------------- |
| `ValidationException`                             | 422  | `validation_failed` |
| `AuthenticationException`                         | 401  | `unauthenticated`   |
| `AuthorizationException`                          | 403  | `forbidden`         |
| `ModelNotFoundException`, `NotFoundHttpException` | 404  | `not_found`         |
| `UniqueConstraintViolationException`              | 409  | `conflict`          |
| `ThrottleRequestsException`                       | 429  | `too_many_requests` |
| `PostTooLargeException`                           | 422  | `validation_failed` |
| Còn lại                                           | 500  | `server_error`      |

Dòng `UniqueConstraintViolationException` cần có: hai người lưu cùng lúc đều qua được luật `unique`, rồi chỉ mục của cơ sở dữ liệu mới chặn người thứ hai.

## Những chỗ dễ sai

- **Id là chuỗi.** Ép kiểu trong resource: `'id' => (string) $this->id`.
- **Id quá lớn.** PostgreSQL báo lỗi khi số vượt kiểu cột, thành lỗi 500. Giới hạn số chữ số ở route và trong luật kiểm tra dữ liệu.
- **Tìm kiếm.** Dùng `ilike` với PostgreSQL, `like` với SQLite và MySQL. Thoát các ký tự `%`, `_` và khai báo ký tự thoát: `ilike ? escape '!'`.
- **Chữ tiếng Việt** có hai cách ghi (dựng sẵn và tổ hợp), cơ sở dữ liệu coi là khác nhau. Tìm theo cả hai: `Normalizer::FORM_C` và `Normalizer::FORM_D`.
- **Tìm trong bảng liên quan.** `orWhereHas` với nhiều điều kiện `or` bên trong phải bọc thêm một lớp `where(fn ...)`, nếu không điều kiện nối bảng mất tác dụng và mọi dòng đều khớp.
- **Ngày.** `created_from`, `created_to` là ngày ở Việt Nam, còn `created_at` thường lưu theo UTC: đổi sang đầu ngày và đầu ngày kế tiếp theo giờ Việt Nam rồi mới so sánh, không dùng `whereDate`.
- **Ký tự NUL và UTF-8 hỏng** làm PostgreSQL báo lỗi 500. Chặn bằng một middleware trả `422`.
- **PHP chỉ đọc file từ `POST`.** Nếu gửi file cùng biểu mẫu (`multipart`), dùng `POST /products/{id}` để cập nhật, không dùng `PUT`.
- **Giới hạn tải lên** nằm ở ba chỗ: `upload_max_filesize`, `post_max_size` và luật `max`. Đặt khớp nhau.
- **Thay file.** Lưu file mới, lưu bản ghi, rồi mới xóa file cũ. Khi ghi lên S3 thất bại, Laravel trả `false` chứ không báo lỗi, nên phải kiểm tra kết quả của `putFile`.
- **Xuất Excel.** Ô bắt đầu bằng `=` phải ghi dạng chữ (`DataType::TYPE_STRING`).
- **Quyền sửa tài khoản.** Không cho ai cấp quyền mà chính họ không có, hoặc sửa tài khoản có nhiều quyền hơn họ. Thiếu hai điều này, quyền "sửa người dùng" đồng nghĩa với toàn quyền.

## Chạy khi phát triển

```bash
PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8000 -t public server.php   # hoặc php artisan serve
cd admin-ui && npm run dev
```

`php -S` không đưa biến môi trường vào `$_ENV` và `$_SERVER`, nên Laravel không thấy những biến đọc từ đó, như `LARAVEL_STORAGE_PATH`. Nếu cần, chạy `php -d variables_order=EGPCS -S ...`.

Trong `admin-ui/.env.development.local`: `VITE_API_MOCK=false` và `API_PROXY_TARGET=http://127.0.0.1:8000`.

## Kiểm tra trong CI

Chạy bộ test hợp đồng với chính ứng dụng Laravel, trên một cơ sở dữ liệu tạm có dữ liệu mẫu:

```yaml
- run: |
    touch "$DB_DATABASE"
    php artisan migrate --force && php artisan db:seed --class=AdminPreviewSeeder
    PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8000 -t public server.php > server.log 2>&1 &
    curl --silent --fail --retry 20 --retry-delay 1 --retry-connrefused http://127.0.0.1:8000/up
    cd admin-ui && npm run test:contract
  env:
    API_URL: http://127.0.0.1:8000/quan-tri/api/v1
```

Seeder dữ liệu mẫu phải từ chối chạy khi cơ sở dữ liệu đã có dữ liệu.

## Docker

Build giao diện trong một stage riêng, rồi chép kết quả vào image của Laravel:

```dockerfile
FROM --platform=$BUILDPLATFORM node:24-alpine AS admin-ui
WORKDIR /src/admin-ui
COPY admin-ui/package.json admin-ui/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY admin-ui ./
RUN npm run build

# trong stage chạy thật
COPY --from=admin-ui /src/public/admin-app /var/www/html/public/admin-app
```

Thêm `admin-ui/node_modules` và `public/admin-app` vào `.dockerignore`.

Với Apache, cho trình duyệt giữ lâu các file có mã băm trong tên. Điều kiện theo `REQUEST_FILENAME` để trang `404` của một file đã mất không bị giữ lại:

```apache
<IfModule mod_headers.c>
    <If "%{REQUEST_FILENAME} =~ m#/public/admin-app/assets/#">
        Header set Cache-Control "public, max-age=31536000, immutable"
    </If>
</IfModule>
```

## Thay một trang quản trị đang chạy

1. Dùng chung bảng tài khoản, phiên và quyền với trang cũ. Không chuyển dữ liệu.
2. Cho hai trang chạy song song ở hai địa chỉ, để so sánh và quay lại được.
3. Thêm một biến môi trường tắt trang cũ. Khi tắt, mỗi địa chỉ cũ dẫn tới trang mới tương ứng.
4. Giữ nguyên địa chỉ callback đã đăng ký với Microsoft.
