import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./studio.css";
import "../lib/launcher.css";
import "../lib/preview.css";
import { Shell } from "@/components/Shell";
export const viewport: Viewport = { themeColor: "#163a52" };
export const metadata: Metadata = {
  title: { default: "PDF tools", template: "%s · PDF tools" },
  description: "Private PDF tools that run on your device.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/brand.svg", apple: "/icons/apple.png" },
  appleWebApp: { capable: true, title: "PDF tools" },
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('studio-theme')||'light'}catch{}",
          }}
        />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Shell />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
