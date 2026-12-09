import "server-only";
import { db, dbConfigured } from "@/lib/db";
import type { ClientIp } from "@/lib/client-ip";
import type { ConsultLead } from "@/lib/notify";
import { sanitizeMetaIds, type MetaBrowserIds } from "@/lib/tracking";

/**
 * Sổ đăng ký tư vấn của trang /auto-ads-ai — bảng `consult_leads` trên MySQL.
 * Mỗi lượt gửi form là một dòng: thông tin khách điền + dấu vết lượt truy cập (IP, trình duyệt, _fbp/_fbc,
 * địa chỉ trang kèm utm/fbclid, trang giới thiệu). Lark vẫn là nơi báo cho đội ngũ; bảng này để tra cứu về sau.
 *
 * Bảng chưa có thì tự tạo ở lần ghi đầu tiên; bảng tạo từ bản trước còn thiếu cột `note` thì tự thêm cột.
 * Không bắt buộc chạy `npm run db:migrate` trước.
 * Không hàm nào throw: ghi lỗi chỉ in log, không chặn việc nhận đăng ký.
 */

// Giữ đồng bộ với khối `consult_leads` trong db/schema.sql.
const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS consult_leads (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ref              VARCHAR(20)   NOT NULL COMMENT 'Mã đăng ký hiện trong thẻ Lark, vd TV12345678',
  name             VARCHAR(120)  NOT NULL,
  phone            VARCHAR(20)   NOT NULL,
  email            VARCHAR(160)  NULL,
  business         VARCHAR(80)   NULL COMMENT 'Lĩnh vực kinh doanh (chữ hiển thị)',
  ads_runner       VARCHAR(80)   NULL COMMENT 'Quảng cáo đang do ai chạy (chữ hiển thị)',
  ad_budget        VARCHAR(80)   NULL COMMENT 'Tiền quảng cáo mỗi tháng (chữ hiển thị)',
  note             VARCHAR(500)  NULL COMMENT 'Thắc mắc / điều khách muốn được tư vấn',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Bảng tạo từ bản trước chưa có cột `note` (CREATE TABLE IF NOT EXISTS không thêm cột vào bảng đã có).
// Giữ đồng bộ với upgradeConsultLeads() trong scripts/migrate.mjs.
const ADD_NOTE_COLUMN_SQL =
  "ALTER TABLE consult_leads ADD COLUMN note VARCHAR(500) NULL COMMENT 'Thắc mắc / điều khách muốn được tư vấn' AFTER ad_budget";

// Các cột có từ bản đầu của bảng; cột `note` thêm sau nên ghi riêng (xem saveConsultLead).
const BASE_COLUMNS = `ref, name, phone, email, business, ads_runner, ad_budget, client_ip, ip_source, user_agent, fbp, fbc,
   page_url, referrer, utm_source, utm_medium, utm_campaign, utm_content, utm_term, lark_notified_at, created_at`;

type SqlValue = string | Date | null;

const insertLead = (columns: string, values: SqlValue[]) =>
  db().execute(`INSERT INTO consult_leads (${columns}) VALUES (${values.map(() => "?").join(", ")})`, values);

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

/** Dấu vết lượt truy cập do trình duyệt gửi kèm form, đã lọc. */
export type VisitContext = MetaBrowserIds & {
  /** IP trình duyệt tự tra — chưa kiểm tra, đưa qua resolveClientIp trước khi dùng. */
  reportedIp?: string;
  pageUrl?: string;
  referrer?: string;
  utm: Partial<Record<(typeof UTM_KEYS)[number], string>>;
};

function httpUrl(value: unknown, max: number): URL | undefined {
  if (typeof value !== "string" || !value || value.length > 4000) return undefined;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.href.length <= max ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Lọc khối `tracking` do client gửi lên: sai kiểu / sai định dạng / quá dài thì bỏ (không tin client). */
export function sanitizeVisit(input: unknown): VisitContext {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const page = httpUrl(o.pageUrl, 1000);
  const referrer = httpUrl(o.referrer, 500);
  const utm: VisitContext["utm"] = {};
  for (const key of UTM_KEYS) {
    const value = page?.searchParams.get(key)?.trim().slice(0, 150);
    if (value) utm[key] = value;
  }
  return {
    ...sanitizeMetaIds(o),
    ...(typeof o.ip === "string" && o.ip.length <= 64 ? { reportedIp: o.ip } : {}),
    ...(page ? { pageUrl: page.href } : {}),
    ...(referrer ? { referrer: referrer.href } : {}),
    utm,
  };
}

export type ConsultLeadRecord = {
  lead: ConsultLead;
  visit: VisitContext;
  client: ClientIp;
  userAgent?: string;
  /** Đã báo được về nhóm Lark chưa. */
  larkNotified: boolean;
};

const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

/** Thêm cột `note` vào bảng tạo từ bản trước. Trả false nếu không thêm được (vd tài khoản DB không có quyền ALTER). */
async function addNoteColumn(): Promise<boolean> {
  try {
    await db().query(ADD_NOTE_COLUMN_SQL);
    return true;
  } catch (e) {
    if (errCode(e) === "ER_DUP_FIELDNAME") return true; // một lượt đăng ký khác vừa thêm xong
    console.error("[consult] chưa thêm được cột consult_leads.note, cần chạy `npm run db:migrate`:", (e as Error).message);
    return false;
  }
}

/** Ghi một lượt đăng ký vào bảng. Trả false nếu chưa cấu hình DB hoặc ghi lỗi. */
export async function saveConsultLead(r: ConsultLeadRecord): Promise<boolean> {
  if (!dbConfigured) return false;
  const now = new Date();
  const base: SqlValue[] = [
    r.lead.ref,
    r.lead.name.slice(0, 120),
    r.lead.phone.slice(0, 20),
    r.lead.email.slice(0, 160) || null,
    r.lead.business.slice(0, 80) || null,
    r.lead.adsRunner.slice(0, 80) || null,
    r.lead.adBudget.slice(0, 80) || null,
    r.client.ip ?? null,
    r.client.source ?? null,
    r.userAgent?.slice(0, 400) ?? null,
    r.visit.fbp ?? null,
    r.visit.fbc ?? null,
    r.visit.pageUrl ?? null,
    r.visit.referrer ?? null,
    ...UTM_KEYS.map((key) => r.visit.utm[key] ?? null),
    r.larkNotified ? now : null,
    now,
  ];
  const insert = () => insertLead(`${BASE_COLUMNS}, note`, [...base, r.lead.note.slice(0, 500) || null]);
  try {
    try {
      await insert();
    } catch (e) {
      const code = errCode(e);
      if (code === "ER_NO_SUCH_TABLE") {
        await db().query(CREATE_TABLE_SQL);
        await insert();
      } else if (code === "ER_BAD_FIELD_ERROR") {
        // Bảng tạo từ bản trước, chưa có cột `note`: thêm cột rồi ghi lại. Không thêm được thì vẫn ghi dòng
        // (thiếu ghi chú, ghi chú đã có trong thẻ Lark) để không mất lượt đăng ký.
        if (await addNoteColumn()) await insert();
        else await insertLead(BASE_COLUMNS, base);
      } else {
        throw e;
      }
    }
    return true;
  } catch (e) {
    console.error(`[consult] ${r.lead.ref} chưa ghi được vào bảng consult_leads:`, (e as Error).message);
    return false;
  }
}
