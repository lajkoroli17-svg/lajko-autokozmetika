"use client";
import { useActionState } from "react";
import { loginAction } from "../actions";
type T = { email: string; password: string; submit: string; error: string; rate: string };
export default function LoginForm({ t }: { t: T }) {
  const [state, action, pending] = useActionState(loginAction, null as null | { error: string });
  return (
    <form action={action}>
      {state?.error && <p className="errmsg" role="alert">{state.error === "rate" ? t.rate : t.error}</p>}
      <div className="field"><label htmlFor="email">{t.email}</label><input id="email" name="email" type="email" autoComplete="username" required className="input" /></div>
      <div className="field"><label htmlFor="pw">{t.password}</label><input id="pw" name="password" type="password" autoComplete="current-password" required className="input" /></div>
      <button className="btn btn-gold" style={{ width: "100%" }} disabled={pending}>{t.submit}</button>
    </form>
  );
}
