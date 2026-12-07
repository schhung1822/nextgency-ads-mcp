/**
 * Hình minh hoạ động cho landing page, thay cho các đoạn chữ dài.
 * Chỉ dùng CSS (keyframes trong app/globals.css, tên bắt đầu bằng "anim-") nên là server component,
 * không tốn JS; tự tắt khi người dùng bật "giảm chuyển động". Hình không chứa chữ cố định:
 * mọi nhãn đều lấy từ nội dung vi/en để dùng chung cho cả hai ngôn ngữ.
 */
import {
  ArrowRightIcon,
  BellIcon,
  CheckIcon,
  CrownIcon,
  FileSpreadsheetIcon,
  GiftIcon,
  LayersIcon,
  LockIcon,
  RefreshCwIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  StarIcon,
  ThumbsDownIcon,
  TriangleAlertIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import { ChatGptMark, ClaudeMark, FacebookMark, GoogleAdsMark, TelegramMark, TikTokMark } from "@/components/ads-mcp/brand-icons";
import type { LandingDict } from "@/lib/landing";
import { cn } from "@/lib/utils";

const delay = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });
const vars = (o: Record<string, string>) => o as React.CSSProperties;

/** Khung nền nhạt chứa một hình minh hoạ nhỏ. */
function Stage({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden rounded-xl bg-secondary/70 p-3", className)}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ MCP là gì */

function Pill({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-iris/15 bg-white px-2.5 py-1 text-xs font-medium whitespace-nowrap text-navy/85 shadow-xs">
      {icon}
      {children}
    </span>
  );
}

const MARKS: Record<string, React.ReactNode> = {
  Claude: <ClaudeMark className="size-3.5" />,
  ChatGPT: <ChatGptMark className="size-3.5 text-navy" />,
  "Meta Ads": <FacebookMark className="size-3.5" />,
  "TikTok Ads": <TikTokMark className="size-3.5" />,
  "Google Ads": <GoogleAdsMark className="size-3.5" />,
  Telegram: <TelegramMark className="size-3.5" />,
};

/** Đường nối có chấm sáng chạy từ nguồn sang đích (dọc trên mobile, ngang từ md). */
function Pipe({ offset = 0 }: { offset?: number }) {
  return (
    <div aria-hidden className="relative mx-auto h-12 w-px bg-gradient-to-b from-iris/20 via-iris/50 to-violet/30 md:h-px md:w-full md:bg-gradient-to-r">
      {[0, 0.8, 1.6].map((d) => (
        <span
          key={d}
          style={delay(d + offset)}
          className="anim-dot-y absolute top-0 left-1/2 size-2 -translate-x-1/2 rounded-full bg-iris shadow-[0_0_10px_2px_rgba(94,92,240,.55)] md:top-1/2 md:left-0 md:anim-dot-x md:-translate-y-1/2"
        />
      ))}
    </div>
  );
}

/** AI bạn dùng → một link MCP → các nền tảng quảng cáo / thị trường / Telegram. */
export function McpFlow({ m }: { m: LandingDict["mcp"] }) {
  return (
    <div className="rounded-3xl border bg-white p-5 shadow-sm sm:p-8">
      <div className="grid items-center gap-1 md:grid-cols-[1fr_5.5rem_auto_5.5rem_1fr] md:gap-0">
        <div className="grid justify-items-center gap-2 md:justify-items-end">
          <p className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{m.aiLabel}</p>
          <div className="flex flex-wrap justify-center gap-1.5 md:justify-end">
            {m.ais.map((a) => <Pill key={a} icon={MARKS[a]}>{a}</Pill>)}
          </div>
        </div>

        <Pipe />

        <div className="relative grid place-items-center py-3">
          <span aria-hidden className="anim-ring absolute size-28 rounded-[2rem] bg-violet/30" />
          <span aria-hidden style={delay(1.4)} className="anim-ring absolute size-28 rounded-[2rem] bg-iris/30" />
          <div className="bg-brand-button relative size-28 rounded-[2rem] p-[3px] shadow-xl shadow-iris/30">
            <div className="grid size-full place-items-center rounded-[1.85rem] bg-white">
              <span className="text-brand-gradient-dark font-archivo text-3xl font-black tracking-tight">MCP</span>
            </div>
          </div>
        </div>

        <Pipe offset={0.4} />

        <div className="grid gap-3">
          {m.groups.map((g) => (
            <div key={g.label} className="grid justify-items-center gap-1.5 md:justify-items-start">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</p>
              <div className="flex flex-wrap justify-center gap-1.5 md:justify-start">
                {g.items.slice(0, 4).map((it) => <Pill key={it} icon={MARKS[it]}>{it}</Pill>)}
                {g.items.length > 4 && <Pill>+{g.items.length - 4}</Pill>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm">
        <span className="inline-flex items-center gap-2 font-semibold whitespace-nowrap text-navy">
          <LockIcon className="size-4 text-iris" aria-hidden />
          {m.link}
        </span>
        <span className="text-muted-foreground">{m.linkSub}</span>
      </p>
    </div>
  );
}

const CMP_ICONS = [FileSpreadsheetIcon, LayersIcon, ScanSearchIcon, SlidersHorizontalIcon];

/** Bảng so sánh "AI thường" và "AI có Ads MCP" dạng từng hàng ngắn, có biểu tượng. */
export function McpCompare({ m }: { m: LandingDict["mcp"] }) {
  return (
    <div className="grid gap-2.5">
      <div className="hidden grid-cols-[10rem_1fr_1.5rem_1fr] gap-3 px-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:grid">
        <span />
        <span>{m.cmpHead[0]}</span>
        <span />
        <span className="text-iris">{m.cmpHead[1]}</span>
      </div>
      {m.rows.map((row, i) => {
        const Icon = CMP_ICONS[i] ?? LayersIcon;
        return (
          <div key={row.label} className="grid items-center gap-2 rounded-2xl border bg-card p-3 sm:grid-cols-[10rem_1fr_1.5rem_1fr] sm:gap-3 sm:px-4">
            <span className="flex items-center gap-2.5 font-semibold text-navy">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-iris"><Icon className="size-[18px]" aria-hidden /></span>
              {row.label}
            </span>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <XIcon className="size-4 shrink-0 text-red-400" strokeWidth={3} aria-hidden />
              {row.plain}
            </span>
            <ArrowRightIcon className="nudge-x hidden size-4 text-iris sm:block" aria-hidden />
            <span className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-semibold text-navy">
              <CheckIcon className="size-4 shrink-0 text-iris" strokeWidth={3} aria-hidden />
              {row.mcp}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------- đối tượng */

function Switch({ on, animated }: { on?: boolean; animated?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-5 w-9 shrink-0 items-center justify-end rounded-full p-0.5",
        animated ? "anim-track bg-iris" : on ? "bg-iris" : "justify-start bg-slate-300",
      )}
    >
      <span className={cn("size-4 rounded-full bg-white shadow-sm", animated && "anim-knob")} />
    </span>
  );
}

function Skel({ className }: { className?: string }) {
  return <span className={cn("block h-2 rounded-full bg-navy/10", className)} />;
}

export function PersonaScene({ i }: { i: number }) {
  if (i === 0) {
    // Tự chạy: ba quảng cáo, cái yếu nhất tự được tắt
    const rows = [{ w: "86%" }, { w: "58%" }, { w: "14%", off: true }];
    return (
      <Stage className="grid h-36 content-center gap-3">
        {rows.map((r, k) => (
          <div key={k} className="flex items-center gap-3">
            <span className="size-6 shrink-0 rounded-md bg-white shadow-xs" />
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white">
              <span style={{ ...vars({ "--w": r.w }), ...delay(k * 0.3) }} className={cn("anim-bar block h-full rounded-full", r.off ? "bg-amber-400" : "bg-brand-button")} />
            </span>
            <Switch on={!r.off} animated={r.off} />
          </div>
        ))}
      </Stage>
    );
  }
  if (i === 1) {
    // Có nhân viên: nhật ký ai làm gì hiện dần
    const people = ["bg-iris", "bg-violet", "bg-azure", "bg-iris"];
    return (
      <Stage className="grid h-36 content-center gap-2">
        {people.map((c, k) => (
          <div key={k} style={delay(k * 1.3)} className="anim-pop flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 shadow-xs">
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-white", c)}><UserRoundIcon className="size-3" /></span>
            <Skel className={k % 2 ? "w-16" : "w-24"} />
            <Skel className="w-8 bg-navy/5" />
            <span className={cn("ml-auto grid size-4 place-items-center rounded-full", k % 2 ? "bg-red-100 text-red-500" : "bg-emerald-100 text-emerald-600")}>
              {k % 2 ? <XIcon className="size-3" strokeWidth={3} /> : <CheckIcon className="size-3" strokeWidth={3} />}
            </span>
          </div>
        ))}
      </Stage>
    );
  }
  // Thuê agency: soi bảng số liệu
  return (
    <Stage className="grid h-36 content-center gap-2">
      <span aria-hidden className="anim-scan absolute inset-x-3 h-0.5 rounded-full bg-violet shadow-[0_0_12px_3px_rgba(154,99,255,.6)]" />
      {[0, 1, 2, 3].map((k) => (
        <div key={k} className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 shadow-xs">
          <Skel className="w-16" />
          <Skel className="w-10 bg-navy/5" />
          <span className="ml-auto text-[11px] font-bold tabular-nums text-navy/70">{[128, 94, 61, 37][k]}</span>
        </div>
      ))}
      <span style={delay(1)} className="anim-pop absolute right-3 bottom-2 grid size-7 place-items-center rounded-full bg-emerald-500 text-white shadow-md"><ShieldCheckIcon className="size-4" /></span>
    </Stage>
  );
}

/* ----------------------------------------------------------- dùng thế nào */

function Chip({ tone, children, d, icon }: { tone: "good" | "bad" | "info"; children: React.ReactNode; d: number; icon?: React.ReactNode }) {
  return (
    <span
      style={delay(d)}
      className={cn(
        "anim-pop inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
        tone === "good" && "bg-emerald-100 text-emerald-700",
        tone === "bad" && "bg-red-100 text-red-600",
        tone === "info" && "bg-white text-navy shadow-xs",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function UseCaseScene({ i, tags }: { i: number; tags: string[] }) {
  if (i === 0) {
    // xếp hạng bài, bài cuối "tắt"
    const ws = ["88%", "56%", "9%"];
    return (
      <Stage className="grid h-[7.5rem] content-center gap-2.5">
        {ws.map((w, k) => (
          <div key={k} className="flex items-center gap-2">
            <span className="w-12 shrink-0 text-[11px] font-medium text-navy/70">{tags[k]}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white">
              <span style={{ ...vars({ "--w": w }), ...delay(k * 0.3) }} className={cn("anim-bar block h-full rounded-full", k === 2 ? "bg-amber-400" : "bg-brand-button")} />
            </span>
            <span className="w-12 shrink-0">{k === 2 && <Chip tone="bad" d={1.8}>{tags[3]}</Chip>}</span>
          </div>
        ))}
      </Stage>
    );
  }
  if (i === 1) {
    // ưu đãi của đối thủ (xanh) và điểm khách chê (đỏ)
    return (
      <Stage className="grid h-[7.5rem] grid-cols-2 content-center gap-3">
        <div className="grid justify-items-start gap-2">
          <GiftIcon className="size-4 text-emerald-600" />
          <Chip tone="good" d={0}>{tags[0]}</Chip>
          <Chip tone="good" d={0.6}>{tags[1]}</Chip>
        </div>
        <div className="grid justify-items-start gap-2">
          <ThumbsDownIcon className="size-4 text-red-500" />
          <Chip tone="bad" d={1.4}>{tags[2]}</Chip>
          <Chip tone="bad" d={2}>{tags[3]}</Chip>
        </div>
      </Stage>
    );
  }
  if (i === 2) {
    // đánh giá 1 sao → nỗi đau
    return (
      <Stage className="grid h-[7.5rem] grid-cols-[auto_auto_1fr] items-center gap-3">
        <div className="flex flex-col gap-1">
          {[0, 1, 2].map((r) => (
            <span key={r} className="flex gap-0.5">
              {[0, 1, 2, 3, 4].map((s) => (
                <StarIcon key={s} className={cn("size-3", s === 0 ? "fill-amber-400 text-amber-400" : "text-navy/15")} />
              ))}
            </span>
          ))}
        </div>
        <ArrowRightIcon className="nudge-x size-4 text-iris" />
        <div className="grid justify-items-start gap-1.5">
          {tags.map((tg, k) => <Chip key={tg} tone="bad" d={k * 0.7} icon={<TriangleAlertIcon className="size-3" />}>{tg}</Chip>)}
        </div>
      </Stage>
    );
  }
  // agency: CPM của một tài khoản vọt lên
  const cols = ["30%", "34%", "28%", "36%", "32%", "40%", "100%"];
  return (
    <Stage className="h-[7.5rem]">
      <div className="absolute inset-x-3 top-2.5 flex items-center justify-between">
        <span className="text-[11px] font-medium text-navy/70">{tags[1]}</span>
        <Chip tone="bad" d={1.6} icon={<TriangleAlertIcon className="size-3" />}>{tags[0]}</Chip>
      </div>
      <div className="absolute inset-x-3 bottom-2.5 flex h-[4.2rem] items-end gap-2">
        {cols.map((h, k) => (
          <span key={k} style={{ ...vars({ "--h": h }), ...delay(k * 0.1) }} className={cn("anim-col flex-1 rounded-t-md", k === 6 ? "bg-red-400" : "bg-brand-button opacity-80")} />
        ))}
      </div>
    </Stage>
  );
}

/* --------------------------------------------------------------- tính năng */

function HPipe({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative block h-px bg-gradient-to-r from-iris/20 via-iris/50 to-violet/30", className)}>
      {[0, 0.8, 1.6].map((d) => (
        <span key={d} style={delay(d)} className="anim-dot-x absolute top-1/2 left-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-iris shadow-[0_0_8px_2px_rgba(94,92,240,.5)]" />
      ))}
    </span>
  );
}

export function FeatureScene({ i }: { i: number }) {
  if (i === 0) {
    // nhiều nền tảng → một link
    return (
      <Stage className="flex h-28 items-center justify-between gap-3">
        <div className="grid gap-1.5">
          {[<FacebookMark key="f" className="size-4" />, <TikTokMark key="t" className="size-4" />, <GoogleAdsMark key="g" className="size-4" />].map((m, k) => (
            <span key={k} className="grid size-7 place-items-center rounded-full bg-white shadow-xs">{m}</span>
          ))}
        </div>
        <HPipe className="flex-1" />
        <span className="bg-brand-button grid size-14 place-items-center rounded-2xl text-sm font-black text-white shadow-md shadow-iris/30">MCP</span>
      </Stage>
    );
  }
  if (i === 1) {
    // phân quyền: admin bật hết, nhân viên bị giới hạn
    return (
      <Stage className="grid h-28 content-center gap-2.5">
        {[{ Icon: CrownIcon, tone: "bg-iris", sw: [true, true, true] }, { Icon: UserRoundIcon, tone: "bg-violet", sw: [true, false, false] }].map((r, k) => (
          <div key={k} className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 shadow-xs">
            <span className={cn("grid size-6 place-items-center rounded-full text-white", r.tone)}><r.Icon className="size-3.5" /></span>
            <span className="ml-auto flex gap-1.5">
              {r.sw.map((on, s) => <Switch key={s} on={on} />)}
            </span>
            {k === 1 && <LockIcon className="size-3.5 text-navy/40" />}
          </div>
        ))}
      </Stage>
    );
  }
  if (i === 2) {
    // ngân sách chạy tới trần thì dừng
    return (
      <Stage className="grid h-28 content-center gap-3">
        <div className="relative">
          <span className="block h-3 overflow-hidden rounded-full bg-white">
            <span style={vars({ "--w": "68%" })} className="anim-bar block h-full rounded-full bg-brand-button" />
          </span>
          <span className="absolute -top-2 left-[68%] h-7 w-px border-l-2 border-dashed border-red-400" />
          <span style={delay(1.8)} className="anim-pop absolute -top-7 left-[68%] grid size-6 -translate-x-1/2 place-items-center rounded-full bg-emerald-500 text-white shadow-md"><ShieldCheckIcon className="size-3.5" /></span>
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((k) => <Skel key={k} className={k === 0 ? "w-10" : "w-6"} />)}
        </div>
      </Stage>
    );
  }
  if (i === 3) {
    // quét thị trường: lưới sản phẩm, vạch quét chạy qua
    return (
      <Stage className="grid h-28 grid-cols-3 content-center gap-2">
        <span aria-hidden className="anim-scan absolute inset-x-3 h-0.5 rounded-full bg-violet shadow-[0_0_12px_3px_rgba(154,99,255,.6)]" />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <div key={k} className="grid gap-1 rounded-md bg-white p-1.5 shadow-xs">
            <span className="h-4 rounded bg-gradient-to-br from-iris/20 to-sky/40" />
            <Skel className="w-3/4" />
          </div>
        ))}
      </Stage>
    );
  }
  if (i === 4) {
    // tin nhắn Telegram hiện ra
    return (
      <Stage className="flex h-28 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white shadow-xs"><TelegramMark className="size-5" /></span>
        <div style={delay(0.3)} className="anim-pop grid flex-1 gap-1.5 rounded-xl rounded-tl-sm bg-white p-2.5 shadow-xs">
          <Skel className="w-4/5" />
          <Skel className="w-3/5 bg-navy/5" />
        </div>
        <BellIcon className="anim-wiggle size-5 shrink-0 text-iris" />
      </Stage>
    );
  }
  // tự host: máy chủ có đèn nháy, sao lưu xoay vòng
  return (
    <Stage className="flex h-28 items-center justify-between gap-4">
      <div className="grid flex-1 gap-1.5">
        {[0, 1, 2].map((k) => (
          <div key={k} className="flex items-center gap-2 rounded-md bg-white px-2 py-1.5 shadow-xs">
            <span style={delay(k * 0.5)} className="anim-blink size-2 rounded-full bg-emerald-500" />
            <Skel className="w-12" />
          </div>
        ))}
      </div>
      <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white shadow-xs">
        <RefreshCwIcon className="anim-spin size-7 text-iris/70" />
        <ShieldCheckIcon className="absolute size-3.5 text-emerald-600" />
      </span>
    </Stage>
  );
}
