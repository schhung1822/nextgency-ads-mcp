"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  Loader2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import StarBorder from "@/components/react-bits/StarBorder";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getVisitTracking, lookupBrowserIp, trackRegistrationComplete } from "@/lib/analytics-client";
import { consultInputSchema, INTEREST_OPTIONS, type Interest } from "@/lib/consult-schema";
import { ADS_RUNNER_OPTIONS, AD_BUDGET_OPTIONS, BUSINESS_OPTIONS } from "@/lib/order-schema";
import { ADS_MCP, telHref } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Form đăng ký tư vấn cho trang /auto-ads-ai — nằm ngay trên trang (section #form), không phải popup.
 * Khách điền rồi gửi: máy chủ báo về nhóm Lark (POST /api/consult) để đội ngũ liên hệ tư vấn.
 * Gửi xong thì mở nhóm Zalo ở tab mới, còn tab này hiện lời xác nhận kèm popup mời vào nhóm.
 * Không có bước thanh toán, không tạo đơn hàng.
 */

/** Nút "Đăng ký tư vấn" dùng khắp trang /auto-ads-ai — cuộn tới section #form thay vì mở popup. */
export function RegisterButton({
  children,
  light = false,
  glow = false,
  className,
}: {
  children: React.ReactNode;
  light?: boolean;
  glow?: boolean;
  className?: string;
}) {
  if (glow) {
    return (
      <StarBorder
        as="a"
        href="#form"
        color="#eafff9"
        trailColor="#2ee6c9"
        radius={999}
        duration={3.4}
        thickness={1.5}
        sparkle
        backgroundColor="#2ee6c9"
        textColor="#06110f"
        className={cn(
          "h-12! gap-2! px-6! text-sm! font-bold! shadow-lg shadow-[#2ee6c9]/25 transition-transform duration-200 hover:-translate-y-0.5",
          className,
        )}
      >
        {children}
        <ArrowRightIcon className="size-4" />
      </StarBorder>
    );
  }
  return (
    <a
      href="#form"
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5",
        light ? "border border-white/20 bg-white/10 text-white hover:bg-white/16" : "bg-[#2ee6c9] text-[#06110f] shadow-lg shadow-[#2ee6c9]/20 hover:bg-[#62f2da]",
        className,
      )}
    >
      {children}
      <ArrowRightIcon className="size-4" />
    </a>
  );
}

type Sent = { name: string; interest: Interest };

/** Khối đăng ký đặt ngay trong section #form của trang — điền thông tin, gửi, rồi hiện lời xác nhận + popup mời vào nhóm Zalo. */
export function RegistrationCard() {
  // Khách vừa gửi đăng ký; null = chưa gửi.
  const [sent, setSent] = useState<Sent | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  function handleSent(next: Sent) {
    // Vẽ lời xác nhận rồi đưa nó về giữa màn hình TRƯỚC khi mở popup: popup khoá cuộn trang,
    // nên cuộn sau khi mở có thể không ăn (nhất là trên iOS). Đóng popup là thấy ngay lời xác nhận.
    flushSync(() => setSent(next));
    cardRef.current?.scrollIntoView({ block: "center" });
    setInviteOpen(true);
  }

  return (
    <div ref={cardRef} className="mx-auto max-w-xl rounded-[2rem] border border-[#2ee6c9]/20 bg-[#0e2824]/70 px-[18px] py-[22px] sm:p-8">
      {sent === null ? <ConsultForm onSent={handleSent} /> : <SentView {...sent} />}
      <ZaloGroupInvite open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}

function HotlineLink({ prefix = "Cần tư vấn ngay? Gọi", className }: { prefix?: string; className?: string }) {
  return (
    <a
      href={telHref(ADS_MCP.hotline)}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-1 rounded-full border border-[#2ee6c9]/20 bg-[#081613] px-4 text-sm text-[#96b8b1] transition-colors hover:border-[#2ee6c9]/50 hover:text-white",
        className,
      )}
    >
      {prefix} <b className="font-bold text-white">{ADS_MCP.hotline}</b>
    </a>
  );
}

const primaryCls =
  "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#2ee6c9] text-[15px] font-black text-[#06110f] shadow-[0_8px_28px_rgba(46,230,201,.28)] transition-transform duration-200 hover:-translate-y-0.5";

/* ------------------------------ UI dùng chung (tối màu) ------------------------------ */

const inputCls =
  "h-11 w-full rounded-[12px] border-[1.5px] border-[#1f3a35] bg-[#081613] px-3.5 text-base text-[#e8f4f1] outline-none transition-colors placeholder:text-[#5c7a74] focus:border-[#2ee6c9] focus:ring-[3px] focus:ring-[#2ee6c9]/15 aria-invalid:border-[#ef4444]";

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-xs font-bold text-white">{label}</label>
      {children}
      {error && <p role="alert" className="text-xs text-[#ff7b6b]">{error}</p>}
    </div>
  );
}

function SelectField({
  id,
  name,
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="relative">
        <select
          id={id}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          className={cn(inputCls, "appearance-none pr-9")}
        >
          <option value="" className="bg-[#0a1a17] text-[#5c7a74]">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value} className="bg-[#0a1a17] text-[#e8f4f1]">{o.label}</option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[#96b8b1]" />
      </div>
    </Field>
  );
}

/* ------------------------------ Bước 1: thông tin ------------------------------ */

/** Người đang chạy quảng cáo thuộc nhóm này thì hỏi thêm: mua Key hay thuê phòng marketing. */
const HAS_RUNNER = ["tu-chay", "nhan-su", "thue-ngoai"];

/** Câu bấm chọn nhanh cho ô ghi chú, đổi theo điều khách đang quan tâm. */
const NOTE_SUGGESTIONS: Record<Interest, string[]> = {
  "thue-phong-mkt": ["Có thêm khách nhắn tin, đặt lịch", "Biết tiền quảng cáo ra bao nhiêu đơn", "Quảng cáo tốn tiền mà ít khách","Chi phí thuê thế nào"],
  "key-mcp": ["Cách cài và dùng Key", "Báo cáo tự động mỗi ngày", "Quản lý nhiều tài khoản ads", "Giảm người, giảm chi phí"],
};

function ConsultForm({ onSent }: { onSent: (sent: Sent) => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [business, setBusiness] = useState("");
  const [adsRunner, setAdsRunner] = useState("");
  const [adBudget, setAdBudget] = useState("");
  const [interest, setInterest] = useState<Interest>("thue-phong-mkt");
  const [note, setNote] = useState("");

  const askInterest = HAS_RUNNER.includes(adsRunner);
  const notePicks = note.split("; ");

  function onAdsRunnerChange(value: string) {
    setAdsRunner(value);
    // Đang thuê ngoài thì gợi ý sẵn thuê phòng marketing; tự chạy / có nhân sự thì gợi ý mua Key.
    setInterest(HAS_RUNNER.includes(value) && value !== "thue-ngoai" ? "key-mcp" : "thue-phong-mkt");
  }

  function toggleSuggestion(text: string) {
    setNote((current) => {
      const parts = current.split("; ");
      if (parts.includes(text)) return parts.filter((p) => p !== text).join("; ");
      return current.trim() ? `${current.trim()}; ${text}` : text;
    });
  }

  // Tra IP công khai của khách ngay khi form hiện ra, để lúc bấm gửi đã có sẵn (máy chủ không tự thấy được IP thật).
  useEffect(() => {
    void lookupBrowserIp();
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // interest lấy từ state: khi câu hỏi thêm đang ẩn thì form không có ô này.
    const raw = { ...Object.fromEntries(new FormData(e.currentTarget).entries()), interest };
    const parsed = consultInputSchema.safeParse(raw);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch("/api/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // tracking: _fbp/_fbc của Meta Pixel, IP, địa chỉ trang (kèm utm/fbclid) — máy chủ ghi vào bảng đăng ký
        // và báo sự kiện đăng ký qua Conversions API đúng người xem quảng cáo
        body: JSON.stringify({ ...raw, tracking: await getVisitTracking() }),
      });
      const data = (await res.json()) as { ref?: string; error?: string; fieldErrors?: Record<string, string> };
      if (!res.ok || !data.ref) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        toast.error(data.error ?? "Chưa gửi được đăng ký, vui lòng thử lại.");
        return;
      }
      trackRegistrationComplete(data.ref); // hoàn tất đăng ký tư vấn (đội ngũ đã nhận được thông tin)
      // Mở nhóm Zalo ở tab mới; tab này hiện popup mời vào nhóm. Safari iOS, trình duyệt trong app Facebook/Zalo
      // có thể chặn tab tự mở sau khi chờ máy chủ trả lời — khi đó khách bấm nút "Vào nhóm Zalo" trong popup.
      window.open(ADS_MCP.zaloGroup, "_blank", "noopener,noreferrer");
      onSent({ name: parsed.data.name, interest: parsed.data.interest });
    } catch {
      toast.error("Có lỗi mạng, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h3 className="text-center text-lg font-black text-white">Thông tin đăng ký tư vấn</h3>
      <p className="mt-1 text-center text-sm text-[#96b8b1]">Chưa cần thanh toán. Nextgency liên hệ tư vấn cho bạn trước.</p>

      <form onSubmit={onSubmit} noValidate className="mt-4 grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="name" label="Họ và tên *" error={errors.name}>
            <input id="name" name="name" autoComplete="name" placeholder="VD: Nguyễn Văn A" aria-invalid={!!errors.name} className={inputCls} />
          </Field>
          <Field id="phone" label="Số điện thoại / Zalo *" error={errors.phone}>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="VD: 0901234567" aria-invalid={!!errors.phone} className={inputCls} />
          </Field>
        </div>
        <Field id="email" label="Email (không bắt buộc)" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="VD: email@gmail.com" aria-invalid={!!errors.email} className={inputCls} />
        </Field>
        <SelectField id="business" name="business" label="Bạn kinh doanh lĩnh vực gì? *" placeholder="-- Chọn lĩnh vực --" options={BUSINESS_OPTIONS} value={business} onChange={setBusiness} error={errors.business} />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField id="adsRunner" name="adsRunner" label="Hiện quảng cáo đang do ai chạy? *" placeholder="-- Chọn một mục --" options={ADS_RUNNER_OPTIONS} value={adsRunner} onChange={onAdsRunnerChange} error={errors.adsRunner} />
          <SelectField id="adBudget" name="adBudget" label={adsRunner === "muon-thue" ? "Dự kiến chi cho quảng cáo mỗi tháng *" : "Tiền chạy quảng cáo mỗi tháng khoảng *"} placeholder="-- Chọn mức --" options={AD_BUDGET_OPTIONS} value={adBudget} onChange={setAdBudget} error={errors.adBudget} />
        </div>

        {/* Câu hỏi thêm: chỉ hiện khi đã có người chạy quảng cáo */}
        {askInterest && (
          <div className="grid animate-in gap-2.5 rounded-[16px] border border-[#2ee6c9]/25 bg-[#2ee6c9]/5 p-3.5 duration-300 fade-in slide-in-from-top-1 motion-reduce:animate-none">
            <p id="interest-question" className="text-[13px] font-bold text-white">
              {adsRunner === "thue-ngoai" ? "Bạn đang thuê bên ngoài chạy. Bạn muốn:" : "Bạn đã có người chạy quảng cáo. Bạn muốn:"}
            </p>
            <div role="radiogroup" aria-labelledby="interest-question" className="grid gap-2">
              {INTEREST_OPTIONS.map((o) => (
                <label key={o.value} className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border-[1.5px] border-[#1f3a35] bg-[#081613] px-3 py-[11px] text-sm leading-[1.4] has-checked:border-[#2ee6c9]">
                  <input
                    type="radio"
                    name="interest"
                    value={o.value}
                    checked={interest === o.value}
                    onChange={() => setInterest(o.value)}
                    className="mt-px size-[18px] shrink-0 appearance-none rounded-full border-2 border-[#5c7a74] checked:border-[5px] checked:border-[#2ee6c9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2ee6c9]"
                  />
                  <span>
                    <b className="block font-extrabold text-white">{o.label}</b>
                    <small className="text-[13px] text-[#96b8b1]">{o.description}</small>
                  </span>
                </label>
              ))}
            </div>
            {interest === "key-mcp" && (
              <a href={ADS_MCP.keyUrl} target="_blank" rel="noopener" className="justify-self-start text-[13px] font-bold text-[#2ee6c9] underline underline-offset-4">
                Xem chi tiết Key Ads MCP →
              </a>
            )}
          </div>
        )}

        <Field id="note" label="Bạn cần tư vấn về vấn đề gì?" error={errors.note}>
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {NOTE_SUGGESTIONS[interest].map((text) => {
              const picked = notePicks.includes(text);
              return (
                <button
                  key={text}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => toggleSuggestion(text)}
                  className={cn(
                    "cursor-pointer rounded-full border bg-[#081613] px-[11px] py-[7px] text-[13px] leading-[1.15] transition-colors",
                    picked ? "border-[#2ee6c9] text-white" : "border-[#1f3a35] text-[#96b8b1] hover:border-[#2ee6c9]/50",
                  )}
                >
                  {text}
                </button>
              );
            })}
          </div>
          <textarea id="note" name="note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Chọn nhanh ở trên hoặc ghi thêm (không bắt buộc)" aria-invalid={!!errors.note} className={cn(inputCls, "h-auto min-h-20 resize-y py-2.5 leading-normal")} />
        </Field>

        {/* honeypot */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <button type="submit" disabled={submitting} className={cn(primaryCls, "cursor-pointer disabled:opacity-70")}>
          {submitting && <Loader2Icon className="size-4 animate-spin" />}
          {submitting ? "Đang gửi..." : "Gửi đăng ký tư vấn"}
        </button>
        <HotlineLink />
        <p className="text-center text-[11px] leading-snug text-[#6e918a]">Nextgency liên hệ qua Zalo/điện thoại trong 24 giờ.</p>
      </form>
    </>
  );
}

/* ------------------------------ Bước 2: đã gửi ------------------------------ */

function SentView({ name, interest }: Sent) {
  const wantsKey = interest === "key-mcp";

  return (
    <div role="status" className="py-2 text-center">
      <h3 className="text-[22px] font-black wrap-break-word text-white">Đã nhận đăng ký, {name}!</h3>
      <p className="mt-2 mb-[18px] text-[15px] text-[#96b8b1]">
        {wantsKey
          ? "Nextgency sẽ liên hệ trong 24 giờ để hướng dẫn cài Key. Trong lúc chờ, bạn xem trước Key Ads MCP nhé."
          : "Nextgency sẽ liên hệ qua Zalo/điện thoại trong 24 giờ để tư vấn gói Phòng Marketing Ads AI."}
      </p>
      {wantsKey ? (
        <a href={ADS_MCP.keyUrl} target="_blank" rel="noopener" className={primaryCls}>Xem Key Ads MCP</a>
      ) : (
        <HotlineLink prefix="Cần gấp? Gọi" />
      )}
    </div>
  );
}

/* ------------------------------ Popup mời vào nhóm Zalo ------------------------------ */

const INVITE_POINTS = [
  "Xem AI lên quảng cáo, tự tối ưu và gửi báo cáo mỗi sáng trên tài khoản thật",
  "Hỏi trực tiếp đội ngũ Nextgency về cách làm và chi phí cho ngành của bạn",
  "Nhận mẹo chạy quảng cáo ra tin nhắn, ra lịch hẹn và cập nhật tính năng mới",
];

function ZaloGroupInvite({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[94dvh] gap-0 overflow-y-auto rounded-[1.75rem] bg-[#0e2824] p-6 text-[#e8f4f1] ring-[#2ee6c9]/25 sm:max-w-md sm:p-7"
      >
        <DialogClose aria-label="Đóng" className="absolute top-3 right-3 grid size-9 place-items-center rounded-full text-[#96b8b1] transition-colors hover:bg-white/8 hover:text-white">
          <XIcon className="size-5" />
        </DialogClose>

        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#0068ff] text-white shadow-[0_0_0_6px_rgba(0,104,255,.22)]">
          <UsersIcon className="size-8" />
        </span>
        <DialogTitle className="mt-4 text-center text-xl leading-snug font-black text-white sm:text-2xl">
          Đăng ký thành công!
          <span className="block text-[#2ee6c9]">Mời bạn vào nhóm Zalo</span>
        </DialogTitle>
        <DialogDescription className="mt-2 text-center text-sm leading-relaxed text-[#96b8b1]">
          Trong lúc chờ Nextgency liên hệ tư vấn (trong 24 giờ), vào nhóm để hiểu rõ dịch vụ trước:
        </DialogDescription>

        <ul className="mt-4 grid gap-2.5 rounded-2xl border border-[#2ee6c9]/15 bg-[#081613] p-4 text-left text-sm leading-snug text-[#e8f4f1]">
          {INVITE_POINTS.map((point) => (
            <li key={point} className="flex gap-2.5">
              <CheckCircle2Icon className="mt-px size-4 shrink-0 text-[#2ee6c9]" />
              {point}
            </li>
          ))}
        </ul>

        <a
          href={ADS_MCP.zaloGroup}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenChange(false)}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0068ff] text-base font-bold text-white shadow-[0_10px_28px_rgba(0,104,255,.35)] transition-transform hover:-translate-y-0.5"
        >
          <UsersIcon className="size-5" /> Vào nhóm Zalo ngay
        </a>
        <p className="mt-2 text-center text-xs text-[#6e918a]">Nếu tab nhóm Zalo chưa tự mở, bấm nút trên để vào.</p>

        <HotlineLink className="mt-4" />
        <DialogClose className="mx-auto mt-2 px-3 py-1.5 text-sm text-[#6e918a] transition-colors hover:text-white">Để sau</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
