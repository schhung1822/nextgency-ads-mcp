import { after, NextResponse } from "next/server";
import { resolveClientIp } from "@/lib/client-ip";
import { DISCOUNT_ERROR_VI, resolveDiscount } from "@/lib/discounts";
import { createOrder, getOrder, isPersistent, rateLimit, type Order } from "@/lib/orders";
import { orderInputSchema } from "@/lib/order-schema";
import { buildPaymentInfo, generateOrderCode, isSepayConfigured } from "@/lib/sepay";
import { reportRegistration } from "@/lib/server-tracking";
import { ADS_MCP, SITE } from "@/lib/site";
import { sanitizeMetaIds } from "@/lib/tracking";
import { deliverOrderEvent } from "@/lib/webhooks";

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!isSepayConfigured()) {
    return NextResponse.json(
      { error: "Cổng thanh toán chưa được cấu hình. Vui lòng liên hệ Nextgency để được hỗ trợ." },
      { status: 503, headers: noStore },
    );
  }

  // Đơn hàng lưu trên MySQL. Chưa có DB thì từ chối tạo đơn thay vì nhận tiền mà mất thông tin khách.
  if (!isPersistent) {
    console.error("[orders] Thiếu DATABASE_URL — chưa cấu hình MySQL.");
    return NextResponse.json(
      { error: "Hệ thống đặt hàng đang được bảo trì. Vui lòng liên hệ Nextgency để được hỗ trợ." },
      { status: 503, headers: noStore },
    );
  }

  // IP máy chủ đọc được từ proxy/CDN (xem lib/client-ip.ts); không đọc được thì các khách dùng chung một ngưỡng.
  const headerIp = resolveClientIp(request.headers).ip;
  if (!(await rateLimit(`order:${headerIp ?? "unknown"}`, 8, 600))) {
    return NextResponse.json(
      { error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." },
      { status: 429, headers: noStore },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400, headers: noStore });
  }

  const parsed = orderInputSchema.safeParse(body);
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

  const { website: _honeypot, consent: _consent, plan, discountCode, ...data } = parsed.data;
  void _honeypot;
  void _consent;

  // Giá luôn lấy từ server theo gói đã chọn — client không gửi giá lên.
  const listPrice = plan === "ads-mcp" ? ADS_MCP.price : SITE.price;

  // Mã giảm giá chỉ áp dụng cho đơn mua Ads MCP Simple ở trang chủ. Server tự tra bảng `discount_codes` và tính
  // số tiền giảm; mã không dùng được thì báo lỗi ở ô nhập mã, không âm thầm tạo đơn giá gốc.
  let discount: { code: string; amount: number } | undefined;
  if (discountCode && plan === "default") {
    try {
      const result = await resolveDiscount(discountCode, listPrice);
      if (!result.ok) {
        return NextResponse.json(
          { error: "Mã giảm giá chưa dùng được. Vui lòng kiểm tra lại.", fieldErrors: { discountCode: DISCOUNT_ERROR_VI[result.reason] } },
          { status: 400, headers: noStore },
        );
      }
      discount = { code: result.code, amount: result.discount };
    } catch (e) {
      console.error("[orders] lỗi DB khi kiểm tra mã giảm giá", e);
      return NextResponse.json({ error: "Không tạo được đơn hàng, vui lòng thử lại." }, { status: 500, headers: noStore });
    }
  }
  const amount = listPrice - (discount?.amount ?? 0);

  let code: string | null = null;
  try {
    for (let i = 0; i < 5 && !code; i++) {
      const candidate = generateOrderCode();
      if (await createOrder({ ...data, plan, code: candidate, amount, discount })) code = candidate;
    }
  } catch (e) {
    console.error("[orders] lỗi DB khi tạo đơn", e);
    return NextResponse.json({ error: "Không tạo được đơn hàng, vui lòng thử lại." }, { status: 500, headers: noStore });
  }
  if (!code) {
    return NextResponse.json({ error: "Không tạo được đơn hàng, vui lòng thử lại." }, { status: 500, headers: noStore });
  }

  const finalCode = code;
  after(async () => {
    const created: Order | null = await getOrder(finalCode).catch(() => null);
    if (created) await deliverOrderEvent("created", created);
  });

  // Hoàn tất đăng ký → báo Meta Conversions API (cùng event_id với Pixel trình duyệt). Ngữ cảnh trình duyệt
  // được lưu lại để lúc thanh toán (khách có thể đã đóng trang) vẫn báo Purchase đúng người.
  // Máy chủ không thấy IP thật (chạy sau proxy không chuyển tiếp) thì dùng IP do trình duyệt tự tra và gửi kèm.
  const tracking = (body as { tracking?: unknown } | null)?.tracking;
  const trackingCtx = {
    ...sanitizeMetaIds(tracking),
    ip: resolveClientIp(request.headers, (tracking as { ip?: unknown } | null | undefined)?.ip).ip,
    userAgent: request.headers.get("user-agent") ?? undefined,
  };
  after(async () => {
    const created: Order | null = await getOrder(finalCode).catch(() => null);
    if (created) await reportRegistration(created, trackingCtx);
  });

  return NextResponse.json(
    {
      code,
      amount,
      // Mã giảm giá đã áp dụng (mã + số tiền được giảm); null = đơn giá gốc.
      discount: discount ?? null,
      payment: buildPaymentInfo(code, amount),
      tracking: true,
    },
    { headers: noStore },
  );
}
