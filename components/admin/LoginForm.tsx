"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/admin/actions";
import { ADMIN_UI } from "@/config/admin/teks";

const T = ADMIN_UI.login;
const FIELD = "mt-1.5 h-11 w-full rounded-lg border border-white/20 bg-white/5 px-3 text-[15px] outline-none focus:border-[#f2efe9]";

export default function LoginForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, null);
  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm">
        {T.email}
        <input name="email" type="email" autoComplete="username" required className={FIELD} />
      </label>
      <label className="block text-sm">
        {T.password}
        <input name="password" type="password" autoComplete="current-password" required className={FIELD} />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-[#ff8a66]">
          {T[state.error]}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-cream w-full disabled:opacity-60">
        {pending ? T.submitting : T.submit}
      </button>
    </form>
  );
}
