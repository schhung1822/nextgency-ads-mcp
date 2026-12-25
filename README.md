# Landing page bán Ads MCP Simple — Nextgency

Next.js 16 (App Router) + shadcn/ui (base-nova) + Tailwind 4. Trang Việt Nam thanh toán chuyển khoản qua **SePay**; trang quốc tế `/global` thanh toán USD qua **PayPal**. Đơn được lưu vào MySQL, thông báo về **Lark**, deploy trên **Vercel**.

## Luồng

1. Khách bấm **Mua ngay** → điền họ tên, SĐT/Zalo, email (tài khoản GitHub **không bắt buộc** — khách không rành kỹ thuật có thể bỏ trống), có thể nhập **mã giảm giá** (xem mục **Mã giảm giá + hộp quà**) → `POST /api/orders`.
2. Server tạo mã đơn (`NGX` + 8 số), lưu đơn vào **MySQL** và trả về mã QR SePay (số tiền + nội dung đã điền sẵn).
3. Khách chuyển khoản → SePay gọi `POST /api/sepay/webhook` → server đối chiếu mã đơn + số tiền.
4. Đủ tiền → server **tự mời tài khoản GitHub của khách vào repo (quyền Read)**, đơn chuyển `paid`, gửi thẻ **Lark** (có trạng thái mời; lỗi thì thẻ đổi màu cam "CẦN MỜI GITHUB TAY"). Trang của khách tự chuyển sang màn hình "Thanh toán thành công": thông báo **nhân viên sẽ liên hệ hỗ trợ qua Zalo** (số khách đã đăng ký), trạng thái lời mời GitHub (nếu khách có điền), và nút nhắn tin **fanpage Nextgency** khi cần hỗ trợ thêm (`NEXT_PUBLIC_CONTACT_FANPAGE`, mặc định https://web.facebook.com/nextgency).
   Khách không điền GitHub → bỏ qua bước mời, thẻ Lark màu cam "LIÊN HỆ KHÁCH QUA ZALO (chưa có GitHub)"; cột `orders.github` lưu chuỗi rỗng, webhook `customer.github` là `""` và `githubInvite` là `skipped`.
5. Thiếu tiền → Lark cảnh báo, khách chuyển bù với cùng nội dung; dư/trùng → Lark cảnh báo để xử lý tay.

Giá lấy từ server ([lib/site.ts](lib/site.ts) → `SITE.price` = 1.999.000₫), client không gửi giá.

### Trang `/auto-ads-ai` (đăng ký tư vấn, không thanh toán)

Khách điền form → `POST /api/consult` → server gửi thẻ **Lark** "Đăng ký tư vấn mới" để đội ngũ liên hệ, đồng thời ghi một dòng vào bảng MySQL **`consult_leads`**. Không tạo đơn, không cần SePay. Lark là nơi đội ngũ nhận việc: thiếu `LARK_WEBHOOK_URL` hoặc Lark báo lỗi (sau 1 lần thử lại) thì khách thấy thông báo lỗi và được mời gửi lại, không báo "đã nhận" suông.

Bảng `consult_leads` (mỗi lượt gửi form là một dòng, giờ lưu theo UTC):

| Nhóm cột | Cột |
|---|---|
| Khách điền | `ref` (mã TV… trong thẻ Lark), `name`, `phone`, `email`, `business`, `ads_runner`, `ad_budget`, `interest` (mua Key Ads MCP hay thuê phòng marketing; form chỉ hỏi khi đã có người chạy quảng cáo, không hỏi thì ghi là thuê phòng marketing), `note` (thắc mắc / điều khách muốn được tư vấn, bắt buộc) |
| Dấu vết lượt truy cập | `client_ip`, `ip_source`, `user_agent`, `fbp`, `fbc`, `page_url` (địa chỉ trang kèm utm/fbclid), `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` |
| Trạng thái | `lark_notified_at` (trống = chưa báo được về Lark, cần liên hệ khách theo bảng), `created_at` |

Bảng được tự tạo ở lần ghi đầu tiên nếu chưa có; bảng tạo từ bản trước còn thiếu cột `interest` hoặc `note` thì ứng dụng tự thêm cột ở lần ghi đầu tiên (không bắt buộc chạy `npm run db:migrate`). Nếu tài khoản DB không có quyền `ALTER`, lượt đăng ký vẫn được ghi nhưng thiếu các cột đó (thông tin vẫn có trong thẻ Lark) cho tới khi chạy `npm run db:migrate` bằng tài khoản có quyền. Ghi bảng lỗi (chưa cấu hình `DATABASE_URL`, DB sập) không chặn việc nhận đăng ký: chỉ in log `[consult] … chưa ghi được vào bảng consult_leads`.

**IP của khách** ([lib/client-ip.ts](lib/client-ip.ts)): máy chủ đọc lần lượt các header `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip`, `true-client-ip`, `x-vercel-forwarded-for`, `forwarded` và chỉ nhận địa chỉ công khai. Nếu web chạy sau proxy không chuyển tiếp IP (khi đó `x-forwarded-for` chỉ là `::ffff:127.0.0.1`), máy chủ dùng IP do trình duyệt của khách tự tra qua Cloudflare (`/cdn-cgi/trace`, dự phòng ipify) và gửi kèm form. Cột `ip_source` cho biết nguồn: `header` hoặc `browser`. Đơn ở trang chủ (`order_tracking.client_ip`) cũng dùng cách này.

## Cấu hình

Sao chép `.env.example` → `.env.local` (local) hoặc nhập vào Vercel → Settings → Environment Variables.

| Biến | Ghi chú |
|---|---|
| `SEPAY_BANK`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME` | Tài khoản nhận tiền (đã liên kết SePay) |
| `SEPAY_WEBHOOK_API_KEY` | Khoá tự đặt, dán cùng giá trị bên SePay |
| `SEPAY_CODE_PREFIX` | Tiền tố mã đơn, mặc định `NGX` |
| `LARK_WEBHOOK_URL` / `LARK_WEBHOOK_SECRET` | Custom Bot của nhóm Lark (secret nếu bật ký) |
| `DATABASE_URL`, `DATABASE_SSL` | MySQL lưu đơn hàng (xem mục **MySQL** bên dưới) |
| `ADMIN_TOKEN`, `CRON_SECRET` | Khoá cho API admin (đổi trạng thái đơn tay) và cron nhặt đơn |
| `GITHUB_REPO`, `GITHUB_TOKEN` | Tự mời khách vào repo `org/repo` (token fine-grained, quyền Administration: Read and write). Trống = mời tay |
| `NEXT_PUBLIC_BOOKING_URL` | Link đặt lịch setup (Cal.com / Lark Calendar…). Trống = ẩn nút |
| `NEXT_PUBLIC_*` | URL site, Zalo/hotline/email hiển thị |

### Trang quốc tế `/global` + PayPal

Trang `/global` chỉ dùng tiếng Anh, có checkout PayPal và bốn trang chính sách tiếng Anh dùng chung thông tin pháp lý với trang mặc định:

- `/global/terms`
- `/global/privacy`
- `/global/payment-refund-policy`
- `/global/support-policy`

Thiết lập trong PayPal Developer → **Apps & Credentials**:

1. Tạo REST app bằng tài khoản PayPal Business; lấy Client ID và Secret cùng môi trường.
2. Điền `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=sandbox` để thử hoặc `live` để thu tiền thật.
3. Tạo webhook `https://<domain>/api/paypal/webhook`, chọn các event ghi trong `.env.example`, rồi điền `PAYPAL_WEBHOOK_ID`.
4. Đặt giá bằng `NEXT_PUBLIC_GLOBAL_PRICE_USD` (mặc định `79`) và email hỗ trợ bằng `NEXT_PUBLIC_GLOBAL_CONTACT_EMAIL`.
5. Chạy `npm run db:migrate`, deploy lại, rồi thanh toán thử trong PayPal Sandbox trước khi chuyển sang Live.

Client ID là biến public; Secret và Webhook ID chỉ được đặt ở server/Vercel. Giá được server tạo trực tiếp khi gọi PayPal Orders v2, không nhận từ trình duyệt. Webhook được xác minh chữ ký và capture được ghi chống trùng theo `capture_id`.

### SePay
- Tích hợp WebHooks → Thêm webhook: URL `https://<domain>/api/sepay/webhook`, sự kiện **Có tiền vào**, kiểu chứng thực **API Key** = `SEPAY_WEBHOOK_API_KEY`.
- (Khuyến nghị) Cấu hình công ty → Cấu trúc mã thanh toán: tiền tố trùng `SEPAY_CODE_PREFIX`.
- Webhook trả `{"success": true}` (HTTP 200); lỗi tạm thời trả 5xx để SePay gọi lại. Mỗi giao dịch chỉ xử lý một lần.

## MySQL (lưu đơn hàng)

Thiếu `DATABASE_URL` thì `POST /api/orders` trả 503 (từ chối tạo đơn) để không nhận tiền mà mất thông tin khách.

### Cài MySQL trên VPS (Ubuntu)
```bash
sudo apt update && sudo apt install -y mysql-server
sudo mysql -e "CREATE DATABASE nextgency CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
# Tạo user RIÊNG chỉ có quyền trên DB này, bắt buộc kết nối TLS
sudo mysql -e "CREATE USER 'nextgency_app'@'%' IDENTIFIED BY 'MAT_KHAU_DAI_NGAU_NHIEN' REQUIRE SSL;
               GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX ON nextgency.* TO 'nextgency_app'@'%'; FLUSH PRIVILEGES;"
```
Vercel không có IP cố định, nên VPS phải cho phép kết nối từ Internet tới cổng 3306. Hãy làm đủ các điều sau:
- `bind-address = 0.0.0.0` trong cấu hình MySQL, mở cổng 3306 ở firewall (`ufw allow 3306/tcp`).
- **Bắt buộc TLS** (`REQUIRE SSL` như trên; MySQL 8 tự tạo chứng chỉ, dùng `DATABASE_SSL=true` + `DATABASE_SSL_REJECT_UNAUTHORIZED=false` nếu chứng chỉ tự ký).
- Mật khẩu dài ngẫu nhiên, user chỉ có quyền trên đúng DB `nextgency`, cân nhắc đổi cổng khác 3306 và cài `fail2ban`.
- Nếu dùng Vercel Pro + Static IPs thì chỉ cho phép đúng các IP đó trong firewall.

### Tạo bảng
Điền `DATABASE_URL` vào `.env` rồi chạy: `npm run db:migrate` (đọc [db/schema.sql](db/schema.sql); an toàn khi chạy lại). Hoặc dán file đó vào phpMyAdmin/Adminer.

Các bảng chính: `orders` (đơn + trạng thái), `discount_codes` (mã giảm giá + hộp quà), `sepay_transactions` (giao dịch ngân hàng), `paypal_transactions` (PayPal capture), `consult_leads` (đăng ký tư vấn ở `/auto-ads-ai`), `rate_limits` và `order_tracking`. Mỗi mã giao dịch/capture chỉ được xử lý một lần.

### Trạng thái đơn (`orders.status`)
| Giá trị | Ý nghĩa |
|---|---|
| `pending` | Chờ thanh toán |
| `underpaid` | Khách chuyển thiếu (số tiền cộng dồn trong `paid_amount`) |
| `paid` | Thanh toán thành công (`paid_via` = `sepay`, `paypal` hoặc `manual`) |
| `cancelled` | Đã hủy (tiền vào đơn này sẽ báo Lark để đối soát tay) |

### Xác nhận thanh toán thủ công
Đổi đơn sang `paid` bằng **một trong ba cách** — hệ thống sẽ chạy đủ các bước còn lại như thanh toán thật
(mời GitHub → thẻ Lark → webhook `order.paid`):

1. **Sửa trực tiếp trong DB** (phpMyAdmin/Adminer/TablePlus): `UPDATE orders SET status='paid' WHERE code='NGX12345678';`
   Hệ thống nhặt đơn trong vòng ~1 phút (cron) hoặc ngay khi khách mở lại trang thanh toán.
2. **API admin** (chạy ngay, có ghi chú):
   ```bash
   curl -X POST https://<domain>/api/admin/orders/NGX12345678/status \
     -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
     -d '{"status":"paid","note":"Đã đối soát sao kê"}'
   ```
3. Xem danh sách: `GET /api/admin/orders?status=pending&q=email-hoac-sdt` (cùng header).

Các bước hậu thanh toán an toàn khi chạy lại: mỗi bước có cột đánh dấu (`invite_status`, `lark_notified_at`, `hook_paid_*`, `fulfill_state`) nên không mời/gửi trùng.
`paid_at`, `paid_amount`, `paid_via` được tự điền nếu bạn chỉ đổi mỗi cột `status`.

### Cron nhặt đơn
Gọi `GET /api/cron/fulfill` mỗi phút (cần header `Authorization: Bearer <ADMIN_TOKEN hoặc CRON_SECRET>`). Chọn một:
- **Crontab trên VPS** (miễn phí, khuyến nghị): `* * * * * curl -s -H "Authorization: Bearer ADMIN_TOKEN" https://<domain>/api/cron/fulfill >/dev/null`
- **Vercel Cron** (gói Pro): tạo `vercel.json` `{ "crons": [{ "path": "/api/cron/fulfill", "schedule": "* * * * *" }] }` và đặt `CRON_SECRET`.

## Mã giảm giá + hộp quà

Không có trang quản trị: thêm, sửa, tắt mã **trực tiếp trong bảng `discount_codes`** (phpMyAdmin/Adminer/TablePlus). Mã chỉ áp dụng cho đơn mua Ads MCP Simple ở **trang chủ `/` (thanh toán VND)**; trang `/en`, `/global` (PayPal) không có ô nhập mã.

Bảng được tạo khi chạy `npm run db:migrate`; nếu chưa chạy, ứng dụng tự tạo bảng và tự thêm 2 cột `discount_code`, `discount_amount` vào `orders` ở lần đầu cần tới (tài khoản DB phải có quyền `CREATE`, `ALTER`).

| Cột | Ý nghĩa |
|---|---|
| `code` | Mã khách nhập: chữ không dấu, số, `-`, `_` (2–40 ký tự). Không phân biệt hoa thường, khách gõ thừa dấu cách vẫn nhận |
| `type`, `value` | `percent` + số % (1–100), hoặc `fixed` + số đồng được giảm |
| `max_uses` | Số đơn **đã thanh toán** tối đa được dùng mã. `NULL` = không giới hạn |
| `starts_at`, `expires_at` | Thời gian áp dụng, nhập theo **giờ Việt Nam**. `NULL` = áp dụng ngay / không hết hạn |
| `active` | `0` = tạm tắt mã |
| `note` | Ghi chú nội bộ (mã cho ai, chiến dịch nào), khách không thấy |
| `gift_enabled`, `gift_title`, `gift_description` | Hộp quà ở góc trang chủ (xem bên dưới) |

```sql
-- Giảm 10%, không giới hạn lượt, không hết hạn
INSERT INTO discount_codes (code, type, value) VALUES ('GIAM10', 'percent', 10);
-- Giảm 500.000đ, tối đa 50 đơn, hết hạn cuối ngày 28/02/2027 (giờ Việt Nam)
INSERT INTO discount_codes (code, type, value, max_uses, expires_at, note)
  VALUES ('TET500K', 'fixed', 500000, 50, '2027-02-28 23:59:59', 'Khuyến mãi Tết');
-- Tắt mã
UPDATE discount_codes SET active = 0 WHERE code = 'GIAM10';
-- Xem mã nào đã được dùng bao nhiêu đơn
SELECT discount_code, COUNT(*) AS so_don, SUM(discount_amount) AS tong_giam
  FROM orders WHERE status = 'paid' AND discount_code IS NOT NULL GROUP BY discount_code;
```

Cách hoạt động:

- Khách gõ mã rồi bấm **Áp dụng** (`GET /api/discount/check?code=…`) để xem giá mới; khách gõ mã mà không bấm Áp dụng thì mã vẫn được tính khi gửi form. Mã sai, hết hạn, hết lượt → báo lỗi ngay tại ô nhập, không tạo đơn.
- Số tiền giảm do **server tính** khi tạo đơn và lưu vào `orders.discount_code`, `orders.discount_amount`; `orders.amount` là số tiền khách phải chuyển (đã trừ giảm giá). Mã QR, thẻ Lark và webhook đều dùng số này.
- Lượt dùng đếm theo **đơn đã thanh toán** (không có cột đếm riêng): đơn tạo rồi bỏ không chiếm lượt. Vì vậy nếu nhiều khách cùng tạo đơn ở những lượt cuối rồi đều thanh toán, số đơn dùng mã có thể vượt `max_uses` một chút.
- Khách luôn phải chuyển tối thiểu **10.000₫** để hệ thống tự xác nhận đơn, nên mã giảm 100% hoặc giảm nhiều hơn giá bán sẽ được tính thành "giá bán − 10.000₫".
- Chống dò mã: mỗi IP được thử 20 lần / 10 phút.

### Hộp quà ở góc trang chủ

Bật `gift_enabled = 1` cho một mã thì trang chủ hiện hộp quà nổi ở góc dưới bên phải. Khách bấm vào sẽ thấy tiêu đề, mô tả, mã giảm giá (có nút sao chép) và nút **Dùng mã ngay** (mở form mua với mã đã điền sẵn).

```sql
-- Bật hộp quà + đặt tiêu đề, mô tả
UPDATE discount_codes
   SET gift_enabled = 1,
       gift_title = 'Quà Tết cho bạn',
       gift_description = 'Giảm 500.000đ khi mua Ads MCP Simple trong tháng 2.'
 WHERE code = 'TET500K';
-- Tắt hộp quà (mã vẫn dùng được nếu khách tự gõ)
UPDATE discount_codes SET gift_enabled = 0 WHERE code = 'TET500K';
```

- `gift_title` để `NULL` thì dùng tiêu đề mặc định "Quà tặng dành cho bạn"; `gift_description` để `NULL` thì không hiện mô tả (mô tả xuống dòng được). Số tiền giảm, giá còn lại và hạn dùng được tự ghi bên dưới mã.
- Hộp quà chỉ hiện khi mã **còn dùng được** (`active = 1`, trong thời hạn, còn lượt). Mã hết hạn hoặc hết lượt thì hộp quà tự ẩn.
- Nhiều mã cùng bật `gift_enabled` thì hiện mã tạo sau cùng (`created_at` mới nhất).
- Thay đổi trong DB có hiệu lực trên trang sau tối đa **30 giây** (server nhớ tạm kết quả để không truy vấn DB ở mỗi lượt xem trang).

## Webhook gửi đi (gửi email cho khách)
Đặt URL trong `.env` để hệ thống bắn dữ liệu sang n8n/Make/Zapier/server riêng của bạn:

| Biến | Khi nào gửi | Event |
|---|---|---|
| `WEBHOOK_ORDER_CREATED_URL` | Khách đăng ký (đã tạo đơn, chưa thanh toán) | `order.created` |
| `WEBHOOK_ORDER_PAID_URL` | Thanh toán thành công (sau khi đã mời GitHub) | `order.paid` |

POST JSON, header: `X-Webhook-Event`, `X-Webhook-Id` (`<mã đơn>:<event>` — dùng chống xử lý trùng), `X-Webhook-Timestamp`, và `X-Webhook-Signature: sha256=<hex>` nếu có `WEBHOOK_SECRET`
(`HMAC_SHA256(secret, timestamp + "." + rawBody)`). Trả 2xx = nhận xong; lỗi thì thử lại 3 lần (0s, 2s, 5s). `order.paid` gửi thất bại hoàn toàn → Lark báo cam để bạn gửi tay.

Ví dụ `order.paid`:
```json
{
  "event": "order.paid",
  "id": "NGX12345678:order.paid",
  "occurredAt": "2026-11-20T03:21:09.000Z",
  "product": { "name": "Ads MCP Simple", "price": 1999000, "currency": "VND" },
  "order": { "code": "NGX12345678", "amount": 1999000, "status": "paid", "createdAt": "…", "paidAt": "…", "paidAmount": 1999000 },
  "customer": { "name": "…", "phone": "…", "email": "…", "github": "…", "note": "…" },
  "links": { "site": "https://…", "guide": "https://…/#huong-dan", "booking": "https://…" },
  "githubInvite": "invited",
  "transaction": { "id": "…", "reference": "…", "gateway": "…", "time": "…", "content": "…" }
}
```
`order.created` có cùng cấu trúc nhưng `status: "pending"`, không có `githubInvite` và `transaction`.

Trong `order` còn có `discountCode` (mã giảm giá khách dùng, `null` nếu không dùng) và `discountAmount` (số tiền được giảm, `0` nếu không dùng); `order.amount` là số tiền sau giảm, giá gốc = `amount + discountAmount`.

Xác minh chữ ký (Node):
```js
const expected = "sha256=" + crypto.createHmac("sha256", SECRET).update(`${ts}.${rawBody}`).digest("hex");
const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
```

## Đo lường: Google Tag Manager + Meta Pixel / Conversions API

| Biến | Ghi chú |
|---|---|
| `NEXT_PUBLIC_GTM_ID` | Container GTM, mặc định `GTM-55BSJ6HH`. Đặt rỗng = tắt |
| `NEXT_PUBLIC_META_PIXEL_ID` | ID Dataset/Pixel của Meta. Trống = tắt Pixel + Conversions API |
| `META_CAPI_ACCESS_TOKEN` | Token Conversions API (bí mật, chỉ phía server). Trống = chỉ chạy Pixel trình duyệt |
| `META_CAPI_TEST_EVENT_CODE` | (tuỳ chọn) mã tab *Test events* của Events Manager; chạy thật thì để trống |

`NEXT_PUBLIC_*` được nhúng lúc build — thêm/đổi xong phải **deploy lại** trên Vercel.
Bảng `order_tracking` (trong `db/schema.sql`) lưu `_fbp`, `_fbc`, IP, user-agent lúc tạo đơn; chạy `npm run db:migrate` để tạo (chưa chạy thì vẫn gửi được sự kiện, chỉ thiếu các trường này).

**Hai sự kiện** (gửi cả từ trình duyệt lẫn máy chủ với cùng `event_id` nên Meta tự gộp, không đếm đôi; máy chủ đảm bảo vẫn có sự kiện khi khách đóng trang sau khi chuyển khoản):

| Thời điểm | dataLayer (GTM / GA4) | Meta | `event_id` |
|---|---|---|---|
| Hoàn tất đăng ký — đơn vừa được tạo, chờ thanh toán | `complete_registration` | `CompleteRegistration` | `reg_<mã đơn>` |
| Hoàn tất thanh toán — nhận đủ tiền | `purchase` (chuẩn GA4 ecommerce: `transaction_id`, `value`, `currency`, `items`) | `Purchase` (`value`, `currency` VND) | `purchase_<mã đơn>` |

Trong GTM: tạo trigger kiểu *Custom Event* với tên `complete_registration` và `purchase`, gắn vào tag *GA4 Event* (hoặc tag Google Ads…). Nếu đã đặt `NEXT_PUBLIC_META_PIXEL_ID` thì **đừng** thêm tag Meta Pixel trong GTM (đã được cài trực tiếp trong code).
Email, SĐT, họ tên gửi cho Meta qua Conversions API đều được băm SHA-256. Nội dung chi tiết đã được ghi trong trang Quyền riêng tư.
Riêng `/global`, GTM, Meta Pixel và các event trình duyệt/server chỉ chạy khi khách chọn **Accept all**; lựa chọn **Reject non-essential** không tải các công cụ đo lường.

## Chạy local
```bash
npm install
npm run db:migrate   # lần đầu: tạo bảng MySQL (cần DATABASE_URL trong .env)
npm run dev          # http://localhost:3000
```
Thử webhook:
```bash
curl -X POST http://localhost:3000/api/sepay/webhook \
  -H "Authorization: Apikey $SEPAY_WEBHOOK_API_KEY" -H "Content-Type: application/json" \
  -d '{"id":1,"gateway":"MBBank","content":"NGX12345678","transferType":"in","transferAmount":1999000}'
```

## Sau khi khách thanh toán
- Màn hình của khách báo "sẽ có người liên hệ qua Zalo" → **hãy chủ động nhắn/gọi Zalo cho khách** theo SĐT trong thẻ Lark để hẹn buổi setup.
- Nếu đã cấu hình `GITHUB_*` và khách có điền GitHub: khách được mời tự động.
- Khách không điền GitHub: thẻ Lark nhắc hướng dẫn khách tạo tài khoản rồi mời tay vào repo (quyền Read).
- Thẻ Lark màu **cam** ("CẦN MỜI GITHUB TAY") nghĩa là tự mời lỗi/chưa bật → mời tay tên GitHub trong thẻ (quyền Read).
- Lúc đặt hàng, tên GitHub được kiểm tra và khách xác nhận bằng avatar để tránh mời nhầm người.
- Lời mời GitHub hết hạn sau 7 ngày; nếu khách quên Accept, mời lại bằng cách gọi lại webhook hoặc mời tay.
