
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  role: string;
  created_at: string;
};

type EngineSettings = {
  mining_enabled: boolean;
  mining_rate: number;
  mining_duration_hours: number;
  updated_at: string;
};

type PointUser = {
  user_id: string;
  username: string | null;
  full_name: string | null;
  role: string;
  balance: number | string;
  updated_at: string | null;
};

type HistoryItem = {
  id: number;
  user_id: string;
  username: string | null;
  full_name: string | null;
  points: number | string;
  description: string;
  created_at: string;
};

type DemoWallet = {
  user_id: string;
  username: string | null;
  full_name: string | null;
  role: string;
  usdt_demo_balance: number | string;
  bdt_demo_balance: number | string;
  updated_at: string | null;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  reward: number;
  status: string;
};

type Submission = {
  submission_id: string;
  user_id: string;
  task_id: string;
  proof: string | null;
  status: string;
  submitted_at: string | null;
  username: string | null;
  full_name: string | null;
  task_title: string | null;
  reward: number | null;
};

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");

  const [users, setUsers] = useState<Profile[]>([]);
  const [userLoading, setUserLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);

  const [engine, setEngine] = useState<EngineSettings>({
    mining_enabled: false,
    mining_rate: 1,
    mining_duration_hours: 24,
    updated_at: ""
  });

  const [engineLoading, setEngineLoading] = useState(false);
  const [engineSaving, setEngineSaving] = useState(false);
  const [engineMessage, setEngineMessage] = useState("");

  const [pointsUsers, setPointsUsers] = useState<PointUser[]>([]);
  const [pointsLoading, setPointsLoading] = useState(false);
  const [pointsError, setPointsError] = useState("");
  const [pointsSearch, setPointsSearch] = useState("");

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const [wallets, setWallets] = useState<DemoWallet[]>([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletMessage, setWalletMessage] = useState("");
  const [walletSearch, setWalletSearch] = useState("");
  const [walletSaving, setWalletSaving] = useState<string | null>(null);

  const [walletInputs, setWalletInputs] = useState<
    Record<string, { usdt: string; bdt: string }>
  >({});

  // TASK STATES

  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskLoading, setTaskLoading] = useState(false);
  const [taskMessage, setTaskMessage] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskReward, setTaskReward] = useState("10");
  const [editingTask, setEditingTask] = useState<string | null>(null);

  // SUBMISSION REVIEW STATES

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [submissionFilter, setSubmissionFilter] = useState("pending");

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        window.location.href = "/auth";
        return;
      }

      setEmail(authData.user.email || "");

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (!error && data?.role === "admin") {
        setIsAdmin(true);

        await Promise.all([
          loadUsers(),
          loadEngine(),
          loadPoints(),
          loadHistory(),
          loadWallets(),
          loadTasks(),
          loadSubmissions()
        ]);
      }

      setLoading(false);
    }

    checkAdmin();
  }, []);

  async function loadUsers() {
    setUserLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase.rpc(
      "admin_list_profiles"
    );

    if (error) {
      setErrorMessage(error.message);
      setUsers([]);
    } else {
      setUsers((data || []) as Profile[]);
    }

    setUserLoading(false);
  }

  async function loadEngine() {
    setEngineLoading(true);
    setEngineMessage("");

    const { data, error } = await supabase.rpc(
      "admin_get_engine_settings"
    );

    if (error) {
      setEngineMessage(error.message);
    } else {
      const settings = Array.isArray(data) ? data[0] : data;

      if (settings) {
        setEngine({
          mining_enabled: settings.mining_enabled,
          mining_rate: Number(settings.mining_rate),
          mining_duration_hours: settings.mining_duration_hours,
          updated_at: settings.updated_at
        });
      }
    }

    setEngineLoading(false);
  }

  async function saveEngine() {
    if (
      !Number.isFinite(engine.mining_rate) ||
      engine.mining_rate < 0 ||
      !Number.isSafeInteger(engine.mining_duration_hours) ||
      engine.mining_duration_hours < 1
    ) {
      setEngineMessage("Enter valid engine settings.");
      return;
    }

    setEngineSaving(true);
    setEngineMessage("");

    const { error } = await supabase.rpc(
      "admin_update_engine_settings",
      {
        p_mining_enabled: engine.mining_enabled,
        p_mining_rate: engine.mining_rate,
        p_mining_duration_hours: engine.mining_duration_hours
      }
    );

    if (error) {
      setEngineMessage("Error: " + error.message);
    } else {
      setEngineMessage("Settings saved successfully!");
      await loadEngine();
    }

    setEngineSaving(false);
  }

  async function loadPoints() {
    setPointsLoading(true);
    setPointsError("");

    const { data, error } = await supabase.rpc(
      "admin_list_demo_points"
    );

    if (error) {
      setPointsError(error.message);
      setPointsUsers([]);
    } else {
      setPointsUsers((data || []) as PointUser[]);
    }

    setPointsLoading(false);
  }

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    const { data, error } = await supabase.rpc(
      "admin_list_demo_point_history"
    );

    if (error) {
      setHistoryError(error.message);
      setHistory([]);
    } else {
      setHistory((data || []) as HistoryItem[]);
    }

    setHistoryLoading(false);
  }

  async function loadWallets() {
    setWalletLoading(true);
    setWalletError("");
    setWalletMessage("");

    const { data, error } = await supabase.rpc(
      "admin_list_demo_wallet_balances"
    );

    if (error) {
      setWalletError(error.message);
      setWallets([]);
    } else {
      const rows = (data || []) as DemoWallet[];
      setWallets(rows);

      const inputs: Record<string, { usdt: string; bdt: string }> = {};

      rows.forEach((wallet) => {
        inputs[wallet.user_id] = {
          usdt: String(wallet.usdt_demo_balance ?? 0),
          bdt: String(wallet.bdt_demo_balance ?? 0)
        };
      });

      setWalletInputs(inputs);
    }

    setWalletLoading(false);
  }

  async function saveWallet(userId: string) {
    const values = walletInputs[userId];

    if (!values) return;

    const usdt = Number(values.usdt);
    const bdt = Number(values.bdt);

    if (
      !Number.isSafeInteger(usdt) ||
      !Number.isSafeInteger(bdt) ||
      usdt < 0 ||
      bdt < 0 ||
      usdt > 1000000000 ||
      bdt > 1000000000
    ) {
      setWalletMessage("Enter valid non-negative whole numbers.");
      return;
    }

    setWalletSaving(userId);
    setWalletMessage("");

    const { error } = await supabase.rpc(
      "admin_set_demo_wallet_balances",
      {
        p_user_id: userId,
        p_usdt: usdt,
        p_bdt: bdt
      }
    );

    if (error) {
      setWalletMessage("Error: " + error.message);
    } else {
      setWalletMessage("Demo balances saved successfully.");
      await loadWallets();
    }

    setWalletSaving(null);
  }

  // TASK FUNCTIONS

  async function loadTasks() {
    setTaskLoading(true);
    setTaskMessage("");

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setTaskMessage("Error: " + error.message);
      setTasks([]);
    } else {
      setTasks((data || []) as Task[]);
    }

    setTaskLoading(false);
  }

  async function saveTask() {
    const title = taskTitle.trim();
    const reward = Number(taskReward);

    if (!title) {
      setTaskMessage("Task title is required.");
      return;
    }

    if (
      !Number.isSafeInteger(reward) ||
      reward < 0 ||
      reward > 1000000
    ) {
      setTaskMessage("Enter valid demo points.");
      return;
    }

    setTaskLoading(true);
    setTaskMessage("");

    const taskData = {
      title,
      description: taskDescription.trim() || null,
      reward,
      status: "active"
    };

    const result = editingTask
      ? await supabase
          .from("tasks")
          .update(taskData)
          .eq("id", editingTask)
      : await supabase
          .from("tasks")
          .insert(taskData);

    if (result.error) {
      setTaskMessage("Error: " + result.error.message);
    } else {
      setTaskMessage(
        editingTask
          ? "Task updated successfully!"
          : "Task created successfully!"
      );

      setTaskTitle("");
      setTaskDescription("");
      setTaskReward("10");
      setEditingTask(null);

      await loadTasks();
    }

    setTaskLoading(false);
  }

  async function deleteTask(id: string) {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    setTaskLoading(true);

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) {
      setTaskMessage("Error: " + error.message);
    } else {
      setTaskMessage("Task deleted successfully!");
      await loadTasks();
    }

    setTaskLoading(false);
  }

  async function toggleTask(task: Task) {
    setTaskLoading(true);

    const newStatus =
      task.status === "active" ? "inactive" : "active";

    const { error } = await supabase
      .from("tasks")
      .update({ status: newStatus })
      .eq("id", task.id);

    if (error) {
      setTaskMessage("Error: " + error.message);
    } else {
      setTaskMessage("Task status updated!");
      await loadTasks();
    }

    setTaskLoading(false);
  }

  function editTask(task: Task) {
    setEditingTask(task.id);
    setTaskTitle(task.title);
    setTaskDescription(task.description || "");
    setTaskReward(String(task.reward));
  }

  // SUBMISSION REVIEW FUNCTIONS

  async function loadSubmissions() {
    setSubmissionLoading(true);
    setSubmissionMessage("");

    const { data, error } = await supabase.rpc(
      "admin_list_task_submissions"
    );

    if (error) {
      setSubmissionMessage("Error: " + error.message);
      setSubmissions([]);
    } else {
      setSubmissions((data || []) as Submission[]);
    }

    setSubmissionLoading(false);
  }

  async function reviewSubmission(
    submissionId: string,
    decision: "approved" | "rejected"
  ) {
    const action = decision === "approved" ? "Approve" : "Reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this submission?`
      )
    ) {
      return;
    }

    setSubmissionLoading(true);
    setSubmissionMessage("");

    const { error } = await supabase.rpc(
      "admin_review_task_submission",
      {
        p_submission_id: submissionId,
        p_decision: decision
      }
    );

    if (error) {
      setSubmissionMessage("Error: " + error.message);
    } else {
      await loadSubmissions();
      await loadPoints();
      await loadHistory();

      setSubmissionMessage(
        `Submission ${decision} successfully!`
      );
    }

    setSubmissionLoading(false);
  }

  // FILTERED DATA

  const totalPoints = pointsUsers.reduce(
    (total, user) => total + Number(user.balance || 0),
    0
  );

  const filteredUsers = users.filter((user) =>
    `${user.username || ""} ${user.full_name || ""} ${user.role || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredPointsUsers = pointsUsers.filter((user) =>
    `${user.username || ""} ${user.full_name || ""}`
      .toLowerCase()
      .includes(pointsSearch.toLowerCase())
  );

  const filteredHistory = history.filter((item) =>
    `${item.username || ""} ${item.full_name || ""} ${item.description || ""}`
      .toLowerCase()
      .includes(historySearch.toLowerCase())
  );

  const filteredWallets = wallets.filter((wallet) =>
    `${wallet.username || ""} ${wallet.full_name || ""} ${wallet.user_id}`
      .toLowerCase()
      .includes(walletSearch.toLowerCase())
  );

  const filteredSubmissions = submissions.filter((item) =>
    submissionFilter === "all"
      ? true
      : item.status === submissionFilter
  );

  // LOADING SCREEN

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        Checking Admin Access...
      </main>
    );
  }

  // ACCESS DENIED

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-6">
        <div className="bg-gray-900 p-8 rounded-2xl text-center">
          <h1 className="text-3xl font-bold text-red-400">
            Access Denied
          </h1>

          <p className="text-gray-300 mt-4">
            You are not an authorized admin.
          </p>

          <p className="text-gray-400 mt-2">{email}</p>

          <a href="/" className="text-cyan-400 block mt-5">
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  // ADMIN DASHBOARD

  return (
    <main className="min-h-screen bg-gray-950 text-white p-6">
      <div className="max-w-6xl mx-auto">

        <h1 className="text-4xl font-bold text-cyan-400">
          MINEX ADMIN
        </h1>

        <p className="text-green-400 mt-4">
          ● Admin Access Granted
        </p>

        <p className="text-gray-300 mt-3">
          Welcome, {email}
        </p>

        {/* DASHBOARD CARDS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <p className="text-gray-400">
              Total Registered Users
            </p>

            <h2 className="text-3xl font-bold text-cyan-400 mt-2">
              {users.length}
            </h2>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <p className="text-gray-400">
              Admin Account
            </p>

            <h2 className="text-lg font-bold text-green-400 mt-2">
              {email}
            </h2>
          </div>

        </div>

        {/* TASK MANAGEMENT */}

        <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 mt-8">

          <h2 className="text-2xl font-bold text-cyan-400">
            Task Management
          </h2>

          <p className="text-gray-400 text-sm mt-2">
            Create and manage experimental demo tasks.
          </p>

          <div className="mt-6 space-y-4">

            <input
              type="text"
              placeholder="Task Title"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700"
            />

            <textarea
              placeholder="Task Description"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700"
              rows={4}
            />

            <input
              type="number"
              min="0"
              step="1"
              placeholder="Demo Reward Points"
              value={taskReward}
              onChange={(e) => setTaskReward(e.target.value)}
              className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700"
            />

            <div className="flex flex-wrap gap-3">

              <button
                onClick={saveTask}
                disabled={taskLoading}
                className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-6 py-3 rounded-lg"
              >
                {taskLoading
                  ? "Saving..."
                  : editingTask
                  ? "Update Task"
                  : "Create Task"}
              </button>

              {editingTask && (
                <button
                  onClick={() => {
                    setEditingTask(null);
                    setTaskTitle("");
                    setTaskDescription("");
                    setTaskReward("10");
                  }}
                  className="bg-gray-700 px-6 py-3 rounded-lg"
                >
                  Cancel Edit
                </button>
              )}

              <button
                onClick={loadTasks}
                disabled={taskLoading}
                className="bg-gray-700 px-6 py-3 rounded-lg"
              >
                Refresh Tasks
              </button>

            </div>

            {taskMessage && (
              <p className="text-cyan-300 mt-3">
                {taskMessage}
              </p>
            )}

          </div>

          <div className="mt-8 space-y-4">

            <h3 className="text-xl font-bold">
              All Tasks ({tasks.length})
            </h3>

            {taskLoading ? (
              <p className="text-gray-400">
                Loading tasks...
              </p>
            ) : tasks.length === 0 ? (
              <p className="text-gray-400">
                No tasks created yet.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-gray-800 border border-gray-700 rounded-xl p-5"
                >
                  <h3 className="text-lg font-bold text-cyan-400">
                    {task.title}
                  </h3>

                  <p className="text-gray-300 mt-2">
                    {task.description || "No description"}
                  </p>

                  <p className="text-yellow-400 mt-3">
                    {task.reward} Demo Points
                  </p>

                  <p className="text-sm mt-2">
                    Status:{" "}
                    <span
                      className={
                        task.status === "active"
                          ? "text-green-400"
                          : "text-red-400"
                      }
                    >
                      {task.status}
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-3 mt-5">

                    <button
                      onClick={() => editTask(task)}
                      className="bg-blue-600 px-4 py-2 rounded-lg"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => toggleTask(task)}
                      disabled={taskLoading}
                      className="bg-yellow-600 px-4 py-2 rounded-lg"
                    >
                      {task.status === "active"
                        ? "Disable"
                        : "Enable"}
                    </button>

                    <button
                      onClick={() => deleteTask(task.id)}
                      disabled={taskLoading}
                      className="bg-red-600 px-4 py-2 rounded-lg"
                    >
                      Delete
                    </button>

                  </div>
                </div>
              ))
            )}

          </div>

          <p className="text-yellow-400 text-sm mt-6">
            Demo tasks and demo points only. No cash value.
          </p>

        </div>

        {/* TASK SUBMISSION REVIEW */}

        <div className="bg-gray-900 border border-yellow-700 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <div>
              <h2 className="text-2xl font-bold text-yellow-400">
                Task Submissions Review
              </h2>

              <p className="text-gray-400 text-sm mt-2">
                Review user demo task submissions.
              </p>
            </div>

            <button
              onClick={loadSubmissions}
              disabled={submissionLoading}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-5 py-2 rounded-lg"
            >
              {submissionLoading
                ? "Loading..."
                : "Refresh Submissions"}
            </button>

          </div>

          <div className="mt-6">

            <label className="text-gray-400 block mb-2">
              Filter Submissions
            </label>

            <select
              value={submissionFilter}
              onChange={(e) => setSubmissionFilter(e.target.value)}
              className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All Submissions</option>
            </select>

          </div>

          {submissionMessage && (
            <p className="text-cyan-300 mt-4 break-words">
              {submissionMessage}
            </p>
          )}

          {submissionLoading ? (
            <p className="text-gray-400 mt-6">
              Loading submissions...
            </p>
          ) : (
            <div className="space-y-4 mt-6">

              {filteredSubmissions.map((item) => (
                <div
                  key={item.submission_id}
                  className="bg-gray-800 border border-gray-700 rounded-xl p-5"
                >

                  <div className="flex flex-wrap justify-between gap-3">

                    <div>
                      <h3 className="text-lg font-bold text-cyan-400">
                        {item.task_title || "Unknown Task"}
                      </h3>

                      <p className="text-gray-300 mt-2">
                        User: {item.username || item.full_name || "Unknown User"}
                      </p>

                      {item.full_name && (
                        <p className="text-gray-400 text-sm mt-1">
                          Full Name: {item.full_name}
                        </p>
                      )}

                      <p className="text-yellow-400 mt-2">
                        Reward: {Number(item.reward || 0)} Demo Points
                      </p>
                    </div>

                    <span
                      className={
                        item.status === "approved"
                          ? "text-green-400 font-bold"
                          : item.status === "rejected"
                          ? "text-red-400 font-bold"
                          : "text-yellow-400 font-bold"
                      }
                    >
                      {item.status.toUpperCase()}
                    </span>

                  </div>

                  <div className="mt-4">
                    <p className="text-gray-400 text-sm">
                      Submission Proof:
                    </p>

                    <p className="text-white mt-2 break-all">
                      {item.proof || "No proof provided"}
                    </p>
                  </div>

                  <p className="text-gray-500 text-sm mt-4">
                    Submitted:{" "}
                    {item.submitted_at
                      ? new Date(item.submitted_at).toLocaleString()
                      : "Unknown"}
                  </p>

                  <p className="text-gray-500 text-xs mt-2 break-all">
                    Submission ID: {item.submission_id}
                  </p>

                  {item.status === "pending" && (
                    <div className="flex flex-wrap gap-3 mt-5">

                      <button
                        onClick={() =>
                          reviewSubmission(
                            item.submission_id,
                            "approved"
                          )
                        }
                        disabled={submissionLoading}
                        className="bg-green-600 hover:bg-green-700 disabled:opacity-50 px-5 py-2 rounded-lg font-bold"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() =>
                          reviewSubmission(
                            item.submission_id,
                            "rejected"
                          )
                        }
                        disabled={submissionLoading}
                        className="bg-red-600 hover:bg-red-700 disabled:opacity-50 px-5 py-2 rounded-lg font-bold"
                      >
                        Reject
                      </button>

                    </div>
                  )}

                </div>
              ))}

              {filteredSubmissions.length === 0 && (
                <p className="text-center text-gray-400 py-8">
                  No submissions found.
                </p>
              )}

            </div>
          )}

          <p className="text-yellow-400 text-sm mt-6">
            All rewards are demo points only. No cash value.
          </p>

        </div>

        {/* ENGINE CONTROL */}

        <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <h2 className="text-2xl font-bold text-cyan-400">
              MINEX Engine Control
            </h2>

            <span
              className={
                engine.mining_enabled
                  ? "text-green-400 font-bold"
                  : "text-red-400 font-bold"
              }
            >
              ● {engine.mining_enabled ? "ENGINE ON" : "ENGINE OFF"}
            </span>

          </div>

          {engineLoading ? (
            <p className="text-gray-400 mt-6">
              Loading settings...
            </p>
          ) : (
            <>

              <div className="mt-6">
                <label className="flex items-center gap-3 cursor-pointer">

                  <input
                    type="checkbox"
                    checked={engine.mining_enabled}
                    onChange={(e) =>
                      setEngine({
                        ...engine,
                        mining_enabled: e.target.checked
                      })
                    }
                    className="w-5 h-5 accent-cyan-500"
                  />

                  <span className="font-semibold">
                    Enable MINEX Engine
                  </span>

                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">

                <div>
                  <label className="text-gray-400 block mb-2">
                    Points Rate
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={engine.mining_rate}
                    onChange={(e) =>
                      setEngine({
                        ...engine,
                        mining_rate: Number(e.target.value)
                      })
                    }
                    className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700 outline-none"
                  />
                </div>

                <div>
                  <label className="text-gray-400 block mb-2">
                    Engine Duration (Hours)
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={engine.mining_duration_hours}
                    onChange={(e) =>
                      setEngine({
                        ...engine,
                        mining_duration_hours: Number(e.target.value)
                      })
                    }
                    className="w-full p-3 rounded-lg bg-gray-800 border border-gray-700 outline-none"
                  />
                </div>

              </div>

              <button
                onClick={saveEngine}
                disabled={
                  engineSaving ||
                  engine.mining_rate < 0 ||
                  engine.mining_duration_hours < 1
                }
                className="mt-6 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-6 py-3 rounded-lg"
              >
                {engineSaving
                  ? "Saving..."
                  : "Save Engine Settings"}
              </button>

              {engineMessage && (
                <p className="mt-4 text-sm text-cyan-300">
                  {engineMessage}
                </p>
              )}

              {engine.updated_at && (
                <p className="text-gray-500 text-sm mt-4">
                  Last Updated:{" "}
                  {new Date(engine.updated_at).toLocaleString()}
                </p>
              )}

              <p className="text-gray-500 text-sm mt-5">
                Engine controls are for demo simulation only.
              </p>

            </>
          )}

        </div>

        {/* DEMO WALLET MANAGEMENT */}

        <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <div>
              <h2 className="text-2xl font-bold text-cyan-400">
                Demo Wallet Management
              </h2>

              <p className="text-gray-400 text-sm mt-2">
                Manage separate experimental balances for each account.
              </p>
            </div>

            <button
              onClick={loadWallets}
              disabled={walletLoading}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-5 py-2 rounded-lg"
            >
              {walletLoading ? "Loading..." : "Refresh Wallets"}
            </button>

          </div>

          <input
            type="text"
            placeholder="Search username, name or User ID..."
            value={walletSearch}
            onChange={(e) => setWalletSearch(e.target.value)}
            className="w-full mt-6 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white outline-none"
          />

          {walletError && (
            <p className="text-red-400 mt-5">
              Wallet Error: {walletError}
            </p>
          )}

          {walletMessage && (
            <p className="text-cyan-300 mt-5">
              {walletMessage}
            </p>
          )}

          {walletLoading ? (
            <p className="text-gray-400 mt-6">
              Loading demo wallets...
            </p>
          ) : (
            <div className="space-y-5 mt-6">

              {filteredWallets.map((wallet) => {
                const inputs = walletInputs[wallet.user_id] || {
                  usdt: "0",
                  bdt: "0"
                };

                return (
                  <div
                    key={wallet.user_id}
                    className="bg-gray-800 border border-gray-700 rounded-xl p-5"
                  >

                    <div className="mb-5">

                      <h3 className="font-bold text-lg text-white">
                        {wallet.username || wallet.full_name || "Unnamed User"}
                      </h3>

                      <p className="text-gray-400 text-sm mt-1">
                        {wallet.full_name || "Name not set"} · {wallet.role}
                      </p>

                      <p className="text-gray-500 text-xs mt-2 break-all">
                        ID: {wallet.user_id}
                      </p>

                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">

                      <div>
                        <label className="text-green-400 block mb-2">
                          USDT Demo Balance
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={inputs.usdt}
                          onChange={(e) =>
                            setWalletInputs((prev) => ({
                              ...prev,
                              [wallet.user_id]: {
                                ...inputs,
                                usdt: e.target.value
                              }
                            }))
                          }
                          className="w-full p-3 rounded-lg bg-gray-900 border border-gray-600 outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-cyan-400 block mb-2">
                          BDT Demo Balance
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={inputs.bdt}
                          onChange={(e) =>
                            setWalletInputs((prev) => ({
                              ...prev,
                              [wallet.user_id]: {
                                ...inputs,
                                bdt: e.target.value
                              }
                            }))
                          }
                          className="w-full p-3 rounded-lg bg-gray-900 border border-gray-600 outline-none"
                        />
                      </div>

                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-5">

                      <button
                        onClick={() => saveWallet(wallet.user_id)}
                        disabled={walletSaving === wallet.user_id}
                        className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-6 py-3 rounded-lg"
                      >
                        {walletSaving === wallet.user_id
                          ? "Saving..."
                          : "Save Demo Balances"}
                      </button>

                      <span className="text-gray-500 text-xs">
                        Current:{" "}
                        {Number(wallet.usdt_demo_balance).toLocaleString()}{" "}
                        USDT Demo ·{" "}
                        {Number(wallet.bdt_demo_balance).toLocaleString()}{" "}
                        BDT Demo
                      </span>

                    </div>

                  </div>
                );
              })}

              {filteredWallets.length === 0 && !walletError && (
                <p className="text-center text-gray-400 py-8">
                  No wallet records found.
                </p>
              )}

            </div>
          )}

          <p className="text-yellow-400 text-sm mt-6">
            Demo balances only. They have no cash value and cannot be deposited, withdrawn, or redeemed.
          </p>

        </div>

        {/* POINTS OVERVIEW */}

        <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <h2 className="text-2xl font-bold text-cyan-400">
              MINEX Points Overview
            </h2>

            <button
              onClick={loadPoints}
              disabled={pointsLoading}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-5 py-2 rounded-lg"
            >
              {pointsLoading ? "Loading..." : "Refresh Points"}
            </button>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

            <div className="bg-gray-800 rounded-xl p-5">
              <p className="text-gray-400">
                Total Demo Points
              </p>

              <h3 className="text-3xl font-bold text-cyan-400 mt-2">
                {totalPoints.toLocaleString()}
              </h3>
            </div>

            <div className="bg-gray-800 rounded-xl p-5">
              <p className="text-gray-400">
                Accounts with Points Data
              </p>

              <h3 className="text-3xl font-bold text-green-400 mt-2">
                {pointsUsers.length}
              </h3>
            </div>

          </div>

          <input
            type="text"
            placeholder="Search points by username or name..."
            value={pointsSearch}
            onChange={(e) => setPointsSearch(e.target.value)}
            className="w-full mt-6 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white outline-none"
          />

          {pointsError && (
            <p className="text-red-400 mt-5">
              Points Error: {pointsError}
            </p>
          )}

          {pointsLoading ? (
            <p className="text-gray-400 mt-6">
              Loading points...
            </p>
          ) : (
            <div className="overflow-x-auto mt-6">

              <table className="w-full text-left min-w-[650px]">

                <thead>
                  <tr className="border-b border-gray-700 text-cyan-400">
                    <th className="p-3">Username</th>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Demo Points</th>
                    <th className="p-3">Updated</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredPointsUsers.map((user) => (
                    <tr
                      key={user.user_id}
                      className="border-b border-gray-800"
                    >
                      <td className="p-3">
                        {user.username || "Not set"}
                      </td>

                      <td className="p-3">
                        {user.full_name || "Not set"}
                      </td>

                      <td className="p-3">
                        {user.role}
                      </td>

                      <td className="p-3 text-cyan-400 font-bold">
                        {Number(user.balance || 0).toLocaleString()}
                      </td>

                      <td className="p-3 text-gray-400">
                        {user.updated_at
                          ? new Date(user.updated_at).toLocaleDateString()
                          : "Not updated"}
                      </td>
                    </tr>
                  ))}

                  {filteredPointsUsers.length === 0 && !pointsError && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-6 text-center text-gray-400"
                      >
                        No points records found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>
          )}

          <p className="text-gray-500 text-sm mt-5">
            Experimental points only. No cash value.
          </p>

        </div>

        {/* POINTS HISTORY */}

        <div className="bg-gray-900 border border-cyan-800 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <h2 className="text-2xl font-bold text-cyan-400">
              Points History
            </h2>

            <button
              onClick={loadHistory}
              disabled={historyLoading}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-5 py-2 rounded-lg"
            >
              {historyLoading ? "Loading..." : "Refresh History"}
            </button>

          </div>

          <input
            type="text"
            placeholder="Search username, name or description..."
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            className="w-full mt-6 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white outline-none"
          />

          {historyError && (
            <p className="text-red-400 mt-5">
              History Error: {historyError}
            </p>
          )}

          {historyLoading ? (
            <p className="text-gray-400 mt-6">
              Loading history...
            </p>
          ) : (
            <div className="overflow-x-auto mt-6">

              <table className="w-full text-left min-w-[750px]">

                <thead>
                  <tr className="border-b border-gray-700 text-cyan-400">
                    <th className="p-3">Username</th>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">Points Change</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Date & Time</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredHistory.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-800"
                    >
                      <td className="p-3">
                        {item.username || "Not set"}
                      </td>

                      <td className="p-3">
                        {item.full_name || "Not set"}
                      </td>

                      <td
                        className={
                          Number(item.points) >= 0
                            ? "p-3 text-green-400 font-bold"
                            : "p-3 text-red-400 font-bold"
                        }
                      >
                        {Number(item.points) > 0 ? "+" : ""}
                        {Number(item.points).toLocaleString()}
                      </td>

                      <td className="p-3">
                        {item.description}
                      </td>

                      <td className="p-3 text-gray-400">
                        {new Date(item.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}

                  {filteredHistory.length === 0 && !historyError && (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-6 text-center text-gray-400"
                      >
                        No history records found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>
          )}

          <p className="text-gray-500 text-sm mt-5">
            Experimental point history only.
          </p>

        </div>

        {/* USER MANAGEMENT */}

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mt-8">

          <div className="flex flex-wrap justify-between items-center gap-4">

            <h2 className="text-2xl font-bold">
              User Management
            </h2>

            <button
              onClick={loadUsers}
              disabled={userLoading}
              className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-5 py-2 rounded-lg"
            >
              {userLoading ? "Loading..." : "Refresh Users"}
            </button>

          </div>

          <input
            type="text"
            placeholder="Search username, name or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full mt-6 p-3 rounded-lg bg-gray-800 border border-gray-700 text-white outline-none"
          />

          {errorMessage && (
            <p className="text-red-400 mt-5">
              Error: {errorMessage}
            </p>
          )}

          {userLoading ? (
            <p className="text-gray-400 mt-6">
              Loading users...
            </p>
          ) : (
            <div className="overflow-x-auto mt-6">

              <table className="w-full text-left min-w-[650px]">

                <thead>
                  <tr className="border-b border-gray-700 text-cyan-400">
                    <th className="p-3">Username</th>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Registered</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-gray-800"
                    >
                      <td className="p-3">
                        <button
                          onClick={() => setSelectedUser(user)}
                          className="text-cyan-400 hover:underline"
                        >
                          {user.username || "View User"}
                        </button>
                      </td>

                      <td className="p-3">
                        {user.full_name || "Not set"}
                      </td>

                      <td className="p-3">
                        <span
                          className={
                            user.role === "admin"
                              ? "text-green-400"
                              : "text-gray-300"
                          }
                        >
                          {user.role}
                        </span>
                      </td>

                      <td className="p-3 text-gray-400">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}

                  {filteredUsers.length === 0 && !errorMessage && (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-6 text-center text-gray-400"
                      >
                        No users found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>

        {/* USER DETAILS */}

        {selectedUser && (
          <div className="bg-gray-900 border border-cyan-700 rounded-2xl p-6 mt-8">

            <div className="flex justify-between items-center gap-3">

              <h2 className="text-2xl font-bold text-cyan-400">
                User Details
              </h2>

              <button
                onClick={() => setSelectedUser(null)}
                className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg"
              >
                Close
              </button>

            </div>

            <div className="mt-6 space-y-4">

              <div>
                <p className="text-gray-400">Username</p>
                <p className="font-semibold">
                  {selectedUser.username || "Not set"}
                </p>
              </div>

              <div>
                <p className="text-gray-400">Full Name</p>
                <p className="font-semibold">
                  {selectedUser.full_name || "Not set"}
                </p>
              </div>

              <div>
                <p className="text-gray-400">User ID</p>
                <p className="text-sm break-all">
                  {selectedUser.id}
                </p>
              </div>

              <div>
                <p className="text-gray-400">Account Role</p>
                <p className="font-semibold text-green-400">
                  {selectedUser.role}
                </p>
              </div>

              <div>
                <p className="text-gray-400">Registration Date</p>
                <p className="font-semibold">
                  {new Date(selectedUser.created_at).toLocaleString()}
                </p>
              </div>

            </div>

          </div>
        )}

      </div>
    </main>
  );
}
