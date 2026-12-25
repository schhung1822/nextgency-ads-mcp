import type { Metadata } from "next";
import { ConsentBar } from "@/components/global/consent-bar";
import { LandingPage } from "@/components/landing/landing-page";
import { getLanding } from "@/lib/landing";
import { SHARE_IMAGE } from "@/lib/site";

const { title, description, ogLocale } = getLanding("en").meta;

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/en",
    languages: { vi: "/", en: "/en", "x-default": "/" },
  },
  openGraph: { title, description, type: "website", locale: ogLocale, alternateLocale: ["vi_VN"], siteName: "Nextgency", url: "/en", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title, description },
};

export default function EnglishHome() {
  return (
    <>
      <LandingPage locale="en" />
      <ConsentBar />
    </>
  );
}
