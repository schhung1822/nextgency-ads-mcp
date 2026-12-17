import type { Metadata } from "next";
import Image from "next/image";
import { RegistrationCard } from "@/components/ads-mcp/consult-form";
import { LadiDemoPlayer } from "@/components/ads-mcp/ladi-demo-player";
import { LadiHeroVideo } from "@/components/ads-mcp/ladi-hero-video";
import { LadiMcpFlow } from "@/components/ads-mcp/ladi-mcp-flow";
import AnimatedContent from "@/components/react-bits/AnimatedContent";
import NeonGlyphs from "@/components/react-bits/NeonGlyphs";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import StarBorder from "@/components/react-bits/StarBorder";
import { ADS_MCP, POLICIES, SITE, formatVnd, telHref } from "@/lib/site";
import "./ladipage.css";

export const metadata: Metadata = {
  title: "Chạy quảng cáo Facebook bằng AI | Nextgency",
  description: `Nhắn một câu, AI lên quảng cáo Facebook, tối ưu mỗi ngày và báo cáo mỗi sáng. Như có một team marketing giỏi bên cạnh. Chỉ ${formatVnd(ADS_MCP.price)}/tháng.`,
  alternates: { canonical: "/auto-ads-ai" },
};

/** 4_000_000 -> "4 triệu", 3_990_000 -> "3,99 triệu" (giá lấy từ ADS_MCP để không lệch với phần còn lại của site). */
const PRICE = `${String(ADS_MCP.price / 1_000_000).replace(".", ",")} triệu`;

const gains = [
  { icon: "wallet", title: "Tiết kiệm chi phí", text: `${PRICE} thay 10–30 triệu` },
  { icon: "clock", title: "Tối ưu thời gian", text: "Bớt việc bấm tay" },
  { icon: "bars", title: "Quyết nhanh hơn", text: "8h sáng có báo cáo" },
  { icon: "eye", title: "Test video hiệu quả", text: "Biết video nào ra đơn" },
  { icon: "up", title: "Chiến dịch tốt hơn", text: "Soát số mỗi ngày" },
  { icon: "toggle", title: "Tối ưu ngân sách", text: "Tắt sớm mẫu tốn tiền" },
  { icon: "user", title: "Tối ưu nhân sự", text: "Không nuôi thêm người" },
  { icon: "video", title: "Tặng 3–5 video/tháng", text: "Từ clip bạn quay" },
];

type Mark = "ok" | "no" | "mid";
const MARKS: Record<Mark, string> = { ok: "✓", no: "✕", mid: "–" };
const comparison: [task: string, humanMark: Mark, human: string, aiMark: Mark, ai: string][] = [
  ["Dựng video từ clip bạn quay", "mid", "Thuê người dựng", "ok", "3–5 video/tháng"],
  ["Lên chiến dịch, quảng cáo", "mid", "1–2 tiếng mỗi lần", "ok", "Vài phút, chờ bạn duyệt"],
  ["Test nhiều mẫu cùng lúc", "mid", "Ít mẫu, làm tay", "ok", "Nhiều mẫu, nhiều câu mở đầu"],
  ["Canh số ban đêm, lễ Tết", "no", "Không ai canh", "ok", "3 giờ/lần, 24/24"],
  ["Tăng tiền mẫu ra đơn, tắt mẫu tốn tiền", "mid", "Chậm, theo ngày", "ok", "Ngay khi có số, bạn duyệt"],
  ["Báo cáo", "mid", "Cuối tuần, tháng", "ok", "8h sáng mỗi ngày"],
  ["Nghỉ việc, ốm", "no", "Đứng việc", "ok", "Không ảnh hưởng"],
  ["Chi phí mỗi tháng", "no", "10–30 triệu", "ok", `từ ${PRICE}`],
];

const safety = [
  { icon: "toggle", text: "Quảng cáo mới tạo luôn để tạm dừng" },
  { icon: "check", text: "Việc tốn tiền: hiện xem trước, bạn đồng ý mới làm" },
  { icon: "shield", text: "Chìa khoá tài khoản nằm trên máy chủ riêng của bạn" },
  { icon: "user", text: "Phân quyền: chỉ xem, vận hành hoặc toàn quyền" },
];

const faqs = [
  ["Tôi cần quay gì?", "Sản phẩm cầm tay, món ăn cận, buổi làm dịch vụ, khách nói cảm nhận. Không cần đẹp, không cần dựng."],
  ["Mua key Ads MCP khác gì thuê phòng marketing?", "Mua key: team của bạn tự ra lệnh cho AI. Thuê phòng marketing: Nextgency làm hết, bạn chỉ quay clip và bấm duyệt."],
  ["Đang có người chạy hoặc agency thì sao?", "Tuần đầu chúng tôi xem lại quảng cáo đang chạy, chỉ ra mẫu nào ra đơn, mẫu nào tốn tiền. Bạn quyết chuyển hẳn hay chạy song song."],
  ["Lịch hẹn, doanh thu đo thế nào?", "Tin nhắn và chi phí lấy từ quảng cáo. Lịch hẹn, đơn và doanh thu cần nối sổ hẹn hoặc phần mềm bán hàng."],
  ["AI có tự đăng bài lên Fanpage không?", "Không. Việc đăng bài vẫn do bạn quyết."],
  [`${PRICE}/tháng đã gồm tiền chạy quảng cáo chưa?`, "Chưa. Tiền chạy quảng cáo bạn tự nạp vào tài khoản quảng cáo của mình và tự quyết mức chi."],
  ["Có chạy được quảng cáo cho livestream không?", "Được. AI lên quảng cáo cho bài live đang phát trên Trang của bạn để kéo thêm người vào xem, nhắn tin."],
  ["Tài khoản quảng cáo đứng tên ai?", "Tài khoản vẫn là của bạn. Bạn giữ toàn quyền và có thể ngừng kết nối bất cứ lúc nào."],
];

/** Biểu tượng nét mảnh dùng chung (khai báo một lần, gọi bằng <use href="#i-...">). */
function IconSprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <symbol id="i-video" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3z" /></symbol>
        <symbol id="i-bars" viewBox="0 0 24 24"><path d="M4 20V11M10 20V5M16 20v-6M2 20h20" /></symbol>
        <symbol id="i-up" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></symbol>
        <symbol id="i-eye" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></symbol>
        <symbol id="i-toggle" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="16" cy="12" r="3" /></symbol>
        <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></symbol>
        <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></symbol>
        <symbol id="i-wallet" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="14" rx="2" /><path d="M16 13h2M2 10h20" /></symbol>
        <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></symbol>
        <symbol id="i-check" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5" /></symbol>
      </defs>
    </svg>
  );
}

/** Ánh sáng đi theo con trỏ trên thẻ (SpotlightCard của reactbits), dùng màu bạc hà của trang. */
const cardGlow = {
  spotlightColor: "#2ee6c9",
  intensity: 0.16,
  spotlightSize: 220,
};

/** Cách hiện dần dùng chung cho các khối trong section: trượt nhẹ từ dưới lên khi cuộn tới (AnimatedContent của reactbits). */
const rise = { distance: 36, duration: 0.8, threshold: 0.12 } as const;

function Icon({ name }: { name: string }) {
  return <svg className="ic" aria-hidden><use href={`#i-${name}`} /></svg>;
}

export default function AdsMcpPage() {
  return (
    <div className="ladi">
      {/* AnimatedContent ẩn khối cho tới khi script chạy; tắt JavaScript thì hiện luôn để không mất nội dung. */}
      <noscript><style>{".ladi .invisible{visibility:visible!important}"}</style></noscript>
      <IconSprite />

      <nav className="topnav" aria-label="Điều hướng">
        <div className="w">
          <a href="#top" aria-label="Nextgency"><Image src="/brand/logo-light.png" alt="Nextgency" width={640} height={105} priority /></a>
          <div className="lk">
            <a href="#nam-2027">AI chạy thế nào</a>
            <a href="#chi-phi">Chi phí</a>
            <a href="#ads-mcp">Ads MCP</a>
            <a href="#form">Đăng ký</a>
          </div>
          <a className="btn" href="#form">Đăng ký tư vấn</a>
        </div>
      </nav>

      <main>
        <header className="hero" id="top">
          {/* Nền Neon Glyphs (reactbits): chữ neon trôi trong không gian 3D. Chỉ để trang trí nên ẩn khỏi trình đọc màn hình. */}
          <div className="hero-bg" aria-hidden>
            <NeonGlyphs
              colors={["#2ee6c9", "#62f2da", "#16c4ac", "#9ff3e4", "#0f8f80"]}
              characters="0123456789ADSAI%$+<>#"
              cellSize={16}
              speed={0.12}
              glow={1}
              brightness={1.35}
              aberration={0.25}
              fade={0.85}
              opacity={0.9}
              burstOnClick={false}
              dpr={1}
            />
          </div>
          <div className="w">
            <AnimatedContent trigger="mount" stagger={0.12} distance={34} duration={0.9} delay={0.1}>
              <h1>
                <span className="k1">Tăng doanh số</span>
                <span className="k2">Chạy quảng cáo Facebook hiệu quả cho doanh nghiệp <em>bằng AI</em></span>
              </h1>
              <p className="room">Phòng marketing Ads AI <b>1 NGƯỜI</b></p>
              <div className="cmp">
                <p className="hd">Chi phí mỗi tháng</p>
                <div className="cr"><span>Phòng marketing 1–2 người</span><em>10–30 triệu</em><i className="bar"><s style={{ "--w": "100%" } as React.CSSProperties} /></i></div>
                <div className="cr me"><span>Phòng marketing Ads AI <b>1 người</b></span><em>{PRICE}</em><i className="bar"><s style={{ "--w": "15%" } as React.CSSProperties} /></i></div>
                <p className="ft">Chưa gồm tiền quảng cáo</p>
              </div>
              <div className="cta">
                <StarBorder as="a" href="#form" className="btn font-extrabold! text-base!" radius={12} color="#eafff9" trailColor="#2ee6c9" duration={3.4} thickness={1.5} sparkle backgroundColor="#2ee6c9" textColor="#06110f">
                  Đăng ký tư vấn
                </StarBorder>
                <a className="btn o" href="#nam-2027">Xem AI chạy thế nào</a>
              </div>
            </AnimatedContent>
            <AnimatedContent className="vwrap" trigger="mount" direction="horizontal" distance={70} duration={1} delay={0.3} scale={0.97}>
              <LadiHeroVideo />
              <p className="vcap"><i />79 giây · Xem phòng này vận hành thế nào</p>
            </AnimatedContent>
          </div>
        </header>

        <section className="sec" id="nhan-duoc">
          <div className="w">
            <AnimatedContent {...rise}><h2 className="h2">Làm cùng AI, bạn nhận được</h2></AnimatedContent>
            <AnimatedContent className="gn3" stagger={0.07} distance={40} scale={0.96} duration={0.7} threshold={0.12}>
              {gains.map((g) => (
                <SpotlightCard key={g.title} {...cardGlow}><Icon name={g.icon} /><b>{g.title}</b><small>{g.text}</small></SpotlightCard>
              ))}
            </AnimatedContent>
            <AnimatedContent className="cta2" {...rise} distance={24}>
              <a className="btn" href="#form">Đăng ký tư vấn</a>
              <small>Chưa cần thanh toán · Zalo liên hệ trong 24h</small>
            </AnimatedContent>
          </div>
        </section>

        <section className="sec" id="nam-2027">
          <div className="w">
            <AnimatedContent {...rise}><h2 className="h2">Năm 2027, chạy quảng cáo Facebook chỉ cần nhắn 1 câu</h2></AnimatedContent>
            <AnimatedContent distance={60} duration={1} scale={0.97} threshold={0.08}><LadiDemoPlayer /></AnimatedContent>
            <AnimatedContent className="cta2" {...rise} distance={24}>
              <a className="btn" href="#form">Đăng ký tư vấn</a>
              <small>Chưa cần thanh toán · Zalo liên hệ trong 24h</small>
            </AnimatedContent>
          </div>
        </section>

        <section className="sec" id="chi-phi">
          <div className="w">
            <AnimatedContent {...rise}><h2 className="h2">So sánh: phòng marketing và AI</h2></AnimatedContent>
            <AnimatedContent className="tk" {...rise} distance={44} threshold={0.08}>
              <table>
                <thead><tr><th>Việc cần làm</th><th>Phòng marketing</th><th>Phòng marketing AI</th></tr></thead>
                <tbody>
                  {comparison.map(([task, m1, human, m2, ai], i) => (
                    <tr key={task} className={i === comparison.length - 1 ? "tot" : undefined}>
                      <td>{task}</td>
                      <td><span className={`mk ${m1}`}>{MARKS[m1]}</span><small>{human}</small></td>
                      <td><span className={`mk ${m2}`}>{MARKS[m2]}</span>{ai}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AnimatedContent>
            <p className="note">Chi phí tham khảo thị trường, chưa gồm tiền quảng cáo.</p>
          </div>
        </section>

        <section className="sec" id="ads-mcp">
          <div className="w">
            <AnimatedContent trigger="scroll" stagger={0.1} {...rise}>
              <p className="ey">CHO NGƯỜI ĐANG CHẠY QUẢNG CÁO</p>
              <h2 className="h2">Ads MCP là gì</h2>
              <p className="sub">Cổng để AI làm việc thẳng trong tài khoản quảng cáo của bạn.</p>
            </AnimatedContent>

            <AnimatedContent className="ab" stagger={0.15} distance={44} duration={0.8} threshold={0.1}>
              <div className="abc">
                <span className="tg">KHÔNG CÓ MCP</span>
                <div className="mini"><i>Bạn</i><span className="ln f" /><i>AI</i><span className="ln x" /><i className="off">Tài khoản<br />quảng cáo</i></div>
                <p>AI chỉ tư vấn. Bạn phải chép số dán vào, rồi tự vào bấm.</p>
              </div>
              <div className="abc yes">
                <span className="tg">CÓ ADS MCP</span>
                <div className="mini"><i>Bạn</i><span className="ln f" /><i>AI</i><span className="ln f" /><i className="hl">Ads MCP</i><span className="ln f" /><i>Tài khoản<br />quảng cáo</i></div>
                <p>AI tự đọc số thật và tự làm. Bạn chỉ duyệt.</p>
              </div>
            </AnimatedContent>
            <AnimatedContent className="def" {...rise} distance={24}><b>MCP</b> là chuẩn kết nối mở (Anthropic, 2024), OpenAI, Google đều dùng: <span className="k">cổng USB-C của AI</span>. Ads MCP cắm cổng đó vào tài khoản quảng cáo.</AnimatedContent>

            <AnimatedContent distance={50} duration={0.9} threshold={0.08}><LadiMcpFlow /></AnimatedContent>

            <div className="sf">
              <AnimatedContent {...rise} distance={24}><p className="fh">AI làm được việc, nhưng không tự tiêu tiền</p></AnimatedContent>
              <AnimatedContent className="sfg" stagger={0.09} distance={36} duration={0.7} threshold={0.1}>
                {safety.map((s) => <SpotlightCard key={s.text} {...cardGlow}><Icon name={s.icon} />{s.text}</SpotlightCard>)}
              </AnimatedContent>
            </div>
            <AnimatedContent {...rise} distance={20}><p className="more">Phòng marketing Ads AI của Nextgency chạy trên chính Ads MCP này. Team bạn muốn tự dùng: <a href={`${ADS_MCP.keyUrl}?utm_source=auto-ads-ai&utm_content=section-ads-mcp`}>Xem Ads MCP →</a></p></AnimatedContent>
          </div>
        </section>

        <section className="sec" id="form">
          <div className="w">
            <AnimatedContent {...rise}><h2 className="h2">Đăng ký tư vấn</h2></AnimatedContent>
            <AnimatedContent distance={50} duration={0.9} threshold={0.08}><div style={{ marginTop: 32 }}><RegistrationCard /></div></AnimatedContent>
          </div>
        </section>

        <section className="sec" id="hoi-dap">
          <div className="w">
            <AnimatedContent {...rise}><h2 className="h2">Hỏi đáp</h2></AnimatedContent>
            <AnimatedContent className="faq" stagger={0.06} distance={28} duration={0.6} threshold={0.08}>
              {faqs.map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </AnimatedContent>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/8 bg-[#040c0b] py-12 text-[#96b8b1]">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-sm">
              <a href="#top" aria-label="Nextgency"><Image src="/brand/logo-light.png" alt="Nextgency" width={640} height={105} className="h-7 w-auto" /></a>
              <p className="mt-4 text-sm leading-relaxed">Chạy quảng cáo Facebook bằng AI.</p>
            </div>
            <div className="grid gap-2 text-sm">
              <p className="font-semibold text-white">Liên hệ</p>
              {SITE.contact.zalo && <p>Zalo: {SITE.contact.zalo}</p>}
              <p>Hotline tư vấn: <a href={telHref(ADS_MCP.hotline)} className="font-semibold text-white hover:text-[#2ee6c9]">{ADS_MCP.hotline}</a></p>
              {SITE.contact.email && <p>Email: {SITE.contact.email}</p>}
              <a href={SITE.url} className="hover:text-[#2ee6c9]">{SITE.url.replace(/^https?:\/\//, "")}</a>
            </div>
          </div>
          <nav aria-label="Chính sách" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-sm">
            {POLICIES.map((p) => <a key={p.href} href={p.href} className="hover:text-[#2ee6c9]">{p.label}</a>)}
          </nav>
          <div className="mt-6 text-xs leading-relaxed text-[#6e918a]">
            <p>© 2026 Nextgency. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
