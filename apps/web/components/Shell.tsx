"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Download,
  Grid2X2,
  Moon,
  Sun,
} from "lucide-react";
import { navigationLabels, navigationLocale } from "@/lib/navigation-locale";
type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
function subscribeLanguage(update: () => void) {
  window.addEventListener("languagechange", update);
  return () => window.removeEventListener("languagechange", update);
}
export function Shell() {
  const locale = useSyncExternalStore(
    subscribeLanguage,
    () => navigationLocale(navigator.languages),
    () => "en" as const,
  );
  const labels = navigationLabels(locale);
  const [status, setStatus] = useState("Preparing offline tools…");
  const [dark, setDark] = useState(false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    let active = true;
    const set = (message: string) => {
      if (active) setStatus(message);
    };
    const sync = () => {
      setDark(document.documentElement.dataset.theme === "dark");
      setInstalled(
        matchMedia("(display-mode: standalone)").matches ||
          !!(navigator as Navigator & { standalone?: boolean }).standalone,
      );
    };
    const available = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const complete = () => {
      setInstalled(true);
      setPrompt(null);
      setHelp(false);
    };
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", complete);
    queueMicrotask(sync);
    async function prepare() {
      if (process.env.NODE_ENV !== "production")
        return set("Development preview");
      if (!("serviceWorker" in navigator))
        return set("Offline storage unavailable");
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });
        const worker = registration.installing;
        if (worker)
          worker.addEventListener("statechange", () => {
            if (worker.state === "redundant" && !registration.active)
              set("Offline setup failed. Reopen online to retry.");
          });
        await navigator.serviceWorker.ready;
        set("Ready offline");
      } catch {
        set("Offline setup failed. Reopen online to retry.");
      }
    }
    void prepare();
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", complete);
    };
  }, []);
  function toggleTheme() {
    const next = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("studio-theme", next ? "dark" : "light");
    } catch {}
    setDark(next);
  }
  async function install() {
    if (!prompt) {
      setHelp(!help);
      return;
    }
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setHelp(true);
    }
    setPrompt(null);
  }
  return (
    <header className="appbar">
      <div className="barinner">
        <nav aria-label={labels.navigation} lang={locale}>
          <Link prefetch={false} href="/" className="baritem">
            <Grid2X2 aria-hidden />
            <span>{labels.tools}</span>
          </Link>
          <button
            className="baritem"
            onClick={toggleTheme}
            aria-label={labels.theme}
          >
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
            <span>{labels.appearance}</span>
          </button>
          {!installed && (
            <button className="baritem" onClick={install}>
              <Download aria-hidden />
              <span>{labels.install}</span>
            </button>
          )}
        </nav>
        <span role="status" className="offlinebadge">
          {status === "Ready offline" ? (
            <CheckCircle2 size={16} />
          ) : (
            <CircleAlert size={16} />
          )}{" "}
          {status}
        </span>
      </div>
      {help && (
        <p className="installhelp">
          Open the browser menu and choose <strong>Install app</strong> or{" "}
          <strong>Add to Home Screen</strong>. On iPhone or iPad, use the Share
          menu in Safari. Open the app online until it says{" "}
          <strong>Ready offline</strong>.
        </p>
      )}
    </header>
  );
}
