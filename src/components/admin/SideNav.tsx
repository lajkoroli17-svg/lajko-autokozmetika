"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
export default function SideNav({ items }: { items: { href: string; label: string; count?: number }[] }) {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost btn-sm menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>☰ Menü</button>
      <nav className={open ? "open" : ""} onClick={() => setOpen(false)}>
        {items.map((i) => (
          <Link key={i.href} href={i.href} className={(i.href === "/admin" ? p === "/admin" : p.startsWith(i.href)) ? "on" : ""}>
            {i.label}{i.count ? <span className="count">{i.count}</span> : null}
          </Link>
        ))}
      </nav>
    </>
  );
}
