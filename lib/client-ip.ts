import "server-only";
import { isIP } from "node:net";

/**
 * Tìm IP thật của khách.
 *
 * Trước đây chỉ đọc header `x-forwarded-for`. Khi web chạy sau một reverse proxy KHÔNG chuyển tiếp header đó,
 * Next.js tự điền nó bằng địa chỉ của kết nối TCP — tức địa chỉ của chính proxy (`::ffff:127.0.0.1`) —
 * nên mọi khách đều ra cùng một IP nội bộ.
 *
 * Cách mới, theo thứ tự:
 *  1. Các header mà proxy/CDN hay dùng, chỉ nhận địa chỉ CÔNG KHAI (bỏ loopback và dải mạng nội bộ).
 *  2. Không có thì dùng IP do trình duyệt của khách tự tra (lib/analytics-client.ts → lookupBrowserIp).
 *     Giá trị này do client gửi lên nên có thể bị giả: chỉ dùng để đo lường, đừng dùng cho việc cần tin cậy.
 */

export type ClientIp = {
  ip?: string;
  /** header = máy chủ đọc được từ proxy/CDN; browser = trình duyệt của khách tự tra rồi gửi kèm form. */
  source?: "header" | "browser";
};

// Mỗi header này chứa một IP (hoặc một danh sách cách nhau bằng dấu phẩy).
const IP_HEADERS = ["x-forwarded-for", "x-real-ip", "cf-connecting-ip", "true-client-ip", "x-vercel-forwarded-for", "x-client-ip"];

/** Chuẩn hoá về dạng IP trần: bỏ cổng, ngoặc vuông, zone, và tiền tố IPv4-trong-IPv6 (`::ffff:1.2.3.4` → `1.2.3.4`). */
export function normalizeIp(raw: string): string | undefined {
  let v = raw.trim().replace(/^"|"$/g, "").toLowerCase();
  if (!v || v.length > 64) return undefined;
  const bracketed = v.match(/^\[([^\]]+)\](?::\d+)?$/); // [IPv6]:cổng
  if (bracketed) v = bracketed[1];
  else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(v)) v = v.slice(0, v.lastIndexOf(":")); // IPv4:cổng
  const zone = v.indexOf("%"); // fe80::1%eth0
  if (zone !== -1) v = v.slice(0, zone);
  if (v.startsWith("::ffff:") && isIP(v.slice(7)) === 4) v = v.slice(7);
  return isIP(v) ? v : undefined;
}

/** Địa chỉ Internet thật (không phải loopback, mạng nội bộ, link-local, CGNAT, multicast). Nhận IP đã chuẩn hoá. */
export function isPublicIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT của nhà mạng
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    return true;
  }
  if (isIP(ip) === 6) {
    // Địa chỉ IPv6 dùng trên Internet đều nằm trong 2000::/3; còn lại là loopback, nội bộ, link-local, multicast.
    const head = parseInt(ip.split(":")[0] || "0", 16);
    return (head & 0xe000) === 0x2000;
  }
  return false;
}

function toPublicIp(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const ip = normalizeIp(raw);
  return ip && isPublicIp(ip) ? ip : undefined;
}

/**
 * @param headers  header của request tới máy chủ
 * @param reported IP do trình duyệt tự tra và gửi kèm (không tin tuyệt đối) — chỉ dùng khi header không cho ra IP công khai
 */
export function resolveClientIp(headers: Headers, reported?: unknown): ClientIp {
  const candidates: string[] = [];
  for (const name of IP_HEADERS) {
    const value = headers.get(name);
    if (value) candidates.push(...value.split(","));
  }
  // Header chuẩn RFC 7239: Forwarded: for=1.2.3.4;proto=https, for="[2001:db8::1]:4711"
  for (const m of (headers.get("forwarded") ?? "").matchAll(/for=("?)(\[[^\]]+\](?::\d+)?|[^;,"\s]+)\1/gi)) {
    candidates.push(m[2]);
  }
  for (const candidate of candidates) {
    const ip = toPublicIp(candidate);
    if (ip) return { ip, source: "header" };
  }
  const fromBrowser = toPublicIp(reported);
  return fromBrowser ? { ip: fromBrowser, source: "browser" } : {};
}
