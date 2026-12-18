
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Wallet = {
  usdt_demo_balance: number;
  bdt_demo_balance: number;
  updated_at: string;
};

export default function WalletPage() {
  const [currency, setCurrency] = useState("USDT");
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWallet() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        window.location.href = "/auth";
        return;
      }

      const { data, error: walletError } = await supabase.rpc(
        "get_my_demo_wallet"
      );

      if (walletError) {
        setError(walletError.message);
        setLoading(false);
        return;
      }

      if (data && data.length > 0) {
        setWallet(data[0] as Wallet);
      }

      setLoading(false);
    }

    loadWallet();
  }, []);

  const usdt = Number(wallet?.usdt_demo_balance ?? 0);
  const bdt = Number(wallet?.bdt_demo_balance ?? 0);

  return (
    <main className="min-h-screen bg-[#07111f] text-white p-5 md:p-10">
      <div className="max-w-6xl mx-auto">

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-cyan-400">
              MINEX WALLET
            </h1>
            <p className="text-gray-400 mt-2">
              Your Demo Wallet Dashboard
            </p>
          </div>

          <a
            href="/"
            className="bg-slate-800 px-5 py-3 rounded-xl hover:bg-slate-700"
          >
            Dashboard
          </a>
        </div>

        {loading ? (
          <div className="bg-[#111f32] p-8 rounded-2xl text-center">
            Loading wallet...
          </div>
        ) : error ? (
          <div className="bg-red-900/30 border border-red-700 p-5 rounded-xl text-red-300">
            Wallet Error: {error}
          </div>
        ) : (
          <>
            <div className="bg-gradient-to-r from-cyan-600 to-blue-700 p-8 rounded-3xl mb-8">
              <p className="text-cyan-100">Demo Wallet Overview</p>

              <h2 className="text-4xl font-bold mt-3">
                {usdt.toLocaleString()} USDT Demo
              </h2>

              <p className="mt-2 text-lg">
                {bdt.toLocaleString()} BDT Demo
              </p>

              <p className="mt-3 text-sm text-cyan-100">
                Demo balances only. No cash value.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">

              <div className="bg-[#111f32] border border-slate-700 p-7 rounded-2xl">
                <p className="text-gray-400">USDT Demo Balance</p>

                <h2 className="text-3xl font-bold mt-4 text-green-400">
                  {usdt.toLocaleString()} USDT
                </h2>

                <p className="text-xs text-gray-500 mt-3">
                  Simulation only — not real cryptocurrency.
                </p>
              </div>

              <div className="bg-[#111f32] border border-slate-700 p-7 rounded-2xl">
                <p className="text-gray-400">BDT Demo Balance</p>

                <h2 className="text-3xl font-bold mt-4 text-cyan-400">
                  {bdt.toLocaleString()} BDT
                </h2>

                <p className="text-xs text-gray-500 mt-3">
                  Simulation only — no real money.
                </p>
              </div>

            </div>

            <div className="bg-[#111f32] border border-slate-700 p-7 rounded-2xl mt-8">
              <h2 className="text-xl font-bold mb-5">
                Wallet Actions
              </h2>

              <div className="flex flex-wrap gap-3">
                <button
                  disabled
                  className="bg-slate-700 text-gray-400 px-7 py-3 rounded-xl cursor-not-allowed"
                >
                  Demo Deposit
                </button>

                <button
                  disabled
                  className="bg-slate-700 text-gray-400 px-7 py-3 rounded-xl cursor-not-allowed"
                >
                  Demo Withdraw
                </button>
              </div>

              <p className="text-xs text-yellow-400 mt-4">
                These functions are disabled. No deposits or withdrawals are available.
              </p>
            </div>

            <div className="bg-[#111f32] border border-slate-700 p-7 rounded-2xl mt-8">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <h2 className="text-xl font-bold">
                  Transaction History
                </h2>

                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-slate-800 border border-slate-600 rounded-lg p-2"
                >
                  <option value="USDT">USDT Demo</option>
                  <option value="BDT">BDT Demo</option>
                </select>
              </div>

              <div className="text-center py-12 text-gray-500">
                <p className="text-4xl mb-3">◷</p>
                <p>No {currency} demo transactions yet.</p>
              </div>
            </div>
          </>
        )}

        <p className="text-center text-gray-600 text-sm mt-10">
          © 2026 MINEX Platform — Demo Version
        </p>

      </div>
    </main>
  );
}
