import React, { useState } from "react";
import { isAxiosError } from "axios";
import { SessionError } from "../context/session";
import { AccountValidationError } from "../utils/accountValidation";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate("/dashboard/profile", { replace: true });
    } catch (error) {
      if (isAxiosError(error)) {
        const status = error.response?.status;
        if (status === 401 || status === 403 || status === 422) {
          setError("Невалиден email или парола.");
        } else if (status === 429) {
          setError("Твърде много опити за вход. Опитай отново след малко.");
        } else {
          setError("Входът временно не е достъпен. Провери връзката си и опитай отново.");
        }
      } else {
        setError(error instanceof SessionError || error instanceof AccountValidationError ? error.message : "Неуспешен вход. Опитай отново.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-500 via-indigo-500 to-fuchsia-500 px-4">
      <div className="relative w-full max-w-md">
        {/* светъл блясък зад картата */}
        <div className="absolute -inset-0.5 bg-gradient-to-br from-white/60 via-sky-200/40 to-fuchsia-300/40 blur-2xl opacity-70" />

        <div className="relative w-full bg-slate-950/80 border border-white/10 rounded-3xl shadow-2xl backdrop-blur-2xl px-8 py-7 text-white">
          {/* logo */}
          <div className="flex items-center justify-center gap-2 mb-5">
            <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-xs font-bold shadow-lg">
              QR
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold leading-tight">
                NFC Cards Dashboard
              </div>
              <div className="text-[11px] text-slate-300">
                Управлявай дигиталната си визитка
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-4 rounded-xl bg-red-500/90 px-3 py-2 text-xs text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-200 mb-1.5">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                required
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900/60 border border-white/15 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-200 mb-1.5">
                Парола
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900/60 border border-white/15 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 text-slate-950 font-semibold py-2.5 text-sm shadow-lg hover:brightness-110 transition active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? "Влизане..." : "Вход"}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
