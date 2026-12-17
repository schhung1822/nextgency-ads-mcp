"use client";

import { useEffect, useRef } from "react";

/**
 * "Năm 2027, chạy quảng cáo Facebook chỉ cần nhắn 1 câu": khung demo tự chạy 6 bước
 * (nhắn trong Claude → AI lên quảng cáo → duyệt → Trình quản lý quảng cáo → tin nhắn về → báo cáo sáng).
 *
 * Phần HTML dựng sẵn ở dưới; useEffect chạy một "đồng hồ" duy nhất (t, tính bằng giây) rồi cập nhật trực tiếp
 * các phần tử qua data-r (gõ chữ, bảng số, camera, chuyển cảnh). Cách này giữ đúng nhịp của bản thiết kế,
 * và các phần tử bị đổi trực tiếp đều không có con do React quản lý nên React không ghi đè chúng.
 */

type Step = [name: string, caption: string, layer: number, seconds: number, headline: string, sub: string];
type Rect = number[];
type Keyframe = [time: number, desktop: Rect, mobile: Rect, cut?: 1];

const STEPS: Step[] = [
  ["Bạn nhắn 1 câu", "Trong Claude, ChatGPT…", 0, 4.4, "Bạn chỉ cần <em>nhắn 1 câu</em>", "Trong Claude hoặc ChatGPT, như nhắn cho nhân viên."],
  ["AI tự làm", "Lấy video, lên 3 quảng cáo, đang tạm dừng", 0, 5.3, "AI tự <em>lên 3 quảng cáo</em>", "Lấy video trong Drive, tạo chiến dịch, để tạm dừng chờ bạn."],
  ['Bạn trả lời "Duyệt"', "Chưa duyệt thì chưa tốn tiền", 0, 3.7, "Bạn duyệt, <em>AI mới bật</em>", "Chưa duyệt thì chưa tốn đồng nào."],
  ["Quảng cáo chạy", "Trong Trình quản lý quảng cáo của bạn", 1, 5.2, "Quảng cáo chạy <em>ngay trong tài khoản</em>", "Mở Trình quản lý quảng cáo là thấy số."],
  ["Khách nhắn tin về", "Vào thẳng Fanpage của bạn", 2, 4.4, "Tin nhắn khách <em>về Fanpage</em> của bạn", "Nhân viên chỉ việc chốt đơn."],
  ["AI canh cả đêm", "8h sáng bạn nhận báo cáo", 3, 4.8, "Bạn ngủ, <em>AI vẫn canh</em>", "8h sáng có báo cáo, chỉ việc đọc và duyệt."],
];

const ADS: [name: string, results: number, costPerResult: number, impressions: number, reach: number][] = [
  ["Bản A · 3 món phải thử", 12, 8000, 3240, 2880],
  ["Bản B · Cuối tuần ăn gì?", 5, 12400, 2110, 1940],
  ["Bản C · 200k ăn no", 1, 28000, 1020, 960],
];

const MESSAGES: [name: string, color: string, text: string][] = [
  ["Lan Anh", "#f59e0b", "Tối nay còn bàn 4 người không ạ?"],
  ["Minh Tuấn", "#8b5cf6", "Có món hàu nướng không shop?"],
  ["Hồng Nhung", "#ef4444", "Cho mình đặt 7h tối thứ 7 nhé"],
  ["Quốc Bảo", "#10b981", "Combo 2 người giá bao nhiêu ạ?"],
  ["Thu Hà", "#0ea5e9", "Quán còn mở đến mấy giờ ạ?"],
];

const TYPED_1 = "Lên 3 video mới trong Drive thành quảng cáo tin nhắn, 300k/ngày. Tối nay canh giúp anh.";
const TYPED_2 = "Duyệt";

// Mốc camera: [giây, khung nhìn trên máy tính, khung nhìn trên điện thoại, 1 = cắt cảnh không nội suy]
const FULL: Rect = [0, 0, 1280, 800];
const mobileRect = (r: Rect): Rect => [73 + r[0] * 0.885, 82 + r[1] * 0.885, r[2] * 0.885, r[3] * 0.885];
const CAMERA: Keyframe[] = [
  [0, FULL, mobileRect([362, 40, 566, 708]), 1],
  [0.6, [360, 40, 580, 750], mobileRect([362, 92, 566, 708])],
  [13.4, FULL, mobileRect([0, 0, 640, 800]), 1],
  [14.4, [100, 150, 640, 600], mobileRect([66, 110, 556, 695])],
  [18.6, [250, 10, 480, 780], [290, 20, 400, 500], 1],
  [20.6, [250, 10, 480, 780], [290, 60, 400, 500]],
  [23.0, [250, 10, 480, 780], [290, 40, 400, 500], 1],
];

// Đường đi con trỏ trong cửa sổ Claude: [giây, x, y, 1 = bấm]
const CURSOR: [number, number, number, 1?][] = [[2.2, 760, 560], [2.9, 888, 758, 1], [3.6, 820, 620], [10.0, 760, 560], [10.6, 888, 758, 1], [11.2, 820, 620]];

// Thông báo nổi: [từ giây, đến giây, tiêu đề, mô tả]
const TOASTS: [number, number, string, string][] = [
  [7.6, 9.6, "3 quảng cáo đã lên", "Đang tạm dừng, chưa tốn tiền"],
  [12.6, 13.4, "AI đã bật 3 quảng cáo", "Theo lệnh duyệt của bạn"],
  [15.6, 18.4, "Tin nhắn bắt đầu về", "6 khách trong 20 phút đầu"],
];

const nf = (x: number) => Math.round(x).toLocaleString("vi-VN");
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

function Ri({ children }: { children: React.ReactNode }) {
  return <svg className="ricon" viewBox="0 0 24 24">{children}</svg>;
}

export function LadiDemoPlayer() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const q = (key: string) => root.querySelector<HTMLElement>(`[data-r="${key}"]`)!;
    const isMobile = () => window.matchMedia("(max-width:700px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Thời điểm bắt đầu của từng bước, tổng thời lượng, và thời điểm bắt đầu của từng lớp (cửa sổ)
    const starts: number[] = [];
    let total = 0;
    STEPS.forEach((s) => {
      starts.push(total);
      total += s[3];
    });
    const layerStart: Record<number, number> = {};
    STEPS.forEach((s, i) => {
      if (!(s[2] in layerStart)) layerStart[s[2]] = starts[i];
    });

    q("sbar").innerHTML = STEPS.map(() => "<span><i></i></span>").join("");
    const bars = [...q("sbar").querySelectorAll<HTMLElement>("i")];
    const layers = [...root.querySelectorAll<HTMLElement>(".wcv .ly")];
    const wins = [...root.querySelectorAll<HTMLElement>(".wcv .win")];

    // Bảng quảng cáo (cảnh 2)
    const adRow = (name: string, label: string, muted = false) =>
      `<tr${muted ? ' style="color:#8a8d91"' : ""}><td><span class="tg2"></span></td><td${muted ? "" : ' class="nmc"'}>${name}</td><td><span class="dl"><i></i><em>${label}</em></span></td>${'<td class="n">–</td>'.repeat(5)}</tr>`;
    q("atb").innerHTML =
      ADS.map((a) => adRow(a[0], "Đang tắt")).join("") +
      ["Tháng 11 · Lẩu gà lá é", "Tháng 11 · Ảnh menu"].map((n) => adRow(n, "Đã tắt", true)).join("") +
      `<tr class="tot"><td></td><td>Kết quả từ 5 quảng cáo</td><td></td>${["tk", "tc", "ts", "ti", "tr"].map((k) => `<td class="n" data-r="${k}">–</td>`).join("")}</tr>`;
    const adRows = [...q("atb").querySelectorAll("tr")].slice(0, 3);

    // Danh sách tin nhắn (cảnh 3)
    q("ml2").innerHTML = MESSAGES.map(
      ([n, c, t], i) =>
        `<div class="cv2" data-at="${(0.5 + i * 0.7).toFixed(2)}"><span class="av" style="background:${c}">${n[0]}</span><span style="min-width:0"><b>${n}</b><span>${t}</span><small>Từ quảng cáo</small></span><i class="dt"></i></div>`,
    ).join("");

    const camera = (t: number): Rect => {
      const ix = isMobile() ? 2 : 1;
      let k = 0;
      while (k < CAMERA.length - 1 && t >= CAMERA[k + 1][0]) k++;
      const cur = CAMERA[k][ix] as Rect;
      if (CAMERA[k][3] || k === 0) return cur;
      const p = Math.min(1, (t - CAMERA[k][0]) / 1.0);
      const prev = CAMERA[k - 1][ix] as Rect;
      const e = ease(p);
      return cur.map((v, i) => prev[i] + (v - prev[i]) * e);
    };

    const place = (r: Rect) => {
      const stage = q("stg");
      const w = stage.clientWidth;
      const H = stage.clientHeight;
      const mob = isMobile();
      const y0 = mob ? q("cap").offsetHeight : 26;
      const h = H - y0;
      const vw = mob ? w : w * 0.64;
      const s = Math.min(vw / r[2], h / r[3]);
      const tx = vw / 2 - (r[0] + r[2] / 2) * s;
      const ty = y0 + h / 2 - (r[1] + r[3] / 2) * s;
      q("wcv").style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    };

    const cursorAt = (lt: number): [number, number, boolean] | null => {
      if (lt < 2.2 || (lt > 3.6 && lt < 10.0) || lt > 11.2) return null;
      let k = 0;
      while (k < CURSOR.length - 1 && lt >= CURSOR[k + 1][0]) k++;
      const a = CURSOR[k];
      const b = CURSOR[k + 1] ?? a;
      const p = b === a ? 1 : ease(Math.min(1, (lt - a[0]) / (b[0] - a[0])));
      return [a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, (lt >= 2.9 && lt < 3.4) || (lt >= 10.6 && lt < 11.1)];
    };

    // Tiêu đề bên phải (máy tính): từng chữ hiện dần
    const writePanel = (k: number) => {
      const words = STEPS[k][4].split(/(<em>.*?<\/em>)/).flatMap((x) => (x.startsWith("<em>") ? [x] : x.split(" ").filter(Boolean)));
      let d = 0;
      q("spb").innerHTML = words.map((w) => `<span class="wd" style="animation-delay:${(d += 0.08).toFixed(2)}s">${w}</span>`).join(" ");
      q("sps").innerHTML = `<span class="wd" style="animation-delay:${(d + 0.25).toFixed(2)}s">${STEPS[k][5]}</span>`;
      q("sno").textContent = "BƯỚC 0" + (k + 1);
    };

    let lastStep = -1;
    let flashing = false;

    const render = (t: number) => {
      let k = 0;
      while (k < STEPS.length - 1 && t >= starts[k + 1]) k++;
      const p = (t - starts[k]) / STEPS[k][3];
      bars.forEach((b, i) => (b.style.width = (i < k ? 100 : i === k ? p * 100 : 0) + "%"));
      q("mno").textContent = String(k + 1);
      q("mt").textContent = STEPS[k][0];
      q("md").textContent = STEPS[k][1];
      if (k !== lastStep) {
        writePanel(k);
        lastStep = k;
      }

      const L = STEPS[k][2];
      const lt = t - layerStart[L];
      layers.forEach((e, i) => e.classList.toggle("on", i === L));
      wins.forEach((w, i) => w.classList.toggle("on", i === L));
      place(camera(t));
      layers[L].querySelectorAll<HTMLElement>("[data-at]").forEach((e) => e.classList.toggle("in", lt >= +e.dataset.at!));

      const toast = TOASTS.find((x) => t >= x[0] && t < x[1]);
      q("tst").classList.toggle("on", !!toast);
      if (toast) {
        q("tsb").textContent = toast[2];
        q("tss").textContent = toast[3];
      }

      if (L === 0) {
        const lay = layers[0];
        lay.querySelectorAll<HTMLElement>("[data-at2]").forEach((e) => (e.style.display = lt >= +e.dataset.at2! ? "" : "none"));
        lay.querySelectorAll<HTMLElement>("[data-d]").forEach((e) => e.classList.toggle("dn", lt >= +e.dataset.d!));
        let typed = "";
        let typing = false;
        if (lt >= 0.5 && lt < 3.1) {
          typed = TYPED_1.slice(0, Math.round(((lt - 0.5) / 2.3) * TYPED_1.length));
          typing = true;
        } else if (lt >= 9.9 && lt < 10.7) {
          typed = TYPED_2.slice(0, Math.round(((lt - 10) / 0.4) * TYPED_2.length));
          typing = true;
        }
        q("ctx").textContent = typed;
        q("ctx").classList.toggle("ty", typing);
        q("cgo").classList.toggle("hit", (lt >= 2.9 && lt < 3.15) || (lt >= 10.6 && lt < 10.85));
        q("gr").style.opacity = lt < 3.1 ? "1" : "0";
        const c = cursorAt(lt);
        const cur = q("cur");
        cur.style.opacity = c ? "1" : "0";
        if (c) {
          cur.style.transform = `translate(${c[0]}px,${c[1]}px)`;
          cur.classList.toggle("ck", c[2]);
        }
        const wrap = q("cvw");
        const h = wrap.offsetHeight;
        const limit = 600;
        wrap.style.transform = h > limit ? `translateY(${limit - h}px)` : "none";
      }

      if (L === 1) {
        const flash = q("afl");
        if (lt >= 0.5 && lt < 1.5) {
          if (!flashing) {
            flash.classList.remove("go");
            void flash.offsetWidth;
            flash.classList.add("go");
            flashing = true;
          }
        } else flashing = false;
        q("aup").textContent = lt < 1.3 ? "Đang cập nhật…" : "Đã cập nhật vừa xong";
        let results = 0, spent = 0, impressions = 0, reach = 0;
        adRows.forEach((r, i) => {
          const on = lt >= 1.3 + i * 0.15;
          const active = lt >= 2.4;
          const td = r.children as HTMLCollectionOf<HTMLElement>;
          (td[0].firstChild as HTMLElement).classList.toggle("on", on);
          const dl = td[2].firstChild as HTMLElement;
          dl.className = "dl" + (on ? (active ? " g" : " b") : "");
          (dl.lastChild as HTMLElement).textContent = on ? (active ? "Đang hoạt động" : "Đang học") : "Đang tắt";
          const prog = Math.max(0, Math.min(1, (lt - 2.5) / 2.4));
          const a = ADS[i];
          const m = Math.round(a[1] * prog);
          const sp = a[1] * a[2] * prog;
          const im = a[3] * prog;
          const re = a[4] * prog;
          results += m;
          spent += sp;
          impressions += im;
          reach += re;
          td[3].innerHTML = on && prog > 0 ? `${m}<small>Lượt bắt đầu trò chuyện</small>` : "–";
          td[4].textContent = on && m ? nf(a[2]) + " ₫" : "–";
          td[5].textContent = on && prog > 0 ? nf(Math.round(sp / 1000) * 1000) + " ₫" : "–";
          td[6].textContent = on && prog > 0 ? nf(im) : "–";
          td[7].textContent = on && prog > 0 ? nf(re) : "–";
        });
        q("tk").textContent = results ? String(results) : "–";
        q("tc").textContent = results ? nf(spent / results) + " ₫" : "–";
        q("ts").textContent = spent ? nf(Math.round(spent / 1000) * 1000) + " ₫" : "–";
        q("ti").textContent = impressions ? nf(impressions) : "–";
        q("tr").textContent = reach ? nf(reach * 0.93) : "–";
      }

      if (L === 2) {
        const n = [...layers[2].querySelectorAll(".cv2")].filter((e) => e.classList.contains("in")).length;
        q("mcn2").textContent = n + " mới";
      }
    };

    // Đồng hồ chạy khi khung demo nằm trong màn hình; reduce-motion thì đứng yên ở cuối bước 2
    let t = 0;
    let last: number | null = null;
    let visible = false;
    let started = false;
    let raf = 0;

    const stepAt = () => {
      let k = 0;
      while (k < STEPS.length - 1 && t >= starts[k + 1]) k++;
      return k;
    };
    const goTo = (i: number) => {
      i = (i + STEPS.length) % STEPS.length;
      t = reduced ? starts[i] + STEPS[i][3] - 0.01 : starts[i] + 0.001;
      render(t);
    };
    const onStageClick = (e: MouseEvent) => {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      goTo(e.clientX - rect.left < rect.width * 0.33 ? stepAt() - 1 : stepAt() + 1);
    };
    const onBarClick = (e: MouseEvent) => {
      e.stopPropagation();
      const span = (e.target as HTMLElement).closest("span");
      if (span) goTo([...q("sbar").children].indexOf(span));
    };
    q("stg").addEventListener("click", onStageClick);
    q("sbar").addEventListener("click", onBarClick);

    const resize = new ResizeObserver(() => render(t));
    resize.observe(q("stg"));
    const visibility = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          visible = e.isIntersecting;
          if (visible && !started) {
            started = true;
            t = 0;
          }
        }),
      { threshold: 0.35 },
    );
    visibility.observe(root);

    const loop = (ts: number) => {
      if (visible && !reduced) {
        if (last !== null) t = (t + (ts - last) / 1000) % total;
        last = ts;
        render(t);
      } else last = null;
      raf = requestAnimationFrame(loop);
    };
    if (reduced) goTo(1);
    else {
      render(0);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
      q("stg").removeEventListener("click", onStageClick);
      q("sbar").removeEventListener("click", onBarClick);
    };
  }, []);

  return (
    <div className="pl" ref={ref}>
      <div className="stg" data-r="stg">
        <div className="cap2" data-r="cap">
          <div className="sbar" data-r="sbar" />
          <div className="mcap">
            <span className="no" data-r="mno">1</span>
            <span><b data-r="mt" /><small data-r="md" /></span>
          </div>
        </div>
        <div className="spn">
          <span className="sno" data-r="sno" />
          <b data-r="spb" />
          <small data-r="sps" />
        </div>
        <div className="tst" data-r="tst">
          <span className="ti"><svg viewBox="0 0 24 24" aria-hidden><path d="M20 6L9 17l-5-5" /></svg></span>
          <span><b data-r="tsb" /><small data-r="tss" /></span>
        </div>
        <div className="vp">
          <div className="wcv" data-r="wcv">
            {/* Cảnh 1: Claude */}
            <div className="win">
              <div className="bb"><i /><i /><i /><span>claude.ai</span></div>
              <div className="ly cl">
                <div className="rail">
                  <i><Ri><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></Ri></i>
                  <i className="nw"><Ri><path d="M12 6v12M6 12h12" /></Ri></i>
                  <i><Ri><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Ri></i>
                  <i><Ri><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></Ri></i>
                  <i className="me">N</i>
                </div>
                <div className="hd">Lên quảng cáo 3 video mới<small>⌄</small><span className="sh">Chia sẻ</span></div>
                <div className="gr" data-r="gr">Tối nay chạy gì, anh?</div>
                <div className="cvp">
                  <div className="cvw" data-r="cvw">
                    <div className="ub" data-at="3.2"><p>Lên 3 video mới trong Drive thành quảng cáo tin nhắn, 300k/ngày. Tối nay canh giúp anh.</p></div>
                    <div className="tu" data-at="4.5">
                      <div className="hdr">Ads MCP</div>
                      <div data-d="5.2"><span className="sp" /><code>drive_list_files</code><em>3 video mới</em></div>
                      <div data-d="6.0" data-at2="5.3"><span className="sp" /><code>meta_create_campaign</code><em>Tin nhắn · 300.000đ/ngày</em></div>
                      <div data-d="7.2" data-at2="6.1"><span className="sp" /><code>meta_create_ad</code><small>×3</small><em>Đang tạm dừng</em></div>
                    </div>
                    <div className="ai" data-at="7.6">Em đã lên 3 quảng cáo từ 3 video mới, <b>đang tạm dừng</b>:<ul><li>Bản A · 3 món phải thử</li><li>Bản B · Cuối tuần ăn gì?</li><li>Bản C · 200k ăn no</li></ul>Anh duyệt là em bật chạy 300.000đ/ngày.</div>
                    <div className="ub" data-at="10.9"><p>Duyệt</p></div>
                    <div className="tu" data-at="11.4">
                      <div className="hdr">Ads MCP</div>
                      <div data-d="12.2"><span className="sp" /><code>ads_set_status</code><small>×3</small><em>Đang chạy</em></div>
                    </div>
                    <div className="ai" data-at="12.5">Đã bật 3 quảng cáo. Tối nay em kiểm tra <b>3 giờ/lần</b>, có gì em báo anh ngay.</div>
                  </div>
                </div>
                <svg className="cur" data-r="cur" viewBox="0 0 24 24" aria-hidden><path d="M4 2l16 10-7 1.5L9.5 21z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                <div className="cmpz">
                  <span className="tx" data-r="ctx" />
                  <div className="bt"><i>+</i><i>⚙</i><span className="md">Ads MCP đã kết nối</span><i className="go" data-r="cgo">↑</i></div>
                </div>
              </div>
            </div>

            {/* Cảnh 2: Trình quản lý quảng cáo */}
            <div className="win">
              <div className="bb"><i /><i /><i /><span>adsmanager.facebook.com</span></div>
              <div className="ly am">
                <div className="rail">
                  <i><Ri><path d="M4 6h16M4 12h16M4 18h16" /></Ri></i>
                  <i className="mt"><Ri><path d="M4 20V11M10 20V5M16 20v-6M2 20h20" /></Ri></i>
                  <i><Ri><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></Ri></i>
                  <i><Ri><path d="M3 3v18h18" /><path d="M7 14l4-4 4 4 5-5" /></Ri></i>
                  <i><Ri><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /></Ri></i>
                </div>
                <div className="tp"><b>Trình quản lý quảng cáo</b><span className="ac">Quán của bạn ⌄</span><span className="up" data-r="aup">Đang cập nhật…</span><span className="dt">Hôm nay: 14 thg 12, 2026 ⌄</span></div>
                <div className="sr">🔍 Tìm kiếm để lọc theo tên, ID hoặc chỉ số</div>
                <div className="tabs"><span><i />Chiến dịch</span><span><i />Nhóm quảng cáo</span><span className="on"><i />Quảng cáo</span></div>
                <div className="tb"><span className="cr">+ Tạo</span><span>Sao chép</span><span>Chỉnh sửa</span><span>Thử nghiệm A/B</span><span>Xem thêm ⌄</span><span className="r">Cột: Hiệu quả ⌄</span><span>Báo cáo ⌄</span></div>
                <div className="tw">
                  <table>
                    <colgroup><col style={{ width: 72 }} /><col style={{ width: 190 }} /><col style={{ width: 140 }} /><col style={{ width: 140 }} /><col style={{ width: 140 }} /><col style={{ width: 140 }} /><col style={{ width: 125 }} /><col /></colgroup>
                    <thead><tr><th>Tắt/Bật</th><th>Quảng cáo</th><th>Phân phối ↑</th><th className="n">Kết quả</th><th className="n">Chi phí trên mỗi kết quả</th><th className="n">Số tiền đã chi tiêu</th><th className="n">Lượt hiển thị</th><th className="n">Người tiếp cận</th></tr></thead>
                    <tbody data-r="atb" />
                  </table>
                </div>
                <div className="fl" data-r="afl" />
              </div>
            </div>

            {/* Cảnh 3: Messenger trên điện thoại */}
            <div className="ly ps phl">
              <div className="ph"><div className="scr">
                <div className="sb"><span>21:52</span><i>●●● ▮</i></div>
                <div className="mh"><b>Đoạn chat</b><i data-r="mcn2">0 mới</i></div>
                <div className="ms">🔍 Tìm kiếm</div>
                <div className="ml" data-r="ml2" />
              </div></div>
            </div>

            {/* Cảnh 4: màn hình khoá, báo cáo sáng */}
            <div className="ly ps phl">
              <div className="ph"><div className="scr lk2">
                <div className="sb"><span /><i>●●● ▮</i></div>
                <div className="lt"><small>Thứ Bảy, 14 tháng 12</small><b>8:00</b></div>
                <div className="nt">
                  <div className="no2" data-at="0.6"><span className="ia">✈</span><header>Báo cáo sáng<small>8:00</small></header><p>Hôm qua: <b>63 tin nhắn · 9 đơn</b>. Đã chi 1,38 triệu.</p></div>
                  <div className="no2" data-at="1.6"><span className="ia">✈</span><header>Ads MCP<small>02:00</small></header><p>Bản C chưa ra đơn, đã <b>tắt lúc 2h sáng</b> để không tốn thêm tiền.</p></div>
                  <div className="no2" data-at="2.6"><span className="ia">✈</span><header>Ads MCP<small>8:00</small></header><p>Bản A ra đơn tốt nhất. Thêm <b>100k/ngày</b> cho bản này nhé anh?</p></div>
                </div>
              </div></div>
            </div>
          </div>
        </div>
      </div>
      <p className="pdemo">Ví dụ minh hoạ, giao diện dựng lại theo Claude và Trình quản lý quảng cáo</p>
    </div>
  );
}
