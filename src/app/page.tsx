
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Profile = {
  username: string | null;
  full_name: string | null;
  role: string;
  created_at: string;
};

type DemoWallet = {
  usdt_demo_balance: number;
  bdt_demo_balance: number;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  reward: number;
  status: string;
};

type TaskSubmission = {
  id: string;
  task_id: string;
  proof: string | null;
  status: string;
  created_at: string;
};

type MiningSession = {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
};

export default function Home() {
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [profileError, setProfileError] = useState("");
  const [message, setMessage] = useState("");

  const [wallet, setWallet] = useState<DemoWallet>({
    usdt_demo_balance: 0,
    bdt_demo_balance: 0,
  });

  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");

  const [demoPoints, setDemoPoints] = useState(0);
  const [pointsLoading, setPointsLoading] = useState(false);
  const [pointsError, setPointsError] = useState("");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [taskLoading, setTaskLoading] = useState(false);
  const [taskMessage, setTaskMessage] = useState("");
  const [selectedTask, setSelectedTask] = useState("");
  const [taskProof, setTaskProof] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isMining, setIsMining] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // PERSISTENT DEMO MINING
  const [miningSession, setMiningSession] =
    useState<MiningSession | null>(null);

  const [miningTimeLeft, setMiningTimeLeft] = useState(0);
  const [miningBusy, setMiningBusy] = useState(false);
  const [miningMessage, setMiningMessage] = useState("");

  async function loadWallet() {
    setWalletLoading(true);
    setWalletError("");

    const { data, error } = await supabase.rpc("get_my_demo_wallet");

    if (error) {
      setWalletError(error.message);
    } else if (data && data.length > 0) {
      setWallet({
        usdt_demo_balance: Number(data[0].usdt_demo_balance || 0),
        bdt_demo_balance: Number(data[0].bdt_demo_balance || 0),
      });
    }

    setWalletLoading(false);
  }

  async function loadDemoPoints() {
    setPointsLoading(true);
    setPointsError("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setPointsError(userError?.message || "User not found");
      setPointsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("wallets")
      .select("balance")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (error) {
      setPointsError(error.message);
    } else {
      setDemoPoints(Number(data?.balance || 0));
    }

    setPointsLoading(false);
  }

  // LOAD ACTIVE MINING SESSION
  async function loadMiningSession() {
    setMiningMessage("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setMiningMessage(userError?.message || "User not found");
      return;
    }

    const { data, error } = await supabase
      .from("mining_sessions")
      .select("id, start_time, end_time, status")
      .eq("user_id", userData.user.id)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      setMiningMessage("Mining Load Error: " + error.message);
      return;
    }

    if (data) {
      setMiningSession(data as MiningSession);
      setIsMining(true);
    } else {
      setMiningSession(null);
      setIsMining(false);
      setMiningTimeLeft(0);
    }
  }

  // START DEMO MINING
  async function startDemoMining() {
    if (miningBusy) return;

    if (demoPoints < 50) {
      setMiningMessage("Mining শুরু করতে কমপক্ষে ৫০ Demo Points লাগবে।");
      return;
    }

    setMiningBusy(true);
    setMiningMessage("");

    const { data, error } = await supabase.rpc("start_demo_mining");

    if (error) {
      setMiningMessage("Start Error: " + error.message);
    } else {
      await loadMiningSession();
      setMiningMessage("Demo Mining Session শুরু হয়েছে!");
    }

    setMiningBusy(false);
  }

  // FINISH DEMO MINING
  async function finishDemoMining() {
    if (miningBusy || !miningSession) return;

    if (new Date(miningSession.end_time).getTime() > Date.now()) {
      setMiningMessage("Mining সময় এখনো শেষ হয়নি।");
      return;
    }

    setMiningBusy(true);
    setMiningMessage("");

    const { data, error } = await supabase.rpc(
      "finish_demo_mining",
      {
        p_session_id: miningSession.id,
      }
    );

    if (error) {
      setMiningMessage("Claim Error: " + error.message);
    } else {
      setMiningMessage(
        Number(data || 0).toLocaleString() +
          " Demo Points যোগ হয়েছে!"
      );

      setMiningSession(null);
      setIsMining(false);
      setMiningTimeLeft(0);

      await loadDemoPoints();
    }

    setMiningBusy(false);
  }

  // COUNTDOWN TIMER
  useEffect(() => {
    if (!miningSession) {
      setMiningTimeLeft(0);
      return;
    }

    function updateTimer() {
      const remaining =
        new Date(miningSession!.end_time).getTime() - Date.now();

      setMiningTimeLeft(Math.max(0, Math.floor(remaining / 1000)));
    }

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [miningSession]);

  function formatMiningTime(seconds: number) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return [
      String(hours).padStart(2, "0"),
      String(minutes).padStart(2, "0"),
      String(secs).padStart(2, "0"),
    ].join(":");
  }

  async function loadTasks(currentUserId: string) {
    setTaskLoading(true);
    setTaskMessage("");

    const { data: taskData, error: taskError } = await supabase
      .from("tasks")
      .select("id, title, description, reward, status")
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (taskError) {
      setTaskMessage("Task Error: " + taskError.message);
      setTaskLoading(false);
      return;
    }

    const { data: submissionData, error: submissionError } =
      await supabase
        .from("task_submissions")
        .select("id, task_id, proof, status, created_at")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false });

    if (submissionError) {
      setTaskMessage("Submission Error: " + submissionError.message);
    } else {
      setSubmissions(submissionData || []);
    }

    setTasks(taskData || []);
    setTaskLoading(false);
  }

  async function submitTask() {
    if (!userId || !selectedTask) {
      setTaskMessage("Please select a task.");
      return;
    }

    const alreadySubmitted = submissions.some(
      (item) =>
        item.task_id === selectedTask &&
        (item.status === "pending" || item.status === "approved")
    );

    if (alreadySubmitted) {
      setTaskMessage("You have already submitted this task.");
      return;
    }

    setSubmittingTask(true);
    setTaskMessage("");

    const { error } = await supabase
      .from("task_submissions")
      .insert({
        user_id: userId,
        task_id: selectedTask,
        proof: taskProof.trim() || null,
        status: "pending",
      });

    if (error) {
      setTaskMessage("Submit Error: " + error.message);
    } else {
      setTaskMessage("Task submitted! Waiting for admin review.");
      setSelectedTask("");
      setTaskProof("");
      await loadTasks(userId);
    }

    setSubmittingTask(false);
  }

  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/auth";
        return;
      }

      setEmail(data.user.email || "");
      setUserId(data.user.id);

      const { data: profileData, error: dbError } =
        await supabase
          .from("profiles")
          .select("username, full_name, role, created_at")
          .eq("id", data.user.id)
          .maybeSingle();

      if (dbError) {
        setProfileError(dbError.message);
      } else if (!profileData) {
        setProfileError("Profile not found.");
      } else {
        setProfile(profileData);
        setFullName(profileData.full_name || "");
        setUsername(profileData.username || "");
      }

      await Promise.all([
        loadWallet(),
        loadDemoPoints(),
        loadTasks(data.user.id),
        loadMiningSession(),
      ]);

      setLoading(false);
    }

    loadProfile();

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) window.location.href = "/auth";
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSaveProfile() {
    if (!userId) return;

    if (!fullName.trim() || !username.trim()) {
      setMessage("Please enter your name and username.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        username: username.trim(),
      })
      .eq("id", userId)
      .select("username, full_name, role, created_at")
      .single();

    if (error) {
      setMessage("Error: " + error.message);
    } else {
      setProfile(data);
      setMessage("Profile updated successfully!");
    }

    setSaving(false);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    window.location.href = "/auth";
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07111f] text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-black text-cyan-400">MINEX</h1>
          <p className="text-gray-400 mt-3">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  const navigation = [
    { name: "Dashboard", icon: "⌂", link: "#dashboard" },
    { name: "Mining Center", icon: "⛏", link: "#mining" },
    { name: "Tasks", icon: "✓", link: "#tasks" },
    { name: "My Wallet", icon: "▣", link: "/wallet" },
    { name: "Referral", icon: "♧", link: "#referral" },
    { name: "My Profile", icon: "⚙", link: "#profile" },
  ];

  return (
    <main className="min-h-screen bg-[#07111f] text-white">

      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-[#0b1727]/95 backdrop-blur-xl border-b border-white/10">
        <div className="px-5 py-4 flex justify-between items-center">
          <a href="#dashboard" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-400 flex items-center justify-center text-black text-2xl font-black">
              M
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-wider">MINEX</h1>
              <p className="text-[10px] tracking-[3px] text-cyan-400">
                DIGITAL PLATFORM
              </p>
            </div>
          </a>

          <div className="hidden md:flex items-center gap-4">
            <span className="text-green-400 text-sm">● Online</span>
            <button
              onClick={handleLogout}
              className="bg-red-500/10 border border-red-500/30 text-red-400 px-5 py-2 rounded-xl hover:bg-red-500 hover:text-white transition"
            >
              Logout
            </button>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-2xl text-cyan-400"
          >
            ☰
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden px-5 pb-5 space-y-3 bg-[#0b1727]">
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.link}
                onClick={() => setMenuOpen(false)}
                className="block p-3 rounded-xl text-gray-300 hover:bg-white/5"
              >
                {item.icon}　{item.name}
              </a>
            ))}
            <button onClick={handleLogout} className="text-red-400 p-3">
              Logout
            </button>
          </div>
        )}
      </header>

      {/* SIDEBAR */}
      <aside className="hidden md:flex fixed left-0 top-[73px] bottom-0 w-64 bg-[#0b1727] border-r border-white/10 p-5 flex-col z-40">
        <p className="text-gray-500 text-xs font-bold tracking-widest mb-5">
          MAIN MENU
        </p>

        <nav className="space-y-2">
          {navigation.map((item, index) => (
            <a
              key={item.name}
              href={item.link}
              className={`flex items-center gap-3 p-3 rounded-xl transition ${
                index === 0
                  ? "bg-cyan-400/10 text-cyan-400 font-semibold"
                  : "text-gray-400 hover:bg-white/5 hover:text-cyan-400"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              {item.name}
            </a>
          ))}
        </nav>

        <div className="mt-auto bg-[#102b42] rounded-xl p-4">
          <p className="text-cyan-400 font-bold">MINEX</p>
          <p className="text-gray-400 text-xs mt-2">
            Your account dashboard
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="max-w-7xl mx-auto px-5 py-8 md:ml-64">

        {/* WELCOME */}
        <section
          id="dashboard"
          className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-[#102b42] via-[#102238] to-[#10192a] p-7 md:p-10 mb-8"
        >
          <div className="absolute -right-20 -top-24 w-72 h-72 bg-cyan-400/10 blur-3xl rounded-full" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 rounded-full px-4 py-2 text-xs text-cyan-300 mb-5">
              <span className="w-2 h-2 bg-green-400 rounded-full" />
              ACCOUNT ONLINE
            </div>

            <h2 className="text-3xl md:text-5xl font-black mb-3">
              Welcome to <span className="text-cyan-400">MINEX</span>
            </h2>

            <p className="text-gray-400 max-w-xl">
              Your personal dashboard. Manage your account
              and explore the MINEX demo platform.
            </p>

            <div className="mt-7">
              <p className="text-gray-500 text-sm">Welcome back,</p>
              <h3 className="text-xl font-bold mt-1">
                {profile?.full_name || profile?.username || "MINEX User"}
              </h3>
              <p className="text-cyan-400 text-sm mt-1 break-all">
                {email}
              </p>
            </div>
          </div>
        </section>

        {/* ACCOUNT CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          <div className="rounded-2xl bg-[#101e30] border border-white/10 p-6">
            <p className="text-gray-400 text-sm">Account Status</p>
            <h3 className="text-2xl font-bold mt-4 text-green-400">Active</h3>
            <p className="text-gray-500 text-xs mt-2">
              Your account is connected
            </p>
          </div>

          <div className="rounded-2xl bg-[#101e30] border border-white/10 p-6">
            <p className="text-gray-400 text-sm">Mining Status</p>
            <h3 className={`text-2xl font-bold mt-4 ${isMining ? "text-green-400" : "text-gray-300"}`}>
              {isMining ? "Active" : "Inactive"}
            </h3>
            <p className="text-gray-500 text-xs mt-2">
              {isMining ? "Demo session running" : "No demo session running"}
            </p>
          </div>

          <div className="rounded-2xl bg-[#101e30] border border-white/10 p-6">
            <p className="text-gray-400 text-sm">Account Role</p>
            <h3 className="text-2xl font-bold mt-4 text-cyan-400">
              {profile?.role || "User"}
            </h3>
            <p className="text-gray-500 text-xs mt-2">MINEX account type</p>
          </div>
        </section>

        {/* DEMO POINTS */}
        <section className="mb-8">
          <div className="rounded-2xl border border-yellow-400/20 bg-gradient-to-br from-[#352b12] to-[#101e30] p-7">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="text-yellow-400 text-xs font-bold tracking-widest">
                  MINEX REWARD SYSTEM
                </p>
                <h2 className="text-2xl font-black mt-2">
                  🪙 My Demo Points
                </h2>
                <p className="text-gray-400 text-sm mt-2">
                  Approved task rewards · Demo only
                </p>
              </div>

              <button
                onClick={loadDemoPoints}
                disabled={pointsLoading}
                className="bg-yellow-400 text-black font-bold px-4 py-3 rounded-xl disabled:opacity-50"
              >
                {pointsLoading ? "Refreshing..." : "↻ Refresh"}
              </button>
            </div>

            <h3 className="text-5xl font-black text-yellow-400 mt-7">
              {pointsLoading ? "..." : demoPoints.toLocaleString()}
            </h3>

            <p className="text-gray-500 text-xs mt-3">
              DEMO POINTS · No cash value
            </p>

            {pointsError && (
              <p className="text-red-400 text-sm mt-3">
                Points Error: {pointsError}
              </p>
            )}
          </div>
        </section>

        {/* DEMO WALLET BALANCES */}
        <section className="mb-8">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <p className="text-cyan-400 text-xs font-bold tracking-widest">
                MINEX TEST WALLET
              </p>
              <h2 className="text-2xl font-black mt-2">My Demo Balances</h2>
              <p className="text-gray-400 text-sm mt-1">
                Experimental balances only. No cash value.
              </p>
            </div>

            <button
              onClick={loadWallet}
              disabled={walletLoading}
              className="bg-cyan-400 text-black font-bold px-5 py-3 rounded-xl hover:bg-cyan-300 disabled:opacity-50"
            >
              {walletLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#102b42] to-[#101e30] p-7">
              <p className="text-gray-400 text-sm">USDT Demo Balance</p>
              <h3 className="text-4xl font-black text-cyan-400 mt-4">
                {walletLoading ? "..." : wallet.usdt_demo_balance.toLocaleString()}
              </h3>
              <p className="text-gray-500 text-xs mt-3">
                TEST USDT · Not real cryptocurrency
              </p>
            </div>

            <div className="rounded-2xl border border-green-400/20 bg-gradient-to-br from-[#10332f] to-[#101e30] p-7">
              <p className="text-gray-400 text-sm">BDT Demo Balance</p>
              <h3 className="text-4xl font-black text-green-400 mt-4">
                {walletLoading ? "..." : wallet.bdt_demo_balance.toLocaleString()}
              </h3>
              <p className="text-gray-500 text-xs mt-3">
                TEST BDT · Not real money
              </p>
            </div>
          </div>

          {walletError && (
            <p className="text-red-400 text-sm mt-4">
              Wallet Error: {walletError}
            </p>
          )}
        </section>

        {/* TASK CENTER */}
        <section
          id="tasks"
          className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-[#102b42] to-[#101e30] p-6 md:p-8 mb-8 scroll-mt-24"
        >
          <div className="mb-7">
            <p className="text-cyan-400 text-xs font-bold tracking-widest">
              MINEX TASK SYSTEM
            </p>
            <h2 className="text-3xl font-black mt-2">Available Tasks</h2>
            <p className="text-gray-400 text-sm mt-2">
              Complete demo tasks and submit them for admin review.
            </p>
            <p className="text-yellow-400 text-xs mt-3">
              Demo points only. No cash value. Rewards are not guaranteed before approval.
            </p>
          </div>

          {taskLoading ? (
            <p className="text-gray-400">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <div className="bg-[#071522] rounded-2xl p-6 text-center border border-white/10">
              <p className="text-gray-300 font-semibold">No active tasks available.</p>
              <p className="text-gray-500 text-sm mt-2">
                Please check again later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {tasks.map((task) => {
                const submission = submissions.find(
                  (item) => item.task_id === task.id
                );

                return (
                  <div
                    key={task.id}
                    className="bg-[#071522] border border-white/10 rounded-2xl p-6"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <h3 className="text-xl font-bold">{task.title}</h3>
                      <span className="text-cyan-400 text-sm font-bold whitespace-nowrap">
                        {task.reward} Demo Points
                      </span>
                    </div>

                    <p className="text-gray-400 text-sm mt-4">
                      {task.description || "No description provided."}
                    </p>

                    {submission ? (
                      <div className="mt-5 rounded-xl bg-white/5 p-4">
                        <p className="text-gray-400 text-xs">Your submission status</p>
                        <p className={`font-bold mt-2 ${
                          submission.status === "approved"
                            ? "text-green-400"
                            : submission.status === "rejected"
                            ? "text-red-400"
                            : "text-yellow-400"
                        }`}>
                          {submission.status.toUpperCase()}
                        </p>
                        {submission.status === "rejected" && (
                          <p className="text-gray-400 text-xs mt-2">
                            You may contact the admin for clarification.
                          </p>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setSelectedTask(task.id);
                          setTaskProof("");
                          setTaskMessage("");
                        }}
                        className="mt-5 bg-cyan-400 text-black font-bold px-5 py-3 rounded-xl hover:bg-cyan-300"
                      >
                        Submit Task
                      </button>
                    )}

                    {selectedTask === task.id && !submission && (
                      <div className="mt-5 border-t border-white/10 pt-5">
                        <label className="text-gray-300 text-sm block mb-2">
                          Task Proof (optional)
                        </label>
                        <textarea
                          value={taskProof}
                          onChange={(e) => setTaskProof(e.target.value)}
                          placeholder="Write a short description of your completed demo task..."
                          className="w-full min-h-24 bg-[#101e30] border border-white/10 rounded-xl p-4 outline-none focus:border-cyan-400"
                        />

                        <div className="flex flex-wrap gap-3 mt-4">
                          <button
                            onClick={submitTask}
                            disabled={submittingTask}
                            className="bg-cyan-400 text-black font-bold px-5 py-3 rounded-xl disabled:opacity-50"
                          >
                            {submittingTask ? "Submitting..." : "Confirm Submit"}
                          </button>

                          <button
                            onClick={() => {
                              setSelectedTask("");
                              setTaskProof("");
                            }}
                            className="bg-white/10 text-gray-300 px-5 py-3 rounded-xl"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {taskMessage && (
            <p className="text-cyan-300 text-sm mt-5">
              {taskMessage}
            </p>
          )}

          <button
            onClick={() => loadTasks(userId)}
            disabled={taskLoading}
            className="mt-6 bg-white/10 border border-white/10 text-white px-5 py-3 rounded-xl hover:bg-white/20 disabled:opacity-50"
          >
            {taskLoading ? "Refreshing..." : "↻ Refresh Tasks"}
          </button>

          {/* SUBMISSION HISTORY */}
          <div className="border-t border-white/10 mt-8 pt-7">
            <h3 className="text-xl font-bold mb-5">My Submitted Tasks</h3>

            {submissions.length === 0 ? (
              <p className="text-gray-400 text-sm">
                You have not submitted any tasks yet.
              </p>
            ) : (
              <div className="space-y-3">
                {submissions.map((submission) => {
                  const task = tasks.find(
                    (item) => item.id === submission.task_id
                  );

                  return (
                    <div
                      key={submission.id}
                      className="bg-[#071522] border border-white/10 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3"
                    >
                      <div>
                        <p className="font-semibold">
                          {task?.title || "Task"}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                          Submitted: {new Date(submission.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <span className={`text-sm font-bold ${
                        submission.status === "approved"
                          ? "text-green-400"
                          : submission.status === "rejected"
                          ? "text-red-400"
                          : "text-yellow-400"
                      }`}>
                        {submission.status.toUpperCase()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* MINING */}
        <section
          id="mining"
          className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-[#102b42] to-[#101e30] p-7 md:p-10 mb-8"
        >
          <div className="flex justify-between items-center gap-4 mb-7">
            <div>
              <p className="text-cyan-400 text-sm font-bold tracking-widest">
                MINEX ENGINE
              </p>
              <h2 className="text-3xl font-black mt-2">Mining Center</h2>
              <p className="text-gray-400 text-sm mt-2">
                Persistent demo mining interface.
              </p>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-3xl">
              ⛏️
            </div>
          </div>

          <div className="bg-[#071522] rounded-2xl border border-white/10 p-7 text-center">
            <p className="text-gray-400 text-sm">DEMO MINING SESSION</p>

            <div className="text-4xl md:text-5xl font-black text-cyan-400 my-5">
              {miningSession
                ? miningTimeLeft > 0
                  ? "RUNNING"
                  : "COMPLETED"
                : "READY"}
            </div>

            <span className={`inline-block rounded-full px-4 py-2 text-xs ${
              miningSession
                ? "bg-green-500/10 text-green-400"
                : "bg-gray-700/40 text-gray-400"
            }`}>
              {miningSession
                ? miningTimeLeft > 0
                  ? "● Demo Active"
                  : "● Ready to Claim"
                : "● Demo Inactive"}
            </span>

            {miningSession && (
              <div className="mt-7">
                <p className="text-gray-400 text-sm mb-3">
                  Time Remaining
                </p>

                <div className="text-4xl md:text-5xl font-black text-yellow-400 tracking-wider">
                  {formatMiningTime(miningTimeLeft)}
                </div>

                <p className="text-gray-500 text-xs mt-3">
                  Session started:{" "}
                  {new Date(miningSession.start_time).toLocaleString()}
                </p>
              </div>
            )}

            <div className="mt-7">
              {!miningSession ? (
                <button
                  onClick={startDemoMining}
                  disabled={miningBusy || demoPoints < 50}
                  className="px-10 py-4 rounded-xl font-black transition bg-cyan-400 text-black hover:bg-cyan-300 disabled:opacity-50"
                >
                  {miningBusy ? "PLEASE WAIT..." : "START DEMO"}
                </button>
              ) : miningTimeLeft > 0 ? (
                <button
                  disabled
                  className="px-10 py-4 rounded-xl font-black bg-gray-700 text-gray-300 cursor-not-allowed"
                >
                  MINING RUNNING
                </button>
              ) : (
                <button
                  onClick={finishDemoMining}
                  disabled={miningBusy}
                  className="px-10 py-4 rounded-xl font-black transition bg-green-400 text-black hover:bg-green-300 disabled:opacity-50"
                >
                  {miningBusy ? "CLAIMING..." : "CLAIM DEMO POINTS"}
                </button>
              )}
            </div>

            <p className="text-gray-400 text-sm mt-5">
              Your Demo Points:{" "}
              <span className="text-yellow-400 font-bold">
                {demoPoints.toLocaleString()}
              </span>
            </p>

            {demoPoints < 50 && !miningSession && (
              <p className="text-yellow-400 text-xs mt-3">
                At least 50 Demo Points are required to start.
              </p>
            )}

            {miningMessage && (
              <p className="text-cyan-300 text-sm mt-5 break-words">
                {miningMessage}
              </p>
            )}

            <button
              onClick={loadMiningSession}
              disabled={miningBusy}
              className="mt-5 bg-white/10 border border-white/10 text-gray-300 px-5 py-2 rounded-xl hover:bg-white/20 disabled:opacity-50"
            >
              ↻ Refresh Mining
            </button>

            <p className="text-gray-500 text-xs mt-5">
              Simulation only. Demo Points have no cash value.
              No real cryptocurrency is mined.
            </p>
          </div>
        </section>

        {/* WALLET AND REFERRAL */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div
            id="wallet"
            className="bg-[#101e30] rounded-2xl border border-cyan-500/20 p-7 scroll-mt-24"
          >
            <div className="text-3xl mb-4">👛</div>
            <h3 className="text-xl font-bold">My Wallet</h3>
            <p className="text-gray-400 text-sm mt-2">
              View your MINEX demo wallet balance and transaction history.
            </p>
            <a
              href="/wallet"
              className="inline-block mt-6 bg-cyan-400 text-black font-bold px-7 py-3 rounded-xl hover:bg-cyan-300 transition"
            >
              Open My Wallet →
            </a>
          </div>

          <div
            id="referral"
            className="bg-[#101e30] rounded-2xl border border-white/10 p-7 scroll-mt-24"
          >
            <div className="text-3xl mb-4">👥</div>
            <h3 className="text-xl font-bold">Referral Program</h3>
            <p className="text-gray-400 text-sm mt-2">
              Invite friends and explore the referral section.
            </p>
            <p className="text-xs text-gray-500 mt-4">
              Referral features are not connected yet.
            </p>
          </div>
        </section>

        {/* PROFILE */}
        <section
          id="profile"
          className="bg-[#101e30] border border-white/10 rounded-3xl p-6 md:p-8 mb-8 scroll-mt-24"
        >
          <div className="mb-7">
            <p className="text-cyan-400 text-xs tracking-widest font-bold">
              ACCOUNT SETTINGS
            </p>
            <h2 className="text-2xl font-black mt-2">My Profile</h2>
            <p className="text-gray-400 text-sm mt-2">
              View and update your account information.
            </p>
          </div>

          {profile ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-[#071522] rounded-xl p-4">
                  <p className="text-gray-500 text-xs">Full Name</p>
                  <p className="font-semibold mt-2">
                    {profile.full_name || "Not set"}
                  </p>
                </div>

                <div className="bg-[#071522] rounded-xl p-4">
                  <p className="text-gray-500 text-xs">Username</p>
                  <p className="font-semibold mt-2">
                    {profile.username || "Not set"}
                  </p>
                </div>

                <div className="bg-[#071522] rounded-xl p-4">
                  <p className="text-gray-500 text-xs">Email Address</p>
                  <p className="font-semibold mt-2 break-all">{email}</p>
                </div>

                <div className="bg-[#071522] rounded-xl p-4">
                  <p className="text-gray-500 text-xs">Joined Date</p>
                  <p className="font-semibold mt-2">
                    {new Date(profile.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 pt-7">
                <h3 className="text-lg font-bold mb-5">Edit Profile</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-gray-400 text-sm block mb-2">
                      Full Name
                    </label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-[#071522] border border-white/10 rounded-xl p-4 outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="text-gray-400 text-sm block mb-2">
                      Username
                    </label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Your username"
                      className="w-full bg-[#071522] border border-white/10 rounded-xl p-4 outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="mt-5 bg-cyan-400 text-black font-bold px-7 py-3 rounded-xl hover:bg-cyan-300 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                {message && (
                  <p className="text-sm text-cyan-300 mt-4">{message}</p>
                )}
              </div>
            </>
          ) : (
            <p className="text-yellow-400">
              {profileError || "Profile information unavailable."}
            </p>
          )}
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/10 py-8 text-center">
          <h2 className="text-xl font-black tracking-widest text-cyan-400">
            MINEX
          </h2>
          <p className="text-gray-500 text-xs mt-3">
            © 2026 MINEX Platform. Demo Version.
          </p>
        </footer>
      </div>
    </main>
  );
}
