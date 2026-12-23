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

Nạp `routes/admin-ui.php` trong `app/Providers/AppServiceProvider.php`:

```php
public function boot(): void
{
    $this->loadRoutesFrom(base_path('routes/admin-ui.php'));
}
```

Cách này đăng ký file **trước** `routes/web.php`, nên một route bắt mọi địa chỉ ở trang công khai (ví dụ `/{slug}`) không chặn mất trang quản trị, và file không bị gắn nhóm middleware nào. Đừng dùng `withRouting()` trong `bootstrap/app.php`: `then:` chạy sau `web.php`, còn thêm file vào `web:` thì kèm luôn nhóm `web`.

Route công khai đó không được nhận địa chỉ bắt đầu bằng `admin-app/`: một file đã mất trong `admin-app/assets/` phải trả `404`, để tab đang mở biết là đã có bản mới.

## Route của API

Không dùng nhóm middleware `web`: nó kiểm tra token CSRF, còn giao diện dùng header `X-Requested-With`. Không dùng nhóm `api`: nó không có phiên. Khai báo đúng những gì cần:

```php
// Kiểm tra quyền trước, rồi mới tìm bản ghi.
$can = fn (string $ability): array => [RequireAbility::class.':'.$ability, SubstituteBindings::class];

Route::prefix('quan-tri/api/v1')->middleware([
    SetApiLocale::class,                  // Accept-Language: vi hoặc en
    EncryptCookies::class,
    AddQueuedCookiesToResponse::class,
    StartSession::class,
    RequireAjaxHeader::class,             // 403 khi ghi mà thiếu header
])->group(function () use ($can): void {
    Route::post('auth/login', [AuthController::class, 'login']);

    Route::middleware(Authenticate::class)->group(function () use ($can): void {
        Route::get('products', [ProductController::class, 'index'])->middleware($can('products.view'));
        Route::get('products/{product}', [ProductController::class, 'show'])
            ->middleware($can('products.view'))
            ->where('product', '[0-9]{1,18}');
        // ...
    });

    Route::any('{path?}', fn () => abort(404))->where('path', '.*');   // địa chỉ lạ: 404 dạng JSON
});
```

`EncryptCookies`, `AddQueuedCookiesToResponse`, `StartSession`, `SubstituteBindings` và `Authenticate` là của Laravel. Ba middleware còn lại là của dự án, trong đó:

```php
final class RequireAbility
{
    public function handle(Request $request, Closure $next, string $ability): Response
    {
        Gate::authorize($ability);

        return $next($request);
    }
}
```

```php
final class RequireAjaxHeader
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(! $request->isMethodSafe() && ! $request->ajax(), 403);

        return $next($request);
    }
}
```

- Đừng dùng `can:` có sẵn. Laravel luôn chạy `SubstituteBindings` trước `can:`, dù khai báo theo thứ tự nào. Khi đó người không có quyền nhận `404` cho bản ghi không có và `403` cho bản ghi có thật, nên dò ra được bản ghi nào tồn tại.
- Thiếu `SubstituteBindings` thì controller nhận một model rỗng, không báo lỗi.
- Giới hạn id bằng `->where()` như trên. Đừng dùng `Route::pattern()`: nó áp dụng cho cả ứng dụng.
- Gọi `$request->session()->regenerate()` sau khi đăng nhập, `invalidate()` khi đăng xuất.
- Viết một test duyệt mọi route của API và báo lỗi khi route nào chưa khai báo quyền.

## Lỗi

Mọi lỗi của API phải có chung một dạng, kể cả lỗi xảy ra trước khi vào controller. Trong `withExceptions()` ở `bootstrap/app.php`:

```php
$exceptions->render(fn (Throwable $e, Request $request) => $request->is('quan-tri/api/*') && ! $e instanceof HttpResponseException
    ? ApiError::render($e)
    : null);
```

Trong `withMiddleware()` ở cùng file, thêm `$middleware->redirectGuestsTo('/quan-tri/login')`. Thiếu dòng này, request không có header `Accept: application/json` của người chưa đăng nhập bị lỗi 500 thay vì `401`, vì Laravel tìm một route tên `login`.

Laravel đổi một số exception trước khi gọi hàm này: `AuthorizationException` thành `AccessDeniedHttpException`, `ModelNotFoundException` thành `NotFoundHttpException`. `ApiError` phải kiểm tra tên sau khi đổi, theo thứ tự trong bảng. `HttpResponseException` đã mang sẵn câu trả lời, để Laravel tự trả.

| Exception                                         | HTTP              | `code`                                                         |
| ------------------------------------------------- | ----------------- | -------------------------------------------------------------- |
| `ValidationException`                             | 422               | `validation_failed`                                            |
| `PostTooLargeException`                           | 422               | `validation_failed`                                            |
| `AuthenticationException`                         | 401               | `unauthenticated`                                              |
| `AccessDeniedHttpException`                       | 403               | `forbidden`                                                    |
| `NotFoundHttpException`                           | 404               | `not_found`                                                    |
| `UniqueConstraintViolationException`              | 409               | `conflict`                                                     |
| `ThrottleRequestsException`                       | 429               | `too_many_requests`                                            |
| `HttpExceptionInterface` khác, ví dụ `abort(409)` | `getStatusCode()` | Theo HTTP như trên, 405 là `not_found`, còn lại `server_error` |
| Còn lại                                           | 500               | `server_error`                                                 |

## Từ chối khi bản ghi đã bị người khác sửa

Mỗi resource trả thêm `'version' => RecordVersion::of($this->resource)` (xem [backend-guide.md](backend-guide.md)):

```php
final class RecordVersion
{
    public static function of(Product|User|Role $record): string
    {
        $ids = fn (Collection $related): array => $related->pluck('id')->sort()->values()->all();

        $fields = match (true) {
            $record instanceof User => [...$record->only(['name', 'email', 'status']), $ids($record->roles)],
            $record instanceof Role => [...$record->only(['name', 'description']), $ids($record->permissions)],
            default => $record->only(['sku', 'name', 'category', 'status', 'price', 'stock', 'description', 'image_id']),
        };

        return hash('xxh128', json_encode($fields, JSON_THROW_ON_ERROR));
    }
}
```

Khi lưu, khóa dòng rồi mới so sánh. Trong request, khai báo `'version' => ['nullable', 'string']`:

```php
public function update(SaveUserRequest $request, User $user): UserResource
{
    DB::transaction(function () use ($request, $user): void {
        $current = User::query()->lockForUpdate()->findOrFail($user->id);
        $seen = $request->validated('version');
        abort_if($seen !== null && $seen !== RecordVersion::of($current), 409, __('Có người vừa sửa bản ghi này.'));

        $current->fill($request->safe()->only(['name', 'email', 'status']))->save();
        $current->roles()->sync($request->validated('role_ids'));
    });

    return new UserResource($user->refresh());
}
```

- Tính `version` từ bản ghi vừa đọc trong cơ sở dữ liệu, nên gọi `refresh()` trước khi trả kết quả. Giá trị vừa gán từ request có thể khác kiểu (`"10"` và `10`) và cho ra mã khác.
- Danh sách phải nạp sẵn quan hệ (`with('roles')`), nếu không mỗi dòng thêm một câu truy vấn.
- Nếu dùng thêm `Cache::lock`, lấy khóa **bên ngoài** transaction. Với cache lưu trong cơ sở dữ liệu, lấy khóa là một lệnh `insert`. Trên PostgreSQL, một lệnh `insert` thất bại làm hỏng cả transaction, nên mọi lệnh sau đó đều báo lỗi.

## Những chỗ dễ sai

- **Id là chuỗi.** Ép kiểu trong resource: `'id' => (string) $this->id`.
- **Id quá lớn.** PostgreSQL báo lỗi khi số vượt kiểu cột, thành lỗi 500. Giới hạn số chữ số ở route và trong luật kiểm tra dữ liệu. Riêng bộ lọc `id` không trả lỗi: giá trị không phải số, hoặc quá dài, thì trả danh sách rỗng mà không hỏi cơ sở dữ liệu.
- **Tìm kiếm.** Dùng `ilike` với PostgreSQL, `like` với SQLite và MySQL. Thoát các ký tự `%`, `_` và khai báo ký tự thoát: `ilike ? escape '!'`.
- **Chữ tiếng Việt** có hai cách ghi (dựng sẵn và tổ hợp), cơ sở dữ liệu coi là khác nhau. Tìm theo cả hai: `Normalizer::FORM_C` và `Normalizer::FORM_D`.
- **Tìm trong bảng liên quan.** `orWhereHas` với nhiều điều kiện `or` bên trong phải bọc thêm một lớp `where(fn ...)`, nếu không điều kiện nối bảng mất tác dụng và mọi dòng đều khớp.
- **Ngày và giờ.** `created_from`, `created_to` là ngày hoặc phút ở Việt Nam, còn `created_at` thường lưu theo UTC: đổi sang đầu ngày và đầu ngày kế tiếp (có giờ thì đầu phút và đầu phút kế tiếp) theo giờ Việt Nam rồi mới so sánh, không dùng `whereDate`.
- **Ký tự NUL và UTF-8 hỏng** làm PostgreSQL báo lỗi 500. Chặn bằng một middleware trả `422`.
- **PHP chỉ đọc file từ `POST`.** Nếu gửi file cùng biểu mẫu (`multipart`), dùng `POST /products/{id}` để cập nhật, không dùng `PUT`.
- **Giới hạn tải lên** nằm ở ba chỗ: `upload_max_filesize`, `post_max_size` và luật `max`. Đặt khớp nhau.
- **Thay file.** Lưu file mới, lưu bản ghi, rồi mới xóa file cũ. Khi ghi lên S3 thất bại, Laravel trả `false` chứ không báo lỗi, nên phải kiểm tra kết quả của `putFile`.
- **Xuất Excel.** Ô bắt đầu bằng `=` phải ghi dạng chữ (`DataType::TYPE_STRING`).
- **Quyền sửa tài khoản.** Không cho ai cấp quyền mà chính họ không có, hoặc sửa tài khoản có nhiều quyền hơn họ. Thiếu hai điều này, quyền "sửa người dùng" đồng nghĩa với toàn quyền.
- **Quyền sửa vai trò.** Cũng không cho ai **gỡ** khỏi vai trò một quyền mà chính họ không có. Nếu không, họ làm yếu vai trò của một tài khoản mạnh hơn, đặt lại mật khẩu của tài khoản đó, rồi chiếm được nó khi vai trò được sửa lại.
- **Luật `unique` không đủ.** Hai lần lưu cùng lúc đều qua được luật này. Thêm chỉ mục unique trong cơ sở dữ liệu (lỗi khi đó thành `409` theo bảng trên), hoặc khóa bằng `Cache::lock` bên ngoài transaction rồi kiểm tra lại.
- **Ngày trong bộ lọc.** Giới hạn khoảng, ví dụ từ năm 1900 đến 3000. Năm 0001 đổi sang UTC làm PostgreSQL báo lỗi, thành lỗi 500.
- **`return_to` sau khi đăng nhập.** Từ chối `//`, dấu `\`, `..` (cả dạng `%2e%2e`) và ký tự điều khiển.

## Chạy khi phát triển

```bash
PHP_CLI_SERVER_WORKERS=4 php artisan serve --no-reload
cd admin-ui && npm run dev
```

`--no-reload` cần cho cả hai việc: chạy nhiều tiến trình cùng lúc, và nhận biến môi trường đặt trên dòng lệnh (`DB_DATABASE=... php artisan serve --no-reload`). Riêng những biến Laravel đọc từ `$_ENV`, như `LARAVEL_STORAGE_PATH`, thì phải chạy máy chủ của PHP trực tiếp:

```bash
cd public && php -d variables_order=EGPCS -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
```

Trong `admin-ui/.env.development.local`: `VITE_API_MOCK=false` và `API_PROXY_TARGET=http://127.0.0.1:8000`.

## Kiểm tra trong CI

Chạy bộ test hợp đồng với chính ứng dụng Laravel, trên một cơ sở dữ liệu tạm có dữ liệu mẫu:

```yaml
- run: |
    cp .env.example .env && php artisan key:generate
    touch "$DB_DATABASE"
    php artisan migrate --force && php artisan db:seed --class=AdminPreviewSeeder
    PHP_CLI_SERVER_WORKERS=4 php artisan serve --no-reload > server.log 2>&1 &
    curl --silent --fail --retry 20 --retry-delay 1 --retry-connrefused http://127.0.0.1:8000/up
    cd admin-ui && npm run test:contract
  env:
    API_URL: http://127.0.0.1:8000/quan-tri/api/v1
    DB_CONNECTION: sqlite
    DB_DATABASE: ${{ runner.temp }}/contract.sqlite
    QUEUE_CONNECTION: sync # bộ test chờ một lần xuất file chạy xong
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
