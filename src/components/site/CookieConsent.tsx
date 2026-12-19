"use client";
import Script from "next/script";
import { useEffect, useState } from "react";

type Props = { gaId: string | null; text: string; accept: string; decline: string };
export default function CookieConsent({ gaId, text, accept, decline }: Props) {
  const [consent, setConsent] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const m = document.cookie.match(/(?:^|; )consent=([^;]+)/);
    setConsent(m ? m[1] : null);
    const open = () => setConsent(null);
    window.addEventListener("open-cookie-settings", open);
    return () => window.removeEventListener("open-cookie-settings", open);
  }, []);
  const save = (v: string) => {
    document.cookie = `consent=${v}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    setConsent(v);
    if (v !== "stats") document.cookie.split("; ").filter((c) => c.startsWith("_ga")).forEach((c) => {
      document.cookie = `${c.split("=")[0]}=; path=/; max-age=0; domain=.${location.hostname}`;
      document.cookie = `${c.split("=")[0]}=; path=/; max-age=0`;
    });
  };
  return (
    <>
      {gaId && consent === "stats" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}</Script>
        </>
      )}
      {consent === null && (
        <div className="cookie-bar" role="dialog" aria-live="polite">
          <p>{text}</p>
          <button className="btn btn-ghost btn-sm" onClick={() => save("necessary")}>{decline}</button>
          {gaId && <button className="btn btn-gold btn-sm" onClick={() => save("stats")}>{accept}</button>}
          {!gaId && <button className="btn btn-gold btn-sm" onClick={() => save("necessary")}>OK</button>}
        </div>
      )}
    </>
  );
}
export function CookieSettingsButton({ label }: { label: string }) {
  return <button className="link-btn" onClick={() => window.dispatchEvent(new Event("open-cookie-settings"))}>{label}</button>;
}
