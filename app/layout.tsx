import type { Metadata } from "next";
import "./globals.css";
import "./repair.css";
import "./desktop.css";
import "./lesson.css";
import "./workflow.css";
import "./pc.css";
import "./practice.css";
import "./career.css";
import "./career-playground.css";
import './career-code.css';
import "./game-art.css";
import "./release.css";
import "./coach.css";
import "./counter-trial.css";
import "./learning.css";
import "./code-lab.css";
import "./challenges-hub.css";
import "./workstation-shell.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://code.yeolmaeapps.kr"),
  title: "Localhost Hero",
  description: "가상 컴퓨터에서 카페 메뉴판, 계산대와 주문 연결을 고쳐 보세요. 카페 3장과 오픈 행사, 새벽빵집 의뢰를 무료로 플레이하세요. 한국어·영어·일본어·중국어 간체를 지원합니다.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", title: "Localhost Hero", description: "Three coffees at 4,500 won each. Why does the till say 4,503? Fix the café and take on a bakery job in this free browser demo.", url: "/", siteName: "Localhost Hero", locale: "ko_KR", images: [{url:"https://code.yeolmaeapps.kr/media/first-release-poster-en.jpg?v=share-20261010",secureUrl:"https://code.yeolmaeapps.kr/media/first-release-poster-en.jpg?v=share-20261010",type:"image/jpeg",width:1280,height:720,alt:"Localhost Hero — Fix bugs. Ship your app. Full-game development preview."}] },
  twitter: {card:"summary_large_image",title: "Localhost Hero",description:"Fix three café bugs and a bakery order in your PC browser. Free demo in Korean, English, Japanese and Simplified Chinese.",images:[{url:"https://code.yeolmaeapps.kr/media/first-release-poster-en.jpg?v=share-20261010",alt:"Localhost Hero — Fix bugs. Ship your app. Full-game development preview."}]},
  icons: {
    icon: "/favicon.svg?v=localhost-hero-2",
    shortcut: "/favicon.svg?v=localhost-hero-2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
