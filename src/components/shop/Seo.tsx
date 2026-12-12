import { useEffect } from "react";
export default function Seo({ title, desc }: { title: string; desc?: string }) {
  useEffect(() => {
    document.title = `${title} | بازرگانی لاستیک مهین‌پور`;
    if (desc) document.querySelector('meta[name="description"]')?.setAttribute("content", desc);
  }, [title, desc]);
  return null;
}
