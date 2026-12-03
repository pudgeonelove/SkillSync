import type { Metadata } from "next";
import Script from "next/script";
import { JetBrains_Mono, Onest, Unbounded } from "next/font/google";
import "@/app/globals.css";

const onest = Onest({ subsets: ["latin", "cyrillic"], variable: "--font-onest" });
const unbounded = Unbounded({ subsets: ["latin", "cyrillic"], variable: "--font-unbounded" });
const jetbrains = JetBrains_Mono({ subsets: ["latin", "cyrillic"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "SkillSync",
  description: "Платформа для поиска команды, сооснователей и ролей под студенческие проекты и хакатоны.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" data-theme="dark" data-density="standard" data-show-tips="true" suppressHydrationWarning className={`${onest.variable} ${unbounded.variable} ${jetbrains.variable}`}>
      <body>
        {children}
        <Script id="skillsync-theme-init" strategy="beforeInteractive">
          {'try { document.documentElement.dataset.theme = localStorage.getItem("skillsync-theme") === "light" ? "light" : "dark"; } catch { document.documentElement.dataset.theme = "dark"; } try { var preferences = JSON.parse(localStorage.getItem("skillsync-preferences") || "null"); document.documentElement.dataset.density = preferences && preferences.density === "compact" ? "compact" : "standard"; document.documentElement.dataset.showTips = preferences && preferences.showTips === false ? "false" : "true"; } catch { document.documentElement.dataset.density = "standard"; document.documentElement.dataset.showTips = "true"; }'}
        </Script>
      </body>
    </html>
  );
}
