import "../styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Roadmap Generator for Career Growth",
  description: "Adaptive AI-powered roadmaps and progress tracking for AI career growth.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
