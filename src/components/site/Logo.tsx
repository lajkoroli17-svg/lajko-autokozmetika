import Link from "next/link";
export default function Logo({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="logo" aria-label={label}>
      <b>LAJKÓ</b>
      <span>AUTÓKOZMETIKA</span>
    </Link>
  );
}
