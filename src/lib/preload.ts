import { useEffect } from "react";

// 다음 화면에 나올 그림을 미리 받아 둬요. 화면이 다 뜬 뒤 한가할 때 받아서 지금 화면은 느려지지 않아요
export function usePreloadImages(urls: string[]) {
  const key = urls.join("|");
  useEffect(() => {
    const list = key.split("|");
    const run = () =>
      list.forEach((src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
      });
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 300);
    return () => clearTimeout(id);
  }, [key]);
}
