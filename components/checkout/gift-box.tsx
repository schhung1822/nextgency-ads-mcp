"use client";

import { useEffect, useId, useState } from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatVnd } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { CheckoutText } from "./text";

/** Mã đang được tặng — do GET /api/discount/gift trả về (xem GiftOffer trong lib/discounts.ts). */
type Gift = {
  code: string;
  title: string | null;
  description: string | null;
  discount: number;
  amount: number;
  expiresAt: string | null;
};

/**
 * Hộp quà nổi ở góc dưới bên phải trang chủ. Bấm vào hiện mã giảm giá đang được tặng kèm nút dùng mã ngay.
 * Có hiện hay không, tặng mã nào, tiêu đề và mô tả đều lấy từ bảng `discount_codes` (cột gift_enabled,
 * gift_title, gift_description) — không tặng mã nào thì component này không vẽ gì.
 */
export function GiftBox({
  tx,
  locale,
  onUse,
}: {
  tx: CheckoutText;
  locale: "vi" | "en";
  /** Khách bấm "Dùng mã ngay": mở form đặt hàng với mã đã áp dụng sẵn. */
  onUse: (discount: { code: string; amount: number }) => void;
}) {
  const [gift, setGift] = useState<Gift | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/discount/gift", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ gift?: Gift | null }>) : null))
      .then((data) => {
        if (!cancelled && data?.gift?.code) setGift(data.gift);
      })
      .catch(() => {
        /* không lấy được thì thôi, không hiện hộp quà */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!gift) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(gift.code);
      toast.success(tx.copied(tx.giftCopyLabel));
    } catch {
      toast.error(tx.copyFailed);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tx.giftAria}
        title={gift.title ?? tx.giftDefaultTitle}
        className="group fixed right-2 bottom-2 z-40 grid size-20 cursor-pointer place-items-center rounded-full outline-none animate-in fade-in zoom-in-50 duration-500 focus-visible:ring-3 focus-visible:ring-ring/60 sm:right-5 sm:bottom-5 sm:size-24"
      >
        {/* quầng sáng phía sau để hộp quà nổi trên cả nền sáng lẫn nền tối */}
        <span aria-hidden className="absolute inset-3 rounded-full bg-violet/40 blur-xl transition-opacity duration-300 group-hover:bg-violet/60" />
        <span className="float-slow relative block size-full">
          <span className="block size-full transition-transform duration-300 ease-out group-hover:scale-110 group-active:scale-95">
            <GiftArt className="gift-shake size-full drop-shadow-[0_8px_12px_rgba(75,69,224,0.35)]" />
          </span>
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent lang={locale} className="gap-0 overflow-hidden p-0 sm:max-w-md">
          <div aria-hidden className="grid justify-items-center bg-linear-to-b from-secondary to-white pt-7">
            <GiftArt className="size-28 drop-shadow-[0_10px_16px_rgba(75,69,224,0.3)]" />
          </div>
          <div className="grid gap-4 px-5 pt-3 pb-6 text-center sm:px-7">
            <DialogHeader className="items-center gap-2">
              <DialogTitle className="text-2xl leading-tight font-semibold text-navy">{gift.title ?? tx.giftDefaultTitle}</DialogTitle>
              {gift.description && <p className="text-base leading-relaxed whitespace-pre-line text-muted-foreground">{gift.description}</p>}
            </DialogHeader>

            <div className="rounded-2xl border-2 border-dashed border-iris/40 bg-secondary/60 px-4 py-3.5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{tx.giftCodeLabel}</p>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
                <span className="font-mono text-3xl font-bold tracking-wider break-all text-iris">{gift.code}</span>
                <Button type="button" variant="outline" size="sm" onClick={copy} className="h-8 px-3">
                  <CopyIcon /> {tx.giftCopy}
                </Button>
              </div>
            </div>

            <DialogDescription className="text-sm leading-relaxed">
              {tx.giftSave(formatVnd(gift.discount, locale), formatVnd(gift.amount, locale))}
              {gift.expiresAt && <> {tx.giftExpires(gift.expiresAt)}</>}
            </DialogDescription>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onUse({ code: gift.code, amount: gift.discount });
              }}
              className="bg-brand-button inline-flex h-12 w-full items-center justify-center rounded-full text-base font-semibold text-white transition-opacity hover:opacity-90"
            >
              {tx.giftUse}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Ngôi sao 4 cánh nhỏ quanh hộp quà. */
function Spark({ x, y, r, delay, fill }: { x: number; y: number; r: number; delay: number; fill: string }) {
  return (
    <path
      className="gift-twinkle"
      style={{ animationDelay: `${delay}s` }}
      fill={fill}
      d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`}
    />
  );
}

/** Hình hộp quà (vẽ bằng SVG): hộp trắng tím nhạt, ruy băng và nơ tím theo màu thương hiệu, có tia sáng nhấp nháy. */
function GiftArt({ className }: { className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = (name: string) => `gift-${name}-${id}`;
  const url = (name: string) => `url(#${g(name)})`;
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id={g("top")} x1="48" y1="30" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#efe9ff" />
        </linearGradient>
        <linearGradient id={g("left")} x1="12" y1="44" x2="48" y2="93" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f3efff" />
          <stop offset="1" stopColor="#d6ccff" />
        </linearGradient>
        <linearGradient id={g("right")} x1="84" y1="44" x2="48" y2="93" gradientUnits="userSpaceOnUse">
          <stop stopColor="#cdc0ff" />
          <stop offset="1" stopColor="#a996f2" />
        </linearGradient>
        <linearGradient id={g("ribbon")} x1="20" y1="20" x2="76" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a678ff" />
          <stop offset="1" stopColor="#5548e6" />
        </linearGradient>
        <linearGradient id={g("ribbonDark")} x1="48" y1="40" x2="84" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6a55ee" />
          <stop offset="1" stopColor="#3f33c4" />
        </linearGradient>
        <linearGradient id={g("bow")} x1="22" y1="12" x2="74" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#c08dfe" />
          <stop offset="0.55" stopColor="#8f5bff" />
          <stop offset="1" stopColor="#5e5cf0" />
        </linearGradient>
      </defs>

      {/* thân hộp */}
      <path d="M15 54.2 48 67v26L15 80.2Z" fill={url("left")} />
      <path d="M48 67 81 54.2v26L48 93Z" fill={url("right")} />
      {/* ruy băng trên thân */}
      <path d="M28 59.3 35 62v26l-7-2.7Z" fill={url("ribbon")} />
      <path d="M61 62 68 59.3v26L61 88Z" fill={url("ribbonDark")} />

      {/* nắp hộp */}
      <path d="M12 44 48 58v9L12 53Z" fill={url("left")} />
      <path d="M48 58 84 44v9L48 67Z" fill={url("right")} />
      <path d="M48 30 84 44 48 58 12 44Z" fill={url("top")} />
      {/* bóng nắp đổ xuống thân */}
      <path d="M15 54.2 48 67 81 54.2v2.6L48 69.6 15 56.8Z" fill="#2b1f8f" fillOpacity="0.16" />
      {/* ruy băng trên nắp */}
      <path d="M28 50.2 35 52.9v9L28 59.2Z" fill={url("ribbon")} />
      <path d="M61 52.9 68 50.2v9L61 61.9Z" fill={url("ribbonDark")} />
      <path d="M28 50.2 35 52.9 71 38.9 64 36.2Z" fill={url("ribbon")} />
      <path d="M61 52.9 68 50.2 32 36.2 25 38.9Z" fill={url("ribbon")} />
      {/* viền mảnh để hộp không chìm trên nền trắng */}
      <path d="M48 30 84 44v9l-3 1.2v26L48 93 15 80.2v-26L12 53v-9Z" stroke="#7d6bea" strokeOpacity="0.45" strokeWidth="0.8" strokeLinejoin="round" />

      {/* nơ */}
      <path d="M48 43C41 31 26 21 21.5 29.5 17.5 37.5 34 44 48 44.5Z" fill={url("bow")} />
      <path d="M48 43C55 31 70 21 74.5 29.5 78.5 37.5 62 44 48 44.5Z" fill={url("bow")} />
      <path d="M44.5 41C40 34 30.5 28 27.5 32 25.5 36 35.5 40.5 44.5 41.500Z" fill="#4337c9" fillOpacity="0.55" />
      <path d="M51.5 41C56 34 65.5 28 68.5 32 70.5 36 60.5 40.5 51.5 41.500Z" fill="#4337c9" fillOpacity="0.55" />
      <ellipse cx="48" cy="43.5" rx="5.5" ry="4.8" fill="#c9a2ff" />
      <ellipse cx="46.5" cy="42" rx="2.2" ry="1.5" fill="#ffffff" fillOpacity="0.6" />

      {/* tia sáng */}
      <Spark x={9} y={24} r={5} delay={0} fill="#c08dfe" />
      <Spark x={88} y={22} r={4} delay={0.7} fill="#9ed6ff" />
      <Spark x={91} y={68} r={3} delay={1.3} fill="#c08dfe" />
      <Spark x={5} y={66} r={3.5} delay={1.8} fill="#9ed6ff" />
      <Spark x={66} y={8} r={3} delay={0.4} fill="#ffffff" />
    </svg>
  );
}
