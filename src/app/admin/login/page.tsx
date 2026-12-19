import { adminDict } from "@/lib/admin-i18n";
import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";
export default async function Login() {
  const u = await currentUser();
  if (u?.role === "admin") redirect("/admin");
  const { a } = await adminDict();
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 400 }}>
        <div className="logo" style={{ marginBottom: 20 }}><b>LAJKÓ</b><span>AUTÓKOZMETIKA</span></div>
        <h1 style={{ fontSize: "1.5rem" }}>{a.login.title}</h1>
        <LoginForm t={a.login} />
      </div>
    </div>
  );
}
