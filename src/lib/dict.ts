import hu from "@/i18n/hu";
import de from "@/i18n/de";
import en from "@/i18n/en";
import type { Locale } from "./i18n";
const dicts = { hu, de, en };
export function getDict(locale: Locale) { return dicts[locale] ?? hu; }
export function fill(s: string, vars: Record<string, string>) { return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ""); }
