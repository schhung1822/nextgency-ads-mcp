-- ============================================================================
-- Schema cho landing page Ads MCP Simple — MySQL 8 / MariaDB 10.6+ (đã test cả hai)
--
-- CÁCH NHẬP:
--  • phpMyAdmin / Adminer: chọn DB (vd "nextgency") -> tab Import -> chọn file này
--    (bộ ký tự: utf-8) -> Go.
--  • Dòng lệnh:  mysql -u USER -p nextgency < db/schema.sql
--  • Hoặc:       npm run db:migrate   (đọc DATABASE_URL trong .env)
-- File chạy lại nhiều lần vẫn an toàn (CREATE TABLE IF NOT EXISTS).
--
-- Chưa có DB thì tạo trước (chạy bằng tài khoản root):
--   CREATE DATABASE nextgency CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--
-- Tất cả DATETIME lưu theo UTC. Riêng starts_at / expires_at của bảng discount_codes (bạn tự nhập tay)
-- tính theo GIỜ VIỆT NAM.
-- ============================================================================

CREATE TABLE IF NOT EXISTS orders (
  code               VARCHAR(20)  NOT NULL,
  status             ENUM('pending','underpaid','paid','cancelled') NOT NULL DEFAULT 'pending'
                     COMMENT 'pending=chờ thanh toán, underpaid=chuyển thiếu, paid=thành công, cancelled=đã hủy',

  -- thông tin khách
  name               VARCHAR(120) NOT NULL,
  phone              VARCHAR(20)  NOT NULL,
  email              VARCHAR(160) NOT NULL,
  github             VARCHAR(60)  NOT NULL,
  note               TEXT         NULL,

  -- chỉ dùng cho đăng ký tư vấn ở trang /auto-ads-ai (plan "ads-mcp"); NULL ở đơn trang chủ
  business           VARCHAR(40)  NULL COMMENT 'Lĩnh vực kinh doanh (slug, xem lib/order-schema.ts)',
  ads_runner         VARCHAR(40)  NULL COMMENT 'Hiện quảng cáo đang do ai chạy (slug)',
  ad_budget          VARCHAR(40)  NULL COMMENT 'Mức chi quảng cáo mỗi tháng (slug)',

  -- tiền (theo đơn vị nhỏ nhất của `currency`: VND = đồng, USD = cent, vd 7900 = $79.00)
  currency           CHAR(3)      NOT NULL DEFAULT 'VND' COMMENT 'VND = trang tiếng Việt (SePay), USD = trang /global (PayPal)',
  amount             INT UNSIGNED NOT NULL COMMENT 'Số tiền cần thanh toán, ĐÃ TRỪ giảm giá (đơn vị nhỏ nhất của currency)',
  discount_code      VARCHAR(40)  NULL COMMENT 'Mã giảm giá đã áp dụng (bảng discount_codes); NULL = không dùng mã',
  discount_amount    INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Số tiền được giảm; giá gốc = amount + discount_amount',
  paid_amount       INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Số tiền đã nhận (cộng dồn)',
  paid_at            DATETIME     NULL,
  paid_via           ENUM('sepay','manual','paypal') NULL COMMENT 'sepay=tự động, paypal=PayPal, manual=admin xác nhận tay',
  transaction_id     VARCHAR(64)  NULL COMMENT 'Mã giao dịch SePay / mã capture PayPal gần nhất',
  consent_at         DATETIME     NULL,

  -- chỉ dùng cho đơn quốc tế (PayPal)
  country            CHAR(5)      NULL COMMENT 'Mã quốc gia khách chọn (ISO 2 ký tự hoặc OTHER)',
  marketing_opt_in   TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'Khách đồng ý nhận email giới thiệu',
  track_consent      TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '0 = khách chưa đồng ý cookie đo lường: không báo Meta Conversions API',
  paypal_order_id    VARCHAR(40)  NULL,
  paypal_capture_id  VARCHAR(40)  NULL,
  payer_email        VARCHAR(160) NULL COMMENT 'Email tài khoản PayPal của người trả tiền',

  -- các bước sau thanh toán (hệ thống tự cập nhật)
  fulfill_state      ENUM('pending','processing','done') NOT NULL DEFAULT 'pending'
                     COMMENT 'Đã chạy các bước hậu thanh toán chưa (mời GitHub, Lark, webhook)',
  fulfill_started_at DATETIME     NULL,
  invite_status      ENUM('invited','already','error','skipped') NULL,
  invite_message     VARCHAR(300) NULL,
  invite_at          DATETIME     NULL,
  lark_notified_at   DATETIME     NULL,
  hook_paid_ok       TINYINT(1)   NULL,
  hook_paid_at       DATETIME     NULL,
  hook_paid_attempts TINYINT UNSIGNED NULL,
  hook_paid_error    VARCHAR(200) NULL,

  admin_note         VARCHAR(255) NULL,
  created_at         DATETIME     NOT NULL,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (code),
  KEY idx_status_created (status, created_at),
  KEY idx_fulfill (status, fulfill_state),
  KEY idx_email (email),
  KEY idx_paypal_order (paypal_order_id),
  KEY idx_discount (discount_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mã giảm giá cho đơn mua Ads MCP Simple ở trang chủ (thanh toán VND). Không có trang quản trị:
-- thêm / sửa / tắt mã trực tiếp trong bảng này. Ứng dụng tự tạo bảng ở lần đầu có khách nhập mã nếu chưa có —
-- giữ đồng bộ với lib/discounts.ts.
--
-- Thêm mã (các cột không ghi ra sẽ lấy mặc định: không giới hạn lượt, không hết hạn, đang bật):
--   INSERT INTO discount_codes (code, type, value) VALUES ('GIAM10', 'percent', 10);          -- giảm 10%
--   INSERT INTO discount_codes (code, type, value, max_uses, expires_at, note)
--     VALUES ('TET500K', 'fixed', 500000, 50, '2027-02-28 23:59:59', 'Khuyến mãi Tết');      -- giảm 500.000đ, 50 lượt
-- Tắt mã:  UPDATE discount_codes SET active = 0 WHERE code = 'GIAM10';
-- Xem số lượt đã dùng (đơn đã thanh toán):
--   SELECT discount_code, COUNT(*) AS so_don, SUM(discount_amount) AS tong_giam
--     FROM orders WHERE status = 'paid' AND discount_code IS NOT NULL GROUP BY discount_code;
--
-- HỘP QUÀ ở góc trang chủ: bật gift_enabled = 1 cho một mã thì trang chủ hiện hộp quà, khách bấm vào sẽ thấy
-- tiêu đề + mô tả + mã đó và nút dùng mã ngay. Tắt hộp quà: gift_enabled = 0 (mã vẫn dùng được nếu khách tự gõ).
--   UPDATE discount_codes SET gift_enabled = 1, gift_title = 'Quà Tết cho bạn',
--     gift_description = 'Giảm 500.000đ khi mua Ads MCP Simple trong tháng 2.' WHERE code = 'TET500K';
--   UPDATE discount_codes SET gift_enabled = 0 WHERE code = 'TET500K';
-- Hộp quà chỉ hiện khi mã còn dùng được (đang bật, trong thời hạn, còn lượt). Nhiều mã cùng bật thì hiện mã tạo
-- sau cùng. Thay đổi có hiệu lực trên trang sau tối đa 30 giây.
--
-- Lượt dùng được đếm từ các đơn ĐÃ THANH TOÁN trong bảng orders (không có cột đếm riêng).
-- Khách luôn phải chuyển tối thiểu 10.000đ để hệ thống tự xác nhận đơn, nên mã không giảm được về 0đ.
CREATE TABLE IF NOT EXISTS discount_codes (
  code        VARCHAR(40)  NOT NULL COMMENT 'Mã khách nhập: chữ không dấu, số, gạch ngang, gạch dưới (2-40 ký tự), không phân biệt hoa thường',
  type        ENUM('percent','fixed') NOT NULL COMMENT 'percent = giảm theo %, fixed = giảm số tiền cố định',
  value       INT UNSIGNED NOT NULL COMMENT 'percent: số % (1-100) · fixed: số đồng được giảm',
  max_uses    INT UNSIGNED NULL COMMENT 'Số đơn ĐÃ THANH TOÁN tối đa được dùng mã. NULL = không giới hạn',
  starts_at   DATETIME     NULL COMMENT 'Bắt đầu áp dụng, GIỜ VIỆT NAM. NULL = áp dụng ngay',
  expires_at  DATETIME     NULL COMMENT 'Hết hạn, GIỜ VIỆT NAM. NULL = không hết hạn',
  active      TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '0 = tạm tắt mã',
  note        VARCHAR(255) NULL COMMENT 'Ghi chú nội bộ (mã cho ai, chiến dịch nào)',
  gift_enabled     TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 = hiện mã này trong hộp quà ở góc trang chủ',
  gift_title       VARCHAR(120) NULL COMMENT 'Tiêu đề trong hộp quà. NULL = tiêu đề mặc định',
  gift_description VARCHAR(500) NULL COMMENT 'Mô tả trong hộp quà (xuống dòng được). NULL = không hiện mô tả',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sổ giao dịch ngân hàng nhận từ SePay (kể cả giao dịch không khớp đơn). Khoá chính = id giao dịch SePay
-- để mỗi giao dịch chỉ được xử lý một lần dù SePay gọi lại webhook.
CREATE TABLE IF NOT EXISTS sepay_transactions (
  id             VARCHAR(64)  NOT NULL,
  order_code     VARCHAR(20)  NULL,
  amount         BIGINT       NOT NULL,
  gateway        VARCHAR(60)  NULL,
  reference_code VARCHAR(100) NULL,
  content        VARCHAR(500) NULL,
  tx_time        VARCHAR(30)  NULL COMMENT 'Thời gian giao dịch do SePay gửi (giờ VN, dạng chuỗi)',
  raw            JSON         NULL,
  created_at     DATETIME     NOT NULL,
  PRIMARY KEY (id),
  KEY idx_order (order_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sổ giao dịch PayPal (mỗi lần capture thành công = một dòng). Khoá chính = mã capture của PayPal để mỗi giao dịch
-- chỉ được xử lý một lần dù khách bấm lại hay PayPal gửi webhook nhiều lần.
CREATE TABLE IF NOT EXISTS paypal_transactions (
  capture_id       VARCHAR(40)  NOT NULL,
  order_code       VARCHAR(20)  NOT NULL,
  paypal_order_id  VARCHAR(40)  NULL,
  amount           BIGINT       NOT NULL COMMENT 'Đơn vị nhỏ nhất (cent)',
  currency         CHAR(3)      NOT NULL,
  status           VARCHAR(24)  NOT NULL,
  payer_email      VARCHAR(160) NULL,
  tx_time          VARCHAR(40)  NULL COMMENT 'Thời gian PayPal ghi nhận (ISO 8601)',
  raw              JSON         NULL,
  created_at       DATETIME     NOT NULL,
  PRIMARY KEY (capture_id),
  KEY idx_order (order_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ngữ cảnh trình duyệt lúc khách tạo đơn, dùng để báo sự kiện Purchase về Meta (Conversions API)
-- khi khách đã đóng trang. Chỉ được ghi khi đã cấu hình META_CAPI_ACCESS_TOKEN.
CREATE TABLE IF NOT EXISTS order_tracking (
  order_code VARCHAR(20)  NOT NULL,
  fbp        VARCHAR(120) NULL COMMENT 'Cookie _fbp của Meta Pixel',
  fbc        VARCHAR(320) NULL COMMENT 'Cookie _fbc / fbclid của Meta',
  client_ip  VARCHAR(64)  NULL,
  user_agent VARCHAR(400) NULL,
  created_at DATETIME     NOT NULL,
  PRIMARY KEY (order_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sổ đăng ký tư vấn của trang /auto-ads-ai: mỗi lượt gửi form là một dòng (thông tin khách điền + dấu vết lượt
-- truy cập). Ứng dụng tự tạo bảng này ở lần ghi đầu tiên nếu chưa có — giữ đồng bộ với lib/consult-leads.ts.
CREATE TABLE IF NOT EXISTS consult_leads (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref              VARCHAR(20)   NOT NULL COMMENT 'Mã đăng ký hiện trong thẻ Lark, vd TV12345678',
  name             VARCHAR(120)  NOT NULL,
  phone            VARCHAR(20)   NOT NULL,
  email            VARCHAR(160)  NULL,
  business         VARCHAR(80)   NULL COMMENT 'Lĩnh vực kinh doanh (chữ hiển thị)',
  ads_runner       VARCHAR(80)   NULL COMMENT 'Quảng cáo đang do ai chạy (chữ hiển thị)',
  ad_budget        VARCHAR(80)   NULL COMMENT 'Tiền quảng cáo mỗi tháng (chữ hiển thị)',
  interest         VARCHAR(80)   NULL COMMENT 'Khách muốn mua Key Ads MCP hay thuê phòng marketing (chữ hiển thị)',
  note            VARCHAR(500)  NULL COMMENT 'Thắc mắc / điều khách muốn được tư vấn',
  client_ip        VARCHAR(64)   NULL COMMENT 'IP công khai của khách',
  ip_source        VARCHAR(10)   NULL COMMENT 'header = máy chủ đọc từ proxy/CDN, browser = trình duyệt tự tra',
  user_agent       VARCHAR(400)  NULL,
  fbp              VARCHAR(120)  NULL COMMENT 'Cookie _fbp của Meta Pixel',
  fbc              VARCHAR(320)  NULL COMMENT 'Cookie _fbc / fbclid của Meta',
  page_url         VARCHAR(1000) NULL COMMENT 'Địa chỉ trang lúc gửi form (kèm utm, fbclid)',
  referrer         VARCHAR(500)  NULL COMMENT 'Trang đưa khách tới',
  utm_source       VARCHAR(150)  NULL,
  utm_medium       VARCHAR(150)  NULL,
  utm_campaign     VARCHAR(150)  NULL,
  utm_content      VARCHAR(150)  NULL,
  utm_term         VARCHAR(150)  NULL,
  lark_notified_at DATETIME      NULL COMMENT 'NULL = chưa báo được về Lark, cần liên hệ khách theo bảng này',
  created_at       DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY idx_ref (ref),
  KEY idx_created (created_at),
  KEY idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Giới hạn tần suất (chống spam tạo đơn)
CREATE TABLE IF NOT EXISTS rate_limits (
  k   VARCHAR(120) NOT NULL,
  w   BIGINT       NOT NULL,
  c   INT UNSIGNED NOT NULL DEFAULT 1,
  ts  INT UNSIGNED NOT NULL,
  PRIMARY KEY (k, w),
  KEY idx_ts (ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
