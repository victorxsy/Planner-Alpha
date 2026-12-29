import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Planner Alpha · 个人计划与复盘",
  description: "安排任务与时间块，用真实的完成记录回顾每一周。",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
