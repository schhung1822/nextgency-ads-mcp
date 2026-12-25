import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { DISCOUNT_CODE_RE, normalizeDiscountCode } from "@/lib/order-schema";

/**
 * Mã giảm giá cho đơn mua Ads MCP Simple ở trang chủ (thanh toán VND) — bảng `discount_codes` trên MySQL.
 * Không có trang quản trị: thêm / sửa / tắt mã trực tiếp trong bảng (xem db/schema.sql và README).
 *
 * Số lượt đã dùng không lưu thành cột riêng mà đếm từ bảng `orders` (đơn ĐÃ THANH TOÁN có gắn mã), nên luôn đúng
 * dù đơn thành "paid" nhờ SePay, API admin hay sửa tay trong DB. Đơn tạo rồi bỏ không thanh toán không tốn lượt.
 * Hệ quả: nếu nhiều khách cùng tạo đơn khi mã chỉ còn ít lượt rồi đều thanh toán thì số lượt có thể vượt `max_uses`.
 */

export type DiscountReason = "not_found" | "not_started" | "expired" | "used_up";

export type DiscountResult =
  | { ok: true; code: string; /** Số tiền được giảm. */ discount: number; /** Số tiền còn phải trả. */ amount: number }
  | { ok: false; reason: DiscountReason };

/** Thông báo cho khách (tiếng Việt) theo lý do mã không dùng được. */
export const DISCOUNT_ERROR_VI: Record<DiscountReason, string> = {
  not_found: "Mã giảm giá không đúng. Vui lòng kiểm tra lại.",
  not_started: "Mã giảm giá chưa đến thời gian áp dụng.",
  expired: "Mã giảm giá đã hết hạn.",
  used_up: "Mã giảm giá đã hết lượt sử dụng.",
};

/**
 * Số tiền tối thiểu khách vẫn phải chuyển sau khi giảm (đồng). Đơn được xác nhận tự động khi có tiền vào,
 * nên không cho mã giảm về 0đ; muốn tặng hẳn thì đổi `orders.status` sang 'paid' bằng tay.
 */
export const MIN_PAYABLE = 10_000;

// Giữ đồng bộ với khối `discount_codes` trong db/schema.sql.
const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS discount_codes (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// starts_at / expires_at do người quản lý nhập tay theo giờ Việt Nam (UTC+7, không đổi giờ mùa) → so với "bây giờ"
// cũng tính theo giờ Việt Nam, ngay trong MySQL để không phụ thuộc múi giờ của kết nối hay của máy chủ web.
const LOOKUP_SQL = `SELECT code, type, value, max_uses, active,
    (starts_at IS NOT NULL AND starts_at > UTC_TIMESTAMP() + INTERVAL 7 HOUR) AS not_started,
    (expires_at IS NOT NULL AND expires_at <= UTC_TIMESTAMP() + INTERVAL 7 HOUR) AS expired
  FROM discount_codes WHERE code = ? LIMIT 1`;

type CodeRow = RowDataPacket & {
  code: string;
  type: string;
  value: number;
  max_uses: number | null;
  active: number;
  not_started: number;
  expired: number;
};

const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

/** Chưa chạy `npm run db:migrate`: tạo sẵn bảng trống để có chỗ thêm mã. Không throw. */
async function createTable() {
  await db()
    .query(CREATE_TABLE_SQL)
    .catch((err) => console.error("[discount] chưa tạo được bảng discount_codes, cần chạy `npm run db:migrate`:", (err as Error).message));
}

async function findCode(code: string): Promise<CodeRow | null> {
  try {
    const [rows] = await db().execute<CodeRow[]>(LOOKUP_SQL, [code]);
    return rows[0] ?? null;
  } catch (e) {
    if (errCode(e) !== "ER_NO_SUCH_TABLE") throw e;
    await createTable(); // bảng chưa có thì cũng chưa có mã nào
    return null;
  }
}

/** Số đơn đã thanh toán có dùng mã này. */
async function paidUses(code: string): Promise<number> {
  try {
    const [rows] = await db().execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS n FROM orders WHERE discount_code = ? AND status = 'paid'",
      [code],
    );
    return Number(rows[0]?.n ?? 0);
  } catch (e) {
    // Bảng `orders` tạo từ bản trước chưa có cột discount_code = chưa đơn nào dùng mã.
    if (errCode(e) === "ER_BAD_FIELD_ERROR") return 0;
    throw e;
  }
}

/** Số tiền được giảm trên giá `price` (đồng), đã chặn để khách vẫn phải trả ít nhất MIN_PAYABLE. */
export function computeDiscount(type: string, value: number, price: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const raw = type === "percent" ? Math.floor((price * Math.min(value, 100)) / 100) : type === "fixed" ? Math.floor(value) : 0;
  return Math.max(0, Math.min(raw, price - MIN_PAYABLE));
}

/**
 * Tra mã khách nhập và tính số tiền giảm trên giá `price`. Lỗi DB thì throw (bên gọi tự báo lỗi cho khách).
 * Chỉ dùng kết quả này để tính tiền — không bao giờ nhận số tiền giảm từ client.
 */
export async function resolveDiscount(rawCode: string, price: number): Promise<DiscountResult> {
  const input = normalizeDiscountCode(rawCode);
  if (!DISCOUNT_CODE_RE.test(input)) return { ok: false, reason: "not_found" };

  const row = await findCode(input);
  if (!row || !Number(row.active)) return { ok: false, reason: "not_found" };
  if (Number(row.not_started)) return { ok: false, reason: "not_started" };
  if (Number(row.expired)) return { ok: false, reason: "expired" };

  // Mã ghi trong đơn lấy theo bảng (viết hoa) để mọi đơn của cùng một mã có cùng một cách viết.
  const code = String(row.code).trim().toUpperCase();
  if (row.max_uses != null && (await paidUses(code)) >= Number(row.max_uses)) return { ok: false, reason: "used_up" };

  const discount = computeDiscount(row.type, Number(row.value), price);
  if (discount <= 0) {
    console.warn(`[discount] mã ${code} có type/value không giảm được đồng nào (type=${row.type}, value=${row.value}) — kiểm tra lại dòng trong bảng discount_codes.`);
    return { ok: false, reason: "not_found" };
  }
  return { ok: true, code, discount, amount: price - discount };
}

/* ------------------------------------------------------------------ hộp quà ở góc trang chủ */

/** Mã đang được tặng qua hộp quà ở góc trang chủ (cột gift_enabled = 1), kèm số tiền giảm trên giá hiện tại. */
export type GiftOffer = {
  code: string;
  /** Tiêu đề / mô tả lấy từ bảng; null = giao diện dùng chữ mặc định / không hiện. */
  title: string | null;
  description: string | null;
  /** Số tiền được giảm và số tiền còn phải trả (đồng). */
  discount: number;
  amount: number;
  /** Hạn dùng theo giờ Việt Nam, dạng "23:59 28/02/2027"; null = không hết hạn. */
  expiresAt: string | null;
};

// Mã được tặng phải đang dùng được: đang bật, đã tới ngày, chưa hết hạn (giờ Việt Nam như LOOKUP_SQL).
// Nhiều mã cùng bật hộp quà thì ưu tiên mã tạo sau cùng.
const GIFT_SQL = `SELECT code, type, value, max_uses, gift_title, gift_description,
    DATE_FORMAT(expires_at, '%H:%i %d/%m/%Y') AS expires_text
  FROM discount_codes
  WHERE gift_enabled = 1 AND active = 1
    AND (starts_at IS NULL OR starts_at <= UTC_TIMESTAMP() + INTERVAL 7 HOUR)
    AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP() + INTERVAL 7 HOUR)
  ORDER BY created_at DESC, code ASC
  LIMIT 5`;

type GiftRow = RowDataPacket & {
  code: string;
  type: string;
  value: number;
  max_uses: number | null;
  gift_title: string | null;
  gift_description: string | null;
  expires_text: string | null;
};

async function findGiftOffer(price: number): Promise<GiftOffer | null> {
  let rows: GiftRow[];
  try {
    [rows] = await db().query<GiftRow[]>(GIFT_SQL);
  } catch (e) {
    if (errCode(e) === "ER_NO_SUCH_TABLE") await createTable();
    else console.error("[discount] chưa đọc được mã cho hộp quà:", (e as Error).message);
    return null;
  }
  for (const row of rows) {
    const code = normalizeDiscountCode(String(row.code));
    if (!DISCOUNT_CODE_RE.test(code)) continue; // mã nhập sai dạng trong bảng: khách không gõ lại được
    const discount = computeDiscount(row.type, Number(row.value), price);
    if (discount <= 0) continue;
    if (row.max_uses != null && (await paidUses(code)) >= Number(row.max_uses)) continue; // hết lượt
    return {
      code,
      title: row.gift_title?.trim() || null,
      description: row.gift_description?.trim() || null,
      discount,
      amount: price - discount,
      expiresAt: row.expires_text ?? null,
    };
  }
  return null;
}

// Trang chủ hỏi mã quà ở mỗi lượt xem → nhớ kết quả một lúc để không truy vấn DB theo từng khách.
const GIFT_TTL_MS = 30_000;
let giftCache: { at: number; price: number; offer: GiftOffer | null } | undefined;

/** Mã cho hộp quà ở trang chủ, null nếu đang không tặng mã nào. Không throw (lỗi DB = không hiện hộp quà). */
export async function getGiftOffer(price: number): Promise<GiftOffer | null> {
  const now = Date.now();
  if (giftCache && giftCache.price === price && now - giftCache.at < GIFT_TTL_MS) return giftCache.offer;
  let offer: GiftOffer | null = null;
  try {
    offer = await findGiftOffer(price);
  } catch (e) {
    console.error("[discount] lỗi khi tìm mã cho hộp quà:", (e as Error).message);
  }
  giftCache = { at: now, price, offer };
  return offer;
}
