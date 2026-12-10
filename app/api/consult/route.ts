import { randomInt } from "node:crypto";
import { after, NextResponse } from "next/server";
import { resolveClientIp } from "@/lib/client-ip";
import { saveConsultLead, sanitizeVisit } from "@/lib/consult-leads";
import { consultInputSchema, INTEREST_OPTIONS, labelOf } from "@/lib/consult-schema";
import { sendMetaEvent } from "@/lib/meta-capi";
import { notifyConsult, type ConsultLead } from "@/lib/notify";
import { ADS_RUNNER_OPTIONS, AD_BUDGET_OPTIONS, BUSINESS_OPTIONS } from "@/lib/order-schema";
import { rateLimit } from "@/lib/orders";
import { SITE } from "@/lib/site";
import { registrationEventId } from "@/lib/tracking";

/**
 * Đăng ký tư vấn ở trang /auto-ads-ai: khách điền form → báo về nhóm Lark để đội ngũ liên hệ,
 * đồng thời ghi một dòng vào bảng `consult_leads` (thông tin khách + dấu vết lượt truy cập) để tra cứu về sau.
 * Không tạo đơn, không thanh toán, không cần SePay. Có MySQL thì dùng để lưu bảng và giới hạn tần suất.
 * Lark là nơi đội ngũ nhận việc, nên gửi Lark lỗi thì trả lỗi để khách gửi lại — không báo "đã nhận" suông.
 * Lượt gửi lỗi đó vẫn được ghi vào bảng với `lark_notified_at` trống để không mất khách.
 */

const noStore = { "Cache-Control": "no-store" };

const SEND_FAILED = "Chưa gửi được đăng ký. Vui lòng thử lại sau ít phút hoặc nhắn Zalo cho Nextgency.";

/** Mã tham chiếu của lượt đăng ký, VD TV12345678 — khác dạng mã đơn (NGX…) để không lẫn với đơn hàng. */
function generateRef(): string {
  let digits = "";
  for (let i = 0; i < 8; i++) digits += randomInt(0, 10);
  return "TV" + digits;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400, headers: noStore });
  }

  // Dấu vết lượt truy cập do trình duyệt gửi kèm (đã lọc) và IP thật của khách — xem lib/client-ip.ts.
  const visit = sanitizeVisit((body as { tracking?: unknown } | null)?.tracking);
  const client = resolveClientIp(request.headers, visit.reportedIp);

  // Biết IP thì giới hạn theo từng IP. Không biết (proxy không chuyển tiếp IP và trình duyệt chặn việc tra IP)
  // thì các khách đó dùng chung một ngưỡng rộng hơn, để một đợt quảng cáo đông không chặn nhầm khách thật.
  const allowed = client.ip
    ? await rateLimit(`consult:${client.ip}`, 8, 600)
    : await rateLimit("consult:unknown", 40, 600);
  if (!allowed) {
    return NextResponse.json(
      { error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." },
      { status: 429, headers: noStore },
    );
  }

  const parsed = consultInputSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return NextResponse.json(
      { error: "Vui lòng kiểm tra lại thông tin.", fieldErrors },
      { status: 400, headers: noStore },
    );
  }

  if (!process.env.LARK_WEBHOOK_URL) {
    console.error("[consult] Thiếu LARK_WEBHOOK_URL — không có nơi nhận đăng ký tư vấn.");
    return NextResponse.json({ error: SEND_FAILED }, { status: 503, headers: noStore });
  }

  const { name, phone, email, business, adsRunner, adBudget, interest, note } = parsed.data;
  const ref = generateRef();
  const lead: ConsultLead = {
    ref,
    name,
    phone,
    email,
    business: labelOf(BUSINESS_OPTIONS, business),
    adsRunner: labelOf(ADS_RUNNER_OPTIONS, adsRunner),
    adBudget: labelOf(AD_BUDGET_OPTIONS, adBudget),
    interest: labelOf(INTEREST_OPTIONS, interest),
    note,
  };
  const userAgent = request.headers.get("user-agent") ?? undefined;

  // Thử lại một lần: thà nhóm Lark nhận trùng một thẻ còn hơn mất khách.
  let sent = await notifyConsult(lead);
  if (!sent.ok) sent = await notifyConsult(lead);

  // Ghi vào bảng sau khi đã trả lời khách (không làm khách chờ thêm), kể cả khi Lark lỗi.
  const larkNotified = sent.ok;
  after(() => saveConsultLead({ lead, visit, client, userAgent, larkNotified }));

  if (!sent.ok) {
    console.error(`[consult] ${ref} không gửi được Lark: ${sent.error}`);
    return NextResponse.json({ error: SEND_FAILED }, { status: 502, headers: noStore });
  }

  // Hoàn tất đăng ký → báo Meta Conversions API (cùng event_id với Pixel trình duyệt để Meta gộp, không đếm đôi).
  after(async () => {
    await sendMetaEvent({
      name: "CompleteRegistration",
      eventId: registrationEventId(ref),
      sourceUrl: `${SITE.url.replace(/\/$/, "")}/auto-ads-ai`,
      user: { email, phone, name, externalId: ref, ip: client.ip, userAgent, fbp: visit.fbp, fbc: visit.fbc },
      custom: { content_name: SITE.productName, status: true },
    });
  });

  return NextResponse.json({ ok: true, ref }, { headers: noStore });
}
