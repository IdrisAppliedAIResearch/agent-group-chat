import { useState, type FormEvent } from "react";
import { LockKeyhole, MessageCircle } from "lucide-react";

interface LoginScreenProps {
  busy: boolean;
  error: string;
  onLogin: (token: string) => Promise<void>;
}

export function LoginScreen({ busy, error, onLogin }: LoginScreenProps) {
  const [token, setToken] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (token.trim() && !busy) void onLogin(token.trim());
  };

  return (
    <main className="login-grid flex items-center justify-center bg-wa-bg-deeper p-4 text-wa-text-primary">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-wa-border bg-wa-panel-bg p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-wa-primary text-white"><MessageCircle size={26} strokeWidth={2.2} /></span>
          <div>
            <h1 className="text-xl font-semibold leading-6">Group Chat</h1>
            <p className="text-sm text-wa-text-secondary">You, desktop and laptop</p>
          </div>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-wa-text-secondary" size={18} aria-hidden="true" />
          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Access token"
            aria-label="Access token"
            autoComplete="current-password"
            autoFocus
            required
            className="w-full rounded-xl border border-wa-input-border bg-wa-input-bg py-3 pl-10 pr-3 outline-none placeholder:text-wa-text-secondary focus:border-wa-primary"
          />
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl bg-wa-red-300/10 p-3 text-sm leading-5 text-wa-text-critical">{error}</p>}
        <button type="submit" disabled={busy || !token.trim()} className="mt-4 h-11 w-full rounded-xl bg-wa-primary font-medium text-white transition-colors hover:bg-wa-primary-hover disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
