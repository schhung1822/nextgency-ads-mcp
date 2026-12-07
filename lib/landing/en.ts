import { LEGAL, SITE, formatVnd } from "@/lib/site";
import type { ChatScenario, GuideTab, Locale } from "./types";
import type { LandingDict } from "./vi";

const price = formatVnd(SITE.price, "en");
const ORDER_VALID_DAYS = LEGAL.orderValidDays;
// Bản tiếng Anh của LEGAL.workHours — sửa cả hai nếu đổi giờ làm việc.
const WORK_HOURS = "9am–6pm Vietnam time (GMT+7), Monday to Friday";

/** English landing page content (served at "/en"). Must mirror the structure of ./vi.ts. */
export const en: LandingDict = {
  locale: "en" as Locale,
  meta: {
    title: `${SITE.productName}: an AI ads team for business owners and media buyers | Nextgency`,
    description: `Ask AI in plain English which videos bring customers, where your ad budget is being wasted and what competitors are running. Ads MCP Simple connects AI to your Facebook, TikTok and Google ads, with setup support from Nextgency. One-time price ${price}.`,
    ogLocale: "en_US",
  },
  price,

  nav: {
    label: "Main navigation",
    home: "Nextgency — back to top",
    buy: "Buy now",
    menu: "Menu",
    openMenu: "Open menu",
    switchTo: { label: "VI", aria: "Xem bản tiếng Việt (Vietnamese)" },
    items: [
      { href: "#hieu-qua", label: "Results" },
      { href: "#doi-ai", label: "AI ads team" },
      { href: "#mcp-la-gi", label: "What is MCP" },
      { href: "#cach-dung", label: "How to use" },
      { href: "#tinh-nang", label: "Features" },
      { href: "#mua", label: "Pricing" },
      { href: "#faq", label: "FAQ" },
    ],
  },

  hero: {
    badge: "MCP is no longer just for tech people",
    title: "In 2027, every business",
    titleAccent: "owner needs to know MCP.",
    lead: "**MCP turns AI into an ads team** for you. Ask in plain language: AI reads your numbers, spots wasted money and acts once you approve.",
    sub: `**${SITE.productName}**: the ready-made kit, with setup support from Nextgency.`,
    buy: "Buy now",
    ctaLearn: "Understand MCP in 30 seconds",
    trust: ["QR payment, confirmed automatically", "Setup support from Nextgency", "Pay once · free updates"],
    chat: {
      team: "AI ads team",
      status: "Online · Facebook, TikTok, Google",
      badge: "Demo",
      greeting: "Hi! What would you like me to look at today?",
      placeholder: "Message your ads team…",
      unit: "customers",
      top: "No. 1",
      stop: "Pause it",
      yes: "Approve",
      later: "Later",
      note: "Simulation with illustrative numbers. Every ad change waits for your approval.",
      asksLabel: "What owners often ask — tap to watch",
      srSummary:
        "Example conversation: you ask “Which video brought in the most customers this week?”, “Is any of this week's ad money being wasted?” or “What are nearby competitors advertising, and what do customers complain about?”; the AI team reads your ad data and market data, then answers in plain language with suggested actions.",
      scenarios: [
        {
          chip: "Which video brings customers?",
          question: "Which video brought in the most customers this week?",
          tools: [
            ["Facebook Ads", "Reading stats for 12 videos"],
            ["TikTok Ads", "Reading this week's videos"],
          ],
          intro: "The video where you present the product yourself performs best:",
          body: {
            kind: "rank",
            rows: [
              { label: "Owner explains", value: 42, tag: "top" },
              { label: "Korea vlog", value: 27 },
              { label: "Spa tour", value: 3, tag: "stop" },
            ],
            hint: "Tip: film vertically, under 20 seconds, owner on camera — make more like video No. 1.",
          },
        },
        {
          chip: "Is money being wasted?",
          question: "Is any of this week's ad money being wasted?",
          tools: [
            ["Facebook Ads", "Adding up spend on 2 accounts"],
            ["Google Ads", "Adding up spend on 1 account"],
          ],
          intro: "This week you spent 4.8M₫:",
          body: {
            kind: "split",
            good: { label: "brought customers", value: "3.9M₫", pct: 81 },
            bad: { label: "no customers yet", value: "0.9M₫" },
            note: "About 25,000₫ per customer",
            ask: "Pause the 2 ads that brought no customers?",
            done: "Paused 2 ads. I'll send you the results on Telegram tomorrow morning.",
          },
        },
        {
          chip: "What are competitors doing?",
          question: "What are nearby competitors advertising, and what do customers complain about?",
          tools: [
            ["Facebook Ads Library", "Competitor ads"],
            ["Google Maps", "Customer reviews"],
          ],
          intro: "Here's a quick summary:",
          body: {
            kind: "bullets",
            items: [
              "Competitors are pushing “buy 1 get 1” deals and free delivery.",
              "Common complaints: slow delivery, staff reply late.",
              "Tip: say “we reply within 5 minutes” right in your ad.",
            ],
          },
        },
      ] as ChatScenario[],
    },
  },

  stats: {
    label: "Key numbers",
    items: [
      { to: 4, suffix: "", text: "", title: "Ad platforms", sub: "Facebook, TikTok, Google, OpenAI" },
      { to: 5, suffix: "+", text: "", title: "AI apps supported", sub: "Claude, ChatGPT, Gemini…" },
      { to: 1, suffix: "", text: "", title: "Place to see it all", sub: "Every account's numbers in one spot" },
      { to: 0, suffix: "", text: "Yours", title: "Private data", sub: "Lives on a server you own" },
    ],
    marqueeLabel: "Supported platforms and data sources",
    marquee: ["Facebook Ads", "TikTok Ads", "Google Ads", "OpenAI Ads", "Telegram", "Claude", "ChatGPT", "Gemini", "Shopee", "TikTok Shop", "Lazada", "Facebook Ads Library", "Google Maps", "YouTube"],
  },

  compare: {
    eyebrow: "Results",
    title: "How does selling change",
    accent: "with Ads MCP?",
    lead: "Tap to compare. The same ad budget, but with an AI team watching it every day.",
    group: "Before and after comparison",
    before: "Before MCP",
    after: "With MCP",
    customersLabel: "Customer messages per week",
    customers: { before: "18 customers", after: "31 customers" },
    moneyLabel: "Where the ad money goes",
    good: "Brings customers",
    waste: "Wasted",
    hoursLabel: "Time the owner spends on ads each week",
    hours: { before: "About 5 hours", after: "15 minutes" },
    changes: [
      { title: "Knowing where money goes", before: "You find out at month end — if the numbers are right", after: "A report on your phone every morning" },
      { title: "Ads losing money", before: "Spotted after a week of spending", after: "Spotted the same day, paused with one message" },
      { title: "What video to make", before: "Filming on gut feeling", after: "You know which formats bring customers" },
      { title: "What competitors do", before: "Hours of scrolling Facebook", after: "AI sums it up for you in minutes" },
      { title: "Whoever runs your ads", before: "You can only trust their reports", after: "You see real numbers and ask informed questions" },
      { title: "Facebook, TikTok, Google", before: "One app each, opened one by one", after: "Ask in one place, read every platform" },
    ],
    note: "Illustrative numbers. Real results depend on your product, content and spend.",
  },

  team: {
    eyebrow: "What the AI team does for you",
    title: "With MCP, you get an ads team",
    accent: "that works for you",
    lead: "You ask and decide. The AI team does the rest.",
    you: "You",
    youSub: "Spa, restaurant or shop owner",
    ask: "You ask and assign",
    report: "Reports and advice back",
    center: "Your AI ads team",
    spokes: [
      { title: "Run ads", desc: "Create, start and pause with your approval", tags: ["Facebook", "TikTok", "Google"] },
      { title: "Guard the budget", desc: "Cost per customer and where money leaks", tags: [] },
      { title: "Read comments", desc: "What customers ask about or complain about", tags: ["Fanpage"] },
      { title: "Video feedback", desc: "Which videos bring customers, vertical or landscape", tags: ["Reels", "Posts"] },
      { title: "Watch competitors", desc: "What they advertise and at what price", tags: ["Shopee", "TikTok Shop", "Google Maps"] },
      { title: "Morning report", desc: "Sent to your phone on the schedule you set", tags: ["Telegram"] },
    ],
  },

  weekly: {
    eyebrow: "Every week",
    title: "Every week,",
    accent: "this is what you see",
    lead: "Just customers, money and videos. No jargon.",
    formats: {
      title: "Which Facebook formats and filming styles bring customers",
      sub: "Customer messages in the last 7 days",
      reels: { n: "42 customers", badge: "Best performer", label: "Vertical Reels, owner on camera" },
      carousel: { n: "13 customers", badge: "Keep", label: "Photo carousel, one idea per photo" },
      single: { n: "6 customers", badge: "Pause it", label: "Single-image post" },
      suggestLabel: "The AI team suggests for your next shoot:",
      suggestions: ["Film vertically on a phone", "A real person on camera", "Under 20 seconds", "Show the result in the first 3 seconds"],
    },
    videos: {
      title: "Which videos bring customers",
      unit: "customers",
      items: [
        { n: 42, name: "Owner explains" },
        { n: 27, name: "Korea vlog" },
        { n: 15, name: "Partnership" },
        { n: 3, name: "Spa tour" },
      ],
      top: "Best performer",
      stop: "Pause it",
      note: "Customer messages from each video.",
    },
    money: {
      title: "Where the ad money goes",
      spentLabel: "Spent this week",
      spent: "4.8M₫",
      good: "3.9M₫",
      waste: "0.9M₫",
      goodLegend: "brought 156 customers",
      wasteLegend: "no customers yet",
      tip: "Tip: pause the 2 ads with no customers.",
    },
    report: {
      title: "A report on your phone every morning",
      sub: "Via Telegram, a one-minute read.",
      header: "AI ads team · 7:30",
      messages: [
        { text: "Yesterday: **18 customer** messages", hint: false },
        { text: "“Owner explains” is still No. 1", hint: false },
        { text: "**Today's tip:** film one more before–after video", hint: true },
      ],
      footnote: "Sent on demand or on your schedule.",
    },
    note: "Images and numbers are illustrative.",
  },

  personas: {
    eyebrow: "Who it's for",
    title: "However you",
    accent: "run your ads today",
    items: [
      { title: "You run them yourself", body: "See which posts bring customers and which to pause." },
      { title: "Your staff runs them", body: "Check the numbers yourself, see who changed what." },
      { title: "You hire an agency", body: "Real numbers to check what the agency delivers." },
    ],
  },

  mcp: {
    eyebrow: "Understand it in 30 seconds",
    title: "What is MCP?",
    accent: "Understand it in 30 seconds.",
    lead: "Regular AI only knows what you paste into the chat. **With MCP, AI reads and acts itself** on exactly the accounts you approve.",
    aiLabel: "The AI you already use",
    ais: ["Claude", "ChatGPT", "Gemini", "Claude Code", "Gemini CLI"],
    link: "One MCP link",
    linkSub: "Runs on your VPS · encrypted · per-user permissions",
    groups: [
      { label: "Advertising", items: ["Meta Ads", "TikTok Ads", "Google Ads", "OpenAI Ads"] },
      { label: "Market data via Apify", items: ["Shopee", "TikTok Shop", "Lazada", "FB Ads Library", "Google Maps", "YouTube"] },
      { label: "Alerts", items: ["Telegram"] },
    ],
    cmpHead: ["Regular AI", "AI with Ads MCP"],
    rows: [
      { label: "Reports", plain: "Export Excel, paste into chat", mcp: "AI pulls the latest numbers" },
      { label: "Many accounts", plain: "Open tab after tab, add by hand", mcp: "One question reads them all" },
      { label: "Competitors", plain: "Scroll posts and reviews yourself", mcp: "AI scans and summarizes" },
      { label: "Start, pause, adjust", plain: "Click through Ads Manager", mcp: "AI does it, you confirm" },
    ],
  },

  usage: {
    eyebrow: "How to use",
    title: "How do you use it?",
    accent: "Ask like you'd ask a colleague.",
    lead: "No code, no commands to remember.",
    // tags: labels shown inside each card's illustration (see UseCaseScene in visuals.tsx)
    items: [
      { who: "Spa owner", q: "Which post brings the most customers? Which should I pause?", a: "AI ranks your posts and flags the one burning money.", tags: ["Post 1", "Post 2", "Post 3", "Pause"] },
      { who: "Restaurant owner", q: "What are hotpot places nearby advertising, and what do customers hate?", a: "AI scans competitors and groups the complaints.", tags: ["Buy 1 get 1", "Free delivery", "Slow delivery", "Late replies"] },
      { who: "Online shop", q: "What do 1-star reviews of polo shirts on Shopee say?", a: "AI reads hundreds of reviews and groups customer pain points.", tags: ["Shrinks", "Fades", "Wrong size"] },
      { who: "Agency, marketing team", q: "Which client's CPM jumped this week?", a: "AI checks every account at once.", tags: ["CPM +38%", "Account B"] },
    ],
  },

  paths: {
    eyebrow: "Two ways to start",
    title: "Do it yourself,",
    accent: "or let Nextgency do it with you.",
    lead: "Pick the way that suits you.",
    mcp: {
      name: "Ads MCP",
      tag: "You ask, you decide",
      body: "Connects AI to your ad accounts, installed on your own VPS.",
      priceSuffix: "one-time",
      cta: "Buy Ads MCP",
    },
    ai: {
      name: "Ads AI",
      tag: "Run for you by Nextgency",
      body: "Nextgency runs your ads, makes creatives, writes content, reports weekly.",
      priceSuffix: "/ month",
      priceOnRequest: "Custom quote",
      ctaZalo: "Chat on Zalo",
      ctaFanpage: "Message us",
    },
  },

  features: {
    eyebrow: "Features",
    title: "What's inside",
    accent: "Ads MCP Simple",
    lead: "AI only works within the limits you set.",
    items: [
      { title: "One link for every platform", body: "Meta, TikTok, Google, OpenAI Ads, Apify." },
      { title: "Delegate without sharing tokens", body: "Permissions, 2-step login, a log of every command." },
      { title: "Guardrails for your budget", body: "2-step confirmation, budget and bid caps (advanced mode)." },
      { title: "Market research via Apify", body: "Prices, reviews and rivals on Shopee, TikTok Shop, Lazada." },
      { title: "Alerts on Telegram", body: "Updates when ads change, reports on your schedule." },
      { title: "Self-hosted, self-secured", body: "Data stays on your VPS, backed up daily." },
    ],
    worksWith: "Works with **Claude, ChatGPT, Claude Code, Gemini CLI, Gemini Enterprise** · Personal Gemini web is not supported in the current guide",
  },

  skill: {
    eyebrow: "Only with Ads MCP Simple",
    title: "A Meta Ads analysis skill",
    accent: "built for Vietnam",
    body: "Built by noti.vn for accounts that close sales by inbox, Zalo and phone. Works with MCP data or Excel and CSV files.",
    cardTitle: "What the skill does",
    cardSub: "Diagnose first, then recommend",
    steps: [
      "Check the data can be trusted",
      "Find the root cause",
      "Work out marginal cost, avoid misreads",
      "Suggest scale, pause or test",
    ],
  },

  setup: {
    eyebrow: "Setup & support",
    title: "Set up in one session,",
    accent: "with Nextgency alongside",
    lead: `Quick-install script and video guide. Support during working hours: ${WORK_HOURS}.`,
    steps: [
      { title: "Prepare", body: "VPS, domain, GitHub account." },
      { title: "Run the script", body: "Paste the command from the video." },
      { title: "Connect", body: "Ads, AI, Telegram." },
      { title: "Start asking", body: "Nextgency shows you how to delegate." },
    ],
    support: {
      badge: "Nextgency package",
      title: "Not technical? Nextgency sets it up with you",
      items: [
        "Install on your VPS, set up the domain",
        "Connect Facebook, TikTok, Google, OpenAI Ads",
        "Connect Claude / ChatGPT / Gemini, Telegram",
        "Show you how to ask and delegate",
      ],
    },
  },

  fit: {
    eyebrow: "Who it's for",
    title: "A good fit if…",
    yes: [
      "You run ads across several accounts and platforms",
      "You close sales via inbox, Zalo or phone and want AI to read results correctly",
      "Your 2–20 person marketing team needs roles, budget caps and an audit log",
      "You research products, competitors and prices before creating content",
    ],
    noTitle: "Not a fit yet if",
    no: [
      "You want AI to run on a schedule without any configuration",
      "You need to publish or edit Page posts (Page access is read-only)",
      "You don't want to read any documentation — then look at the Ads AI plan",
    ],
    limitsTitle: "Scope and limitations to know before buying",
    limits: [
      "Scheduled runs are performed by your AI app or automation tool; you need to configure the schedule, permissions and task content yourself.",
      "TikTok GMV Max: view and analysis supported; read-only by default. Changes require a separate admin permission and always use two-step confirmation. New or duplicated GMV Max campaigns start running immediately rather than paused.",
      "For ad types that support regular creation, new items are created paused. What you can view, edit, create and duplicate depends on the platform; for example, Google Ads Video campaigns are view-only via the API under current documentation.",
      "No publishing or editing of Page posts through the Meta connection, and no ad billing management.",
      "Apify can't collect data behind a login such as private groups, private accounts or messages. Market data comes from third parties and should be checked before you act on it. Apify usage is billed separately on your Apify account.",
      "Personal Gemini web is not supported in the current guide.",
    ],
  },

  pricing: {
    eyebrow: "Get started",
    title: "All-in-one plan",
    accent: "with setup support",
    lead: "Pay once. No monthly fee. Free updates.",
    label: "All-in-one",
    included: "Setup support included",
    buy: "Buy now",
    secure: "QR payment · confirmed automatically",
    includes: [
      "Private GitHub repo: installer and guides",
      "Installation video walkthrough",
      "Meta Ads analysis skill for Vietnam",
      "Automatic backups and rollback",
      "Nextgency helps with setup and connections",
    ],
    notes: [
      `**Important.** Payment is a bank transfer via VietQR from a Vietnamese bank app — paying from abroad? [Message Nextgency](${SITE.contact.fanpage}) first. You provide your own VPS, domain, AI and Apify accounts, billed separately. Please read “Scope and limitations” to check the product fits your needs.`,
      "**About GitHub projects.** GitHub projects are non-refundable once you have repo access, because you can view and download the source code. A GitHub account is optional when ordering. See the [payment & refund policy](/policies/chinh-sach-thanh-toan) and [terms of use](/terms) (in Vietnamese).",
    ],
  },

  faq: {
    eyebrow: "FAQ",
    title: "Frequently asked questions",
    items: [
      { q: "I'm not technical. Can I still use it?", a: "Day to day, you just type questions into Claude, ChatGPT or Gemini. Installation needs a VPS and a few technical steps — Nextgency does those with you. If you'd rather hand off ad management entirely, choose the Ads AI plan." },
      { q: "Will the AI spend my ad money on its own?", a: "In Advanced custom mode you set two-step confirmation, budget caps, bid caps and action limits. Every command the AI runs is logged. Basic mode doesn't apply these caps; you can also tell the AI to analyze only and change nothing." },
      { q: "What is Apify for? Can I use it on its own?", a: "Apify lets the AI pull product, price, review and competitor-ad data from Shopee, TikTok Shop, Lazada, the Facebook Ads Library, Google Maps and YouTube. Since version 1.1.1 you can create an Apify-only MCP. Runs are billed on your own Apify account; some sources such as Shopee may return incomplete data." },
      { q: "Which platforms are supported?", a: "Ads: Meta, TikTok, Google, OpenAI Ads. AI: Claude, ChatGPT, Gemini (CLI, Enterprise), Claude Code. Alerts: Telegram. Personal Gemini web is not supported in the current guide." },
      { q: "What do I need to prepare?", a: "To buy, you only need your name, phone/Zalo number and email. To run it, you need an Ubuntu 24.04 or Debian 12 VPS, a subdomain, an AI app account, a GitHub account (Nextgency can help you create one) and an Apify account if you want market research. These costs are separate." },
      { q: "How does payment work, and how fast is activation?", a: `Click Buy now, fill in your details (GitHub username optional), scan the QR code with a Vietnamese bank app and keep the transfer note unchanged. The system confirms automatically; if you entered a GitHub username, the repo invite is sent right away, then Nextgency contacts you on Zalo to schedule setup. Order codes are valid for ${ORDER_VALID_DAYS} days.` },
      { q: "Can I get a refund?", a: "No. Once you are added to the repo, you can view and download the source code. Details are in the [payment & refund policy](/policies/chinh-sach-thanh-toan) (in Vietnamese)." },
    ],
  },

  guide: {
    eyebrow: "Guide",
    title: "Ordering and preparing",
    accent: "before setup",
    lead: "Have these ready and your setup session will be quick and smooth. You can buy and prepare in parallel.",
    affiliateBadge: "Referral link",
    newTab: "(opens in a new tab)",
    affiliateNote: "Links labelled “Referral link” are affiliate links: Nextgency may earn a commission if you sign up through them. Any provider that meets the technical requirements works.",
    tabs: [
      {
        id: "order",
        label: "How to order",
        blocks: [
          {
            type: "steps",
            items: [
              "Click **Buy now** and enter your name, phone/Zalo number and email. The **GitHub account** field is **optional**: if you have one, enter your username (not your email) to get a repo invite right away; if not, leave it blank and Nextgency will help.",
              "Tick the box confirming you've read the terms of use and the payment & refund policy, then click **Continue to payment**.",
              "Scan the QR code with your Vietnamese bank app. The amount and transfer note (your order code) are pre-filled — **don't edit the note**.",
              "The system confirms automatically once the money arrives and shows **Payment successful**. Keep your order code.",
              `A Nextgency team member will contact you on Zalo (the number you registered) during working hours (${WORK_HOURS}). If you entered a GitHub username, the repo invite is sent automatically — accept it from the GitHub email or notification. Need more help? Message the [Nextgency fanpage](${SITE.contact.fanpage}).`,
            ],
          },
          { type: "tip", text: `Closed the payment window by accident? Click **Buy now** again to reopen your pending QR code (in the same browser session). Order codes stay valid for ${ORDER_VALID_DAYS} days. Paid too little, too much or with the wrong note? See the [payment policy](/policies/chinh-sach-thanh-toan) (in Vietnamese).` },
        ],
      },
      {
        id: "github",
        label: "GitHub",
        blocks: [
          { type: "tip", text: "You **don't need** a GitHub account to order. If you don't have one, a Nextgency team member will help you create it when they contact you on Zalo." },
          {
            type: "steps",
            items: [
              "Create a GitHub account (free) and verify your email.",
              "We recommend **a separate account just for the server** (for example `company-ads-server`). A classic token needs the `repo` scope — it can read and write every repo of that account, so don't use an account that holds important projects.",
              "Give this account's username when you order (or tell our team when they contact you), then accept the repo invite when it arrives.",
              "Create one token (Tokens classic): tick `repo` and `read:packages`, choose a 1-year expiry, click Generate and **copy it immediately** (GitHub shows it only once).",
            ],
          },
          { type: "tip", tone: "warn", text: "Keep the token in a password manager. Never send it to anyone, even when asking for support, and never paste it into chat or email." },
          { type: "links", groups: [{ title: "Useful links", list: "github" }] },
        ],
      },
      {
        id: "vps",
        label: "VPS",
        blocks: [
          {
            type: "checks",
            items: [
              "Operating system: **Ubuntu 24.04** (recommended) or Debian 12.",
              "Minimum **1 vCPU, 2 GB RAM, 20 GB disk**. Pick a region close to your users for faster access.",
              "Your provider will send you the VPS **IP address, username and password** (or SSH key).",
              "A Windows 10/11 or macOS computer to connect with `ssh root@VPS_IP` (PowerShell / Terminal).",
              "If you point your domain straight to the IP, open ports 80 and 443; with Cloudflare Tunnel no ports need to be opened.",
            ],
          },
          { type: "tip", text: "Never send your root password to anyone over chat. For remote support, follow the “Remote support and access safety” section of the [support policy](/policies/chinh-sach-ho-tro) (in Vietnamese)." },
          { type: "links", groups: [{ title: "International VPS", list: "vpsIntl" }, { title: "Vietnam-based VPS", list: "vpsVn" }] },
        ],
      },
      {
        id: "domain",
        label: "Domain",
        blocks: [
          {
            type: "checks",
            items: [
              "You need **1 domain** (for example `company.com`). The software runs on a subdomain such as `mcp.company.com`.",
              "Start the subdomain with `mcp.`; avoid starting it with `ads.` because some ad blockers and antivirus tools may block the dashboard.",
              "Option 1: create an **A** record pointing the subdomain to your VPS IP (on Cloudflare, keep the cloud **grey — DNS only**).",
              "Option 2: use **Cloudflare Tunnel** — the domain must be managed on Cloudflare, and no ports need to be opened on the VPS.",
            ],
          },
          { type: "links", groups: [{ title: "Domain registrars", list: "domain" }] },
        ],
      },
      {
        id: "ai",
        label: "AI & tools",
        blocks: [
          {
            type: "checks",
            items: [
              "Pick at least **1 AI app**: Claude, ChatGPT or Gemini (Gemini CLI/Enterprise; personal Gemini web isn't supported). Check that your plan allows custom MCP connectors.",
              "Have suitable admin/analyst access on the **ad accounts** you want to connect (Meta, TikTok, Google, OpenAI Ads).",
              "**Optional:** an Apify account for market research (billed separately by Apify) and a Telegram bot for alerts.",
            ],
          },
          { type: "links", groups: [{ title: "AI apps", list: "ai" }, { title: "Extra tools", list: "tools" }] },
        ],
      },
    ] as GuideTab[],
  },

  final: {
    title: "Your competitors will ask AI",
    accent: "before they spend on ads. Will you?",
    sub: `One payment of ${price} — with Nextgency helping you set up.`,
    buy: "Buy now",
    zalo: "Ask on Zalo",
    fanpage: "Message our fanpage",
  },

  footer: {
    tagline: "Nextgency — digital marketing, AI and automation solutions for businesses.",
    contact: "Contact",
    hotline: "Hotline",
    policiesLabel: "Policies",
    policies: [
      { href: "/terms", label: "Terms of use" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/policies/chinh-sach-thanh-toan", label: "Payment & refund policy" },
      { href: "/policies/chinh-sach-ho-tro", label: "Support policy" },
    ],
    policiesNote: "Policy pages are in Vietnamese.",
    copyright: "© 2026 Nextgency. Ads MCP Simple is software developed by Noti (noti.vn).",
    trademark: "Meta, TikTok, Google, OpenAI, Claude, ChatGPT, Gemini, Apify and Telegram are trademarks of their respective owners; this is not an official site of any of them.",
  },
};
