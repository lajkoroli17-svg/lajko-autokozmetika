"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function NavClient({ links, menuLabel }: { links: { href: string; label: string; soon?: string }[]; menuLabel: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <nav id="main-nav" className={`nav${open ? " open" : ""}`} aria-label={menuLabel}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname === l.href || (l.href.split("/").length > 2 && pathname.startsWith(l.href + "/")) ? "page" : undefined}>{l.label}{l.soon && <span className="soon">{l.soon}</span>}</Link>
        ))}
      </nav>
      <button className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
        {open ? "✕" : "☰"} <span className="sr">{menuLabel}</span>
      </button>
    </>
  );
}
