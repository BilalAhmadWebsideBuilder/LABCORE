import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const jetbrains = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LabCore — Accurate results. Trusted care.",
  description: "A secure medical laboratory management platform.",
  icons: {
    icon: [{ url: "/brand/logo-mark-dark.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/logo-mark-dark.svg", type: "image/svg+xml" }],
  },
};

function RequestContentFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-5">
      <div
        aria-label="Loading your LabCore workspace"
        className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 shadow-sm"
        role="status"
      >
        <Logo variant="horizontal" theme="light" loading />
        <span className="sr-only">Loading your workspace</span>
      </div>
    </main>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('labcore-theme');var d=t==='dark'||(t===null&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.setAttribute('data-theme','dark');if(localStorage.getItem('labcore-large-text')==='true')document.documentElement.classList.add('lg');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<RequestContentFallback />}>{children}</Suspense>
      </body>
    </html>
  );
}
