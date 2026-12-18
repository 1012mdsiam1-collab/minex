
"use client";
console.log("SUPABASE URL:", process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log(
  "SUPABASE KEY EXISTS:",
  !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        window.location.href = "/";
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created successfully!"
            : "Account created! Please check your email for confirmation."
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8">

        <h1 className="text-4xl font-bold text-center text-green-400">
          MINEX
        </h1>

        <p className="text-center text-slate-400 mt-2 mb-8">
          Welcome to MINEX Platform
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            className={`p-3 rounded-lg font-bold ${
              mode === "login"
                ? "bg-green-500 text-black"
                : "bg-slate-800 text-white"
            }`}
          >
            Login
          </button>

          <button
            onClick={() => {
              setMode("signup");
              setMessage("");
            }}
            className={`p-3 rounded-lg font-bold ${
              mode === "signup"
                ? "bg-green-500 text-black"
                : "bg-slate-800 text-white"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="block text-white mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full p-3 rounded-lg bg-slate-800 text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-white mb-2">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full p-3 rounded-lg bg-slate-800 text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full p-3 rounded-lg bg-green-500 text-black font-bold hover:bg-green-400 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create Account"}
          </button>

        </form>

        {message && (
          <p className="text-center text-sm text-yellow-400 mt-5">
            {message}
          </p>
        )}

        <p className="text-center text-slate-500 text-sm mt-8">
          MINEX Account System
        </p>

      </div>
    </main>
  );
}
