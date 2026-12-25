import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { AnalyticsNoscript, AnalyticsScripts } from "@/components/analytics/analytics";
import { Toaster } from "@/components/ui/sonner";
import { getLanding } from "@/lib/landing";
import { SHARE_IMAGE, SITE } from "@/lib/site";
import "./globals.css";

// Một font duy nhất cho cả web. Chỉ nạp 4 độ đậm như file thiết kế: chữ thường (400) hiện bằng 500, 600 hiện bằng 700.
const archivo = Archivo({
  variable: "--font-archivo",
  weight: ["500", "700", "800", "900"],
  subsets: ["latin", "latin-ext", "vietnamese"],
  display: "swap",
});

// Mặc định là nội dung tiếng Việt; trang /en tự ghi đè title, description, openGraph.
const { title, description, ogLocale } = getLanding("vi").meta;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title,
  description,
  openGraph: { title, description, type: "website", locale: ogLocale, alternateLocale: ["en_US"], siteName: "Nextgency", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: "#060614",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={archivo.variable}>
      <body className="min-h-dvh">
        <AnalyticsNoscript />
        {children}
        <Toaster position="top-center" />
        <AnalyticsScripts />
      </body>
    </html>
  );
}
