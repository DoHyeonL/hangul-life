import type { Metadata, Viewport } from "next";
import { Jua, Noto_Sans_KR } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SoundFab } from "@/components/ui";

const jua = Jua({ weight: "400", subsets: ["latin"], variable: "--font-jua-face", display: "swap" });
const noto = Noto_Sans_KR({ subsets: ["latin"], variable: "--font-noto", display: "swap" });

export const metadata: Metadata = {
  title: "모우한 - 모두의 한글! 우리의 한글!",
  description: "이주민 가족을 위한 생활 낱말 한글 쓰기 연습",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffbeb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${noto.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <SoundFab />
      </body>
    </html>
  );
}
