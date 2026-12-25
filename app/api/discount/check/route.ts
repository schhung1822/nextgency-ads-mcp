import { NextResponse } from "next/server";
import { resolveClientIp } from "@/lib/client-ip";
import { DISCOUNT_ERROR_VI, resolveDiscount } from "@/lib/discounts";
import { isPersistent, rateLimit } from "@/lib/orders";
import { SITE } from "@/lib/site";

const noStore = { "Cache-Control": "no-store" };

/**
 * Kiểm tra mã giảm giá để form đặt hàng hiện ngay giá sau giảm (đơn mua Ads MCP Simple ở trang chủ).
 * Chỉ để hiển thị: lúc tạo đơn, POST /api/orders tự tra lại mã và tính tiền, không tin số liệu từ trình duyệt.
 */
export async function GET(request: Request) {
  const unavailable = () =>
    NextResponse.json(
      { status: "unavailable", message: "Chưa kiểm tra được mã giảm giá. Vui lòng thử lại." },
      { status: 503, headers: noStore },
    );
  if (!isPersistent) return unavailable();

  // Chống dò mã. Máy chủ không đọc được IP (chạy sau proxy không chuyển tiếp) thì mọi khách dùng chung một ngưỡng,
  // nên ngưỡng đó rộng hơn để không chặn nhầm khách thật.
  const ip = resolveClientIp(request.headers).ip;
  if (!(await rateLimit(`discount:${ip ?? "unknown"}`, ip ? 20 : 200, 600))) {
    return NextResponse.json(
      { status: "rate_limited", message: "Bạn thử quá nhiều lần, vui lòng thử lại sau ít phút." },
      { status: 429, headers: noStore },
    );
  }

  const code = new URL(request.url).searchParams.get("code") ?? "";
  try {
    const result = await resolveDiscount(code, SITE.price);
    if (!result.ok) {
      return NextResponse.json(
        { status: "invalid", reason: result.reason, message: DISCOUNT_ERROR_VI[result.reason] },
        { headers: noStore },
      );
    }
    return NextResponse.json(
      { status: "ok", code: result.code, discount: result.discount, amount: result.amount },
      { headers: noStore },
    );
  } catch (e) {
    console.error("[discount] lỗi DB khi kiểm tra mã", e);
    return unavailable();
  }
}
