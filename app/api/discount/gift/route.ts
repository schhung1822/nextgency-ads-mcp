import { connection, NextResponse } from "next/server";
import { getGiftOffer } from "@/lib/discounts";
import { isPersistent } from "@/lib/orders";
import { SITE } from "@/lib/site";

const noStore = { "Cache-Control": "no-store" };

/**
 * Mã giảm giá đang được tặng qua hộp quà ở góc trang chủ (bật / tắt + tiêu đề + mô tả nằm trong bảng `discount_codes`).
 * Trả `{ gift: null }` khi không tặng mã nào hoặc DB lỗi, để trang chủ chỉ đơn giản là không hiện hộp quà.
 */
export async function GET() {
  await connection(); // luôn chạy lúc có request: đọc DB, không dựng sẵn lúc build
  const gift = isPersistent ? await getGiftOffer(SITE.price) : null;
  return NextResponse.json({ gift }, { headers: noStore });
}
