import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// 콘텐츠 보안 정책: 이 사이트 자신의 파일만 불러오고, 외부 스크립트·이미지·연결·액자 넣기를 막아요.
// - 스크립트 'unsafe-inline': Next.js가 페이지에 직접 넣는 시작 스크립트 때문에 필요해요 (정적 페이지라 nonce를 쓸 수 없어요)
// - 'unsafe-eval'·ws: 는 개발 서버(빠른 새로고침)에서만 허용해요
// - worker-src blob: 축하 꽃가루(canvas-confetti)가 그림을 별도 작업자로 그려요
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // 다른 사이트가 이 화면을 액자(iframe)로 넣어 속이는 것을 막아요 (오래된 브라우저용)
  { key: "X-Frame-Options", value: "DENY" },
  // 파일 형식을 브라우저가 멋대로 추측하지 않게 해요
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 다른 사이트로 넘어갈 때 주소 전체를 넘기지 않아요
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 쓰지 않는 기기 기능(카메라·마이크·위치 등)은 아예 꺼 둬요
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), hid=(), browsing-topics=()",
  },
  // 다른 창과 실행 공간을 나눠요
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  // 한 번 들어온 브라우저는 2년 동안 https로만 접속해요 (배포 주소에서만 효과가 있어요. 하위 도메인까지 묶지는 않아요)
  ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 응답에 "Next.js로 만들었어요" 표시를 넣지 않아요
  poweredByHeader: false,
  // 배포본에 원본 코드 지도(source map)를 싣지 않아요
  productionBrowserSourceMaps: false,
  // next/image를 쓰지 않으니 그림 변환 기능을 꺼서, 남이 이 기능으로 서버 사용량을 늘리지 못하게 해요
  images: { unoptimized: true },
  // 예전 장소 목록 주소는 이제 홈에 합쳐졌어요. 저장해 둔 주소로 들어와도 홈으로 보내요
  async redirects() {
    return [{ source: "/topics", destination: "/", permanent: true }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
