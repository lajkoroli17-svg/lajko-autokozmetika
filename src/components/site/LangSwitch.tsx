"use client";
import { usePathname } from "next/navigation";
import { localeFlags, localeNames, locales, switchLocalePath, type Locale } from "@/lib/i18n";

export default function LangSwitch({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname();
  return (
    <details className="lang">
      <summary aria-label={label}>{localeFlags[current]} {localeNames[current]}</summary>
      <ul>
        {locales.map((l) => (
          <li key={l}>
            {/* teljes oldalbetöltés: a <html lang> és a süti is frissül; ugyanazon az aloldalon marad */}
            <a href={switchLocalePath(pathname, l)} hrefLang={l} lang={l} aria-current={l === current ? "true" : undefined}>
              <span aria-hidden>{localeFlags[l]}</span> {localeNames[l]}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
