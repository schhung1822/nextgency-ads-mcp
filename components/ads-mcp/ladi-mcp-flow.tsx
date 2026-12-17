"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "" | "f" | "b" | "a" | "fb";

type Step = {
  t: string;
  d: string;
  /** Các khối đang sáng: ban, ai, mcp, pf */
  n: string[];
  /** Chế độ đường nối 1, 2, 3: f = lệnh đi, b = số thật trả về, a = chờ duyệt */
  c: Partial<Record<1 | 2 | 3, Mode>>;
  tl?: string[];
  p?: string[];
  /** Lời nhắn trong khung chat của "Bạn"; em là câu AI hỏi lại (nếu có) */
  em?: string;
  b: string;
  /** Dòng trạng thái của trợ lý AI */
  a: string;
};

const STEPS: Step[] = [
  { t: "Bạn nhắn 1 câu", d: "Nhắn tiếng Việt như nhắn cho nhân viên, ngay trong Claude hoặc ChatGPT.", n: ["ban", "ai"], c: { 1: "f" }, b: "Hôm qua mẫu nào lỗ? Tắt giúp anh.", a: "Đang đọc yêu cầu…" },
  { t: "AI chọn công cụ", d: "Ads MCP đưa cho AI danh sách công cụ nó được dùng. AI tự chọn đúng công cụ cho việc bạn giao.", n: ["ai", "mcp"], c: { 1: "f", 2: "f" }, tl: ["get"], b: "Hôm qua mẫu nào lỗ? Tắt giúp anh.", a: "→ ads_get_report\n   hôm qua · theo quảng cáo" },
  { t: "Lấy số thật", d: "Ads MCP gọi API chính thức của Meta bằng quyền tài khoản của bạn. AI đọc số thật, không phải số chép tay.", n: ["mcp", "pf", "ai"], c: { 2: "b", 3: "fb" }, tl: ["get"], p: ["fb"], b: "Hôm qua mẫu nào lỗ? Tắt giúp anh.", a: "← 12 quảng cáo\n   Bản C: chi 410.000đ, 0 đơn" },
  { t: "Bạn duyệt, AI mới làm", d: "Việc tốn tiền luôn hiện xem trước. Bạn đồng ý thì lệnh mới chạy, xong báo về Telegram hoặc Zalo.", n: ["ban", "ai", "mcp", "pf"], c: { 1: "a", 2: "f", 3: "f" }, tl: ["set", "tg"], p: ["fb", "tg", "zl"], em: "AI: Tắt Bản C nhé?", b: "Bạn: Đồng ý", a: "→ ads_set_status\n   Bản C → tạm dừng ✓" },
  { t: "Một câu, nhiều nền tảng", d: "Cùng một câu lệnh, AI đọc cả Facebook, TikTok, Google, nhiều tài khoản một lúc, gom về một bảng.", n: ["ban", "ai", "mcp", "pf"], c: { 1: "f", 2: "f", 3: "fb" }, tl: ["get"], p: ["fb", "tt", "gg", "oa"], b: "Tuần này cả 3 nền tảng chi bao nhiêu, ra bao nhiêu đơn?", a: "→ ads_get_report ×3\n   gom 7 tài khoản → 1 bảng" },
];

const TOOLS: [string, string][] = [
  ["get", "ads_get_report"], ["set", "ads_set_status"], ["bud", "ads_update_budget"],
  ["cre", "meta_create_ad"], ["drv", "drive_list_files"], ["tg", "zalo_send_message"],
];

const STEP_MS = 5200;

/** Hai nửa của một đường nối: nửa trên là lệnh đi, nửa dưới là số trả về hoặc chờ duyệt. */
function lineClasses(mode: Mode = "") {
  return [
    "ln" + (mode.includes("f") ? " f" : ""),
    "ln" + (mode.includes("b") ? " b" : mode.includes("a") ? " a" : ""),
  ] as const;
}

function Connector({ mode }: { mode?: Mode }) {
  const [top, bottom] = lineClasses(mode);
  return <div className="cn"><span className={top} /><span className={bottom} /></div>;
}

/** "Một câu lệnh chạy qua Ads MCP thế nào": 5 bước tự chạy lần lượt khi cuộn tới, bấm tên bước để xem lại. */
export function LadiMcpFlow() {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  // tick tăng mỗi lần chọn bước để thanh tiến độ của bước đó chạy lại từ đầu
  const [tick, setTick] = useState(0);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRun(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!run) return;
    const id = setTimeout(() => {
      setK((x) => (x + 1) % STEPS.length);
      setTick((x) => x + 1);
    }, STEP_MS);
    return () => clearTimeout(id);
  }, [run, k, tick]);

  function pick(i: number) {
    setRun(true);
    setK(i);
    setTick((x) => x + 1);
  }

  const s = STEPS[k];
  const on = (id: string) => s.n.includes(id);
  const hasTool = (id: string) => (s.tl ?? []).includes(id);
  const hasPf = (id: string) => (s.p ?? []).includes(id);
  const pf = (id: string, label: string, rp = false) => (
    <span className={(rp ? "rp" : "") + (hasPf(id) ? " on" : "")}>{label}</span>
  );

  return (
    <div className="fl" ref={ref}>
      <p className="fh">Một câu lệnh chạy qua Ads MCP thế nào</p>
      <div className="stp" style={{ "--dur": `${STEP_MS}ms` } as React.CSSProperties}>
        {STEPS.map((st, i) => (
          <button key={st.t} type="button" aria-label={`Bước ${i + 1}: ${st.t}`} className={i === k ? "on" : ""} onClick={() => pick(i)}>
            <b>{i + 1}</b>{st.t}<i key={i === k ? tick : "off"} />
          </button>
        ))}
      </div>
      <div className="cap">
        <span className="no">{k + 1}</span>
        <div><b>{s.t}</b><p>{s.d}</p></div>
      </div>
      <div className="dg">
        <div className={"nd" + (on("ban") ? " on" : "")}>
          <small>BẠN</small>
          <span className="who">Chủ hoặc người chạy quảng cáo</span>
          <div className="bub">{s.em && <em>{s.em}</em>}{s.b}</div>
        </div>
        <Connector mode={s.c[1]} />
        <div className={"nd" + (on("ai") ? " on" : "")}>
          <small>TRỢ LÝ AI</small>
          <div className="ch"><span>Claude</span><span>ChatGPT</span><span>Claude Code</span><span>Gemini CLI</span></div>
          <div className="st">{s.a}</div>
        </div>
        <Connector mode={s.c[2]} />
        <div className={"nd core" + (on("mcp") ? " on" : "")}>
          <small>ADS MCP · MÁY CHỦ RIÊNG</small>
          <b>Danh sách công cụ</b>
          <ul className="tl">
            {TOOLS.map(([id, name]) => <li key={id} className={hasTool(id) ? "on" : ""}>{name}</li>)}
          </ul>
          <p className="key">Giữ chìa khoá tài khoản · AI không thấy mật khẩu</p>
        </div>
        <Connector mode={s.c[3]} />
        <div className={"nd" + (on("pf") ? " on" : "")}>
          <small>NỀN TẢNG</small>
          <div className="pg"><em>Quảng cáo</em>{pf("fb", "Facebook · Instagram")}{pf("tt", "TikTok")}{pf("gg", "Google · YouTube")}{pf("oa", "OpenAI Ads")}</div>
          <div className="pg"><em>Dữ liệu</em>{pf("fp", "Fanpage · Messenger")}{pf("dr", "Google Drive · Sheets")}</div>
          <div className="pg"><em>Báo về</em>{pf("tg", "Telegram", true)}{pf("zl", "Zalo", true)}</div>
        </div>
      </div>
      <div className="leg">
        <span><i className="ln f" />Lệnh đi</span>
        <span><i className="ln b" />Số thật trả về</span>
        <span><i className="ln a" />Chờ bạn duyệt</span>
      </div>
      <p className="ill">Ví dụ minh hoạ · tên công cụ lấy đúng theo bộ công cụ của Ads MCP</p>
    </div>
  );
}
