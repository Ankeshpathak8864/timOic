"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Calendar as CalendarIcon,
    RefreshCw,
    Filter,
    ClipboardList,
    UserPlus,
    CheckCircle2,
    XCircle,
    Clock,
    Send,
    AlertTriangle,
    Download,
    Printer,
} from "lucide-react";

// ── helpers ──────────────────────────────────────────────────────────

function pad(n: number) {
    return n.toString().padStart(2, "0");
}

function startOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
}

function addDays(date: Date, n: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}

function formatDDMMYYYY(d: Date) {
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatDateNice(dateStr: string) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function timeAgo(dateStr: string) {
    const now = new Date();
    const then = new Date(dateStr);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDateNice(dateStr.split("T")[0]);
}

// ── Types ────────────────────────────────────────────────────────────

type TaskStatus = "pending" | "submitted" | "approved" | "rejected";
type FilterStatus = "all" | TaskStatus;

type TeamTab = "attendance" | "assignments";

interface TimeEntry {
    hour: number;
    duration: number;
    description: string;
}

interface TaskRow {
    id: number;
    user_id: string;
    task_title: string;
    assigned_to: string | null;
    project_info: string | null;
    work_date: string;
    start_time: string;
    end_time: string;
    status: TaskStatus;
    created_at: string;
    time_entries: TimeEntry[] | null;
}

interface TeamReportsViewProps {
    initialTab?: TeamTab;
}

// ── Status config ────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
    TaskStatus,
    { label: string; bg: string; text: string; dot: string; border: string }
> = {
    pending: {
        label: "Pending",
        bg: "bg-amber-50",
        text: "text-amber-700",
        dot: "bg-amber-400",
        border: "border-amber-200",
    },
    submitted: {
        label: "Submitted",
        bg: "bg-blue-50",
        text: "text-blue-700",
        dot: "bg-blue-400",
        border: "border-blue-200",
    },
    approved: {
        label: "Approved",
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        dot: "bg-emerald-400",
        border: "border-emerald-200",
    },
    rejected: {
        label: "Rejected",
        bg: "bg-red-50",
        text: "text-red-700",
        dot: "bg-red-400",
        border: "border-red-200",
    },
};

// ── Attendance Tab ───────────────────────────────────────────────────

function AttendanceTab() {
    return (
        <div>
            {/* Upgrade banner */}
            <div className="bg-[#e0f2fe] rounded px-4 py-2.5 mb-5 flex items-center gap-3">
                <span className="text-sm text-[#0284c7] font-medium">STANDARD feature</span>
                <button className="px-3 py-1 text-xs font-bold text-white bg-[#f59e0b] rounded hover:bg-[#d97706]">
                    Upgrade
                </button>
            </div>

            {/* Filter bar */}
            <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-3 mb-5">
                <div className="flex items-center gap-4 flex-wrap">
                    <span className="text-sm text-gray-400 font-medium">FILTER</span>
                    {["Team", "Start", "End", "Break", "Work", "Capacity", "Overtime", "Time off"].map((f) => (
                        <button
                            key={f}
                            className="text-sm text-[#03a9f4] font-medium flex items-center gap-1 hover:text-blue-700"
                        >
                            {f} <ChevronDown className="w-3 h-3" />
                        </button>
                    ))}
                </div>
                <button className="px-5 py-2 text-xs font-bold text-white bg-[#7c3aed] rounded hover:bg-[#6d28d9] tracking-wider">
                    APPLY FILTER
                </button>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between bg-[#f0f7ff] px-4 py-2 border-b border-gray-200">
                    <span className="text-sm text-gray-500">Attendance</span>
                    <button className="text-sm text-gray-500 flex items-center gap-1 hover:text-gray-700">
                        Export <ChevronDown className="w-3 h-3" />
                    </button>
                </div>
                <div className="grid grid-cols-8 px-4 py-2.5 border-b border-gray-200 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1">USER ↕</div>
                    <div className="flex items-center gap-1">DATE ↕</div>
                    <div className="flex items-center gap-1">START ↕</div>
                    <div className="flex items-center gap-1">END ↕</div>
                    <div className="flex items-center gap-1">BREAK ↕</div>
                    <div className="flex items-center gap-1">WORK ↕</div>
                    <div className="flex items-center gap-1">CAPACITY ↕</div>
                    <div className="flex items-center gap-1">
                        <span>OVERTIME ↕</span>
                        <span className="ml-auto">TIME OFF ↕</span>
                    </div>
                </div>
                <div className="px-4 py-20 text-center text-gray-400 text-sm">
                    No attendance data for this period. Track time to see attendance records here.
                </div>
            </div>
        </div>
    );
}

// ── Assignments Tab (Live from Supabase – Enhanced Report) ───────────

function CompletionRing({ percent, size = 120, strokeWidth = 10 }: { percent: number; size?: number; strokeWidth?: number }) {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const filled = (percent / 100) * circumference;
    const gap = circumference - filled;
    const color = percent >= 75 ? "#10b981" : percent >= 40 ? "#f59e0b" : "#ef4444";

    return (
        <svg width={size} height={size} className="transform -rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={strokeWidth} />
            <circle
                cx={size / 2} cy={size / 2} r={radius} fill="none"
                stroke={color} strokeWidth={strokeWidth}
                strokeDasharray={`${filled} ${gap}`}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
            />
            <text
                x={size / 2} y={size / 2}
                textAnchor="middle" dominantBaseline="central"
                className="fill-gray-800 text-lg font-bold"
                transform={`rotate(90 ${size / 2} ${size / 2})`}
                fontSize="18"
                fontWeight="700"
            >
                {Math.round(percent)}%
            </text>
        </svg>
    );
}

function MemberBar({ name, total, approved, pending, submitted, rejected }: {
    name: string; total: number; approved: number; pending: number; submitted: number; rejected: number;
}) {
    const pct = total > 0 ? (approved / total) * 100 : 0;
    const initial = (name || "?")[0].toUpperCase();

    return (
        <div className="flex items-center gap-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
                {initial}
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-gray-800 truncate">{name || "Unassigned"}</span>
                    <span className="text-xs font-medium text-gray-500">{approved}/{total} done</span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                            width: `${pct}%`,
                            background: pct >= 75 ? "linear-gradient(90deg, #10b981, #34d399)" : pct >= 40 ? "linear-gradient(90deg, #f59e0b, #fbbf24)" : "linear-gradient(90deg, #ef4444, #f87171)",
                        }}
                    />
                </div>
                {/* Micro stats */}
                <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[10px] text-amber-600 font-medium">{pending} pending</span>
                    <span className="text-[10px] text-blue-600 font-medium">{submitted} submitted</span>
                    <span className="text-[10px] text-emerald-600 font-medium">{approved} approved</span>
                    <span className="text-[10px] text-red-600 font-medium">{rejected} rejected</span>
                </div>
            </div>
        </div>
    );
}

function AssignmentsTab({ weekStart, weekEnd }: { weekStart?: Date; weekEnd?: Date }) {
    const [allTasks, setAllTasks] = useState<TaskRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");

    const loadTasks = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from("tasks")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Error loading tasks for report:", error);
        } else {
            setAllTasks((data || []) as TaskRow[]);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        loadTasks();
    }, [loadTasks]);

    // ── Date-filtered tasks ──────────────────────────
    const tasks = useMemo(() => {
        if (!weekStart || !weekEnd) return allTasks;
        const startStr = `${weekStart.getFullYear()}-${pad(weekStart.getMonth() + 1)}-${pad(weekStart.getDate())}`;
        const endStr = `${weekEnd.getFullYear()}-${pad(weekEnd.getMonth() + 1)}-${pad(weekEnd.getDate())}`;
        return allTasks.filter((t) => {
            if (!t.work_date) return true;
            return t.work_date >= startStr && t.work_date <= endStr;
        });
    }, [allTasks, weekStart, weekEnd]);

    // ── Status-filtered tasks ────────────────────────
    const filteredTasks = useMemo(() => {
        if (filterStatus === "all") return tasks;
        return tasks.filter((t) => t.status === filterStatus);
    }, [tasks, filterStatus]);

    // ── Status counts ────────────────────────────────
    const counts = useMemo(() => {
        const c = { all: tasks.length, pending: 0, submitted: 0, approved: 0, rejected: 0 };
        tasks.forEach((t) => {
            if (c[t.status as keyof typeof c] !== undefined) {
                (c as Record<string, number>)[t.status]++;
            }
        });
        return c;
    }, [tasks]);

    // ── Completion rate ──────────────────────────────
    const completionPct = tasks.length > 0 ? (counts.approved / tasks.length) * 100 : 0;

    // ── Per-member breakdown ─────────────────────────
    const memberBreakdown = useMemo(() => {
        const map: Record<string, { total: number; pending: number; submitted: number; approved: number; rejected: number }> = {};
        tasks.forEach((t) => {
            const key = t.assigned_to || "Unassigned";
            if (!map[key]) map[key] = { total: 0, pending: 0, submitted: 0, approved: 0, rejected: 0 };
            map[key].total++;
            if (map[key][t.status as keyof typeof map[typeof key]] !== undefined) {
                (map[key] as Record<string, number>)[t.status]++;
            }
        });
        return Object.entries(map)
            .map(([name, data]) => ({ name, ...data }))
            .sort((a, b) => b.total - a.total);
    }, [tasks]);

    // ── Per-project breakdown ────────────────────────
    const projectBreakdown = useMemo(() => {
        const map: Record<string, { total: number; approved: number }> = {};
        tasks.forEach((t) => {
            const key = t.project_info || "Unassigned";
            if (!map[key]) map[key] = { total: 0, approved: 0 };
            map[key].total++;
            if (t.status === "approved") map[key].approved++;
        });
        return Object.entries(map)
            .map(([project, data]) => ({ project, ...data, pct: data.total > 0 ? (data.approved / data.total) * 100 : 0 }))
            .sort((a, b) => b.total - a.total);
    }, [tasks]);

    // ── CSV Export ────────────────────────────────────
    const exportCSV = () => {
        const header = "Task ID,Title,Assigned To,Project,Date,Status,Created\n";
        const rows = filteredTasks.map((t) =>
            `TSK-${String(t.id).padStart(3, "0")},"${t.task_title}","${t.assigned_to || ""}","${t.project_info || "Unassigned"}","${t.work_date || ""}","${t.status}","${t.created_at || ""}"`
        ).join("\n");
        const blob = new Blob([header + rows], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `assignment-report-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // ── Excel export ──────────────────────────────────
    const exportExcel = () => {
        const header = "Task ID\tTitle\tAssigned To\tProject\tDate\tStatus\tCreated\n";
        const rows = filteredTasks.map((t) =>
            `TSK-${String(t.id).padStart(3, "0")}\t${t.task_title}\t${t.assigned_to || ""}\t${t.project_info || "Unassigned"}\t${t.work_date || ""}\t${t.status}\t${t.created_at || ""}`
        ).join("\n");
        const blob = new Blob([header + rows], { type: "application/vnd.ms-excel" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = `assignment-report-${new Date().toISOString().split("T")[0]}.xls`; a.click();
        URL.revokeObjectURL(url);
    };

    // ── Overdue tasks (pending where work_date < today) ──
    const todayStr = useMemo(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }, []);
    const overdueTasks = useMemo(() => tasks.filter((t) => t.status === "pending" && t.work_date && t.work_date < todayStr), [tasks, todayStr]);

    // ── Unlogged tasks (no time_entries AND start_time & end_time = 00:00:00) ──
    const unloggedTasks = useMemo(() => tasks.filter((t) => {
        // If time_entries has entries, it's logged
        if (t.time_entries && Array.isArray(t.time_entries) && t.time_entries.length > 0) return false;
        const noStart = !t.start_time || t.start_time === "00:00:00";
        const noEnd = !t.end_time || t.end_time === "00:00:00";
        return noStart && noEnd && t.status !== "rejected";
    }), [tasks]);

    // ── Project colors (hash-based) ──────────────────
    const projectColors = ["#6366f1", "#8b5cf6", "#06b6d4", "#14b8a6", "#f59e0b", "#ec4899", "#3b82f6", "#ef4444"];
    const getProjectColor = (name: string) => {
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
        return projectColors[Math.abs(hash) % projectColors.length];
    };

    return (
        <div>
            {/* ═══ Completion Overview ═══════════════════════ */}
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 mb-6">
                {/* Ring card */}
                <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl border border-indigo-100 p-6 flex flex-col items-center justify-center shadow-sm">
                    <CompletionRing percent={completionPct} size={140} strokeWidth={12} />
                    <p className="mt-3 text-sm font-semibold text-gray-700">Completion Rate</p>
                    <p className="text-xs text-gray-500 mt-0.5">{counts.approved} of {tasks.length} tasks approved</p>
                </div>

                {/* Stat cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Total Assigned */}
                    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 shadow-lg text-white">
                        <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center mb-3">
                            <UserPlus className="w-5 h-5" />
                        </div>
                        <p className="text-3xl font-bold">{counts.all}</p>
                        <p className="text-xs font-medium opacity-80 mt-0.5">Total Assigned</p>
                    </div>
                    {/* Pending */}
                    <div className="bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl p-4 shadow-lg text-white">
                        <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center mb-3">
                            <Clock className="w-5 h-5" />
                        </div>
                        <p className="text-3xl font-bold">{counts.pending + counts.submitted}</p>
                        <p className="text-xs font-medium opacity-80 mt-0.5">In Progress</p>
                    </div>
                    {/* Approved */}
                    <div className="bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl p-4 shadow-lg text-white">
                        <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center mb-3">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <p className="text-3xl font-bold">{counts.approved}</p>
                        <p className="text-xs font-medium opacity-80 mt-0.5">Completed</p>
                    </div>
                    {/* Rejected */}
                    <div className="bg-gradient-to-br from-red-400 to-rose-500 rounded-xl p-4 shadow-lg text-white">
                        <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center mb-3">
                            <XCircle className="w-5 h-5" />
                        </div>
                        <p className="text-3xl font-bold">{counts.rejected}</p>
                        <p className="text-xs font-medium opacity-80 mt-0.5">Rejected</p>
                    </div>
                </div>
            </div>

            {/* ═══ Per-Member Breakdown ══════════════════════ */}
            {memberBreakdown.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-indigo-500" />
                        Per-Member Breakdown
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {memberBreakdown.map((m) => (
                            <MemberBar key={m.name} {...m} />
                        ))}
                    </div>
                </div>
            )}

            {/* ═══ Per-Project Breakdown ═════════════════════ */}
            {projectBreakdown.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-indigo-500" />
                        Project-wise Completion
                    </h3>
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        {projectBreakdown.map((p, i) => (
                            <div key={p.project} className={`flex items-center gap-4 px-4 py-3 ${i < projectBreakdown.length - 1 ? "border-b border-gray-100" : ""}`}>
                                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: getProjectColor(p.project) }} />
                                <span className="text-sm font-medium text-gray-800 w-36 truncate">{p.project}</span>
                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{ width: `${p.pct}%`, backgroundColor: getProjectColor(p.project) }}
                                    />
                                </div>
                                <span className="text-xs font-semibold text-gray-600 w-20 text-right">{p.approved}/{p.total} ({Math.round(p.pct)}%)</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ═══ Overdue Tasks ══════════════════════════ */}
            {overdueTasks.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-red-600 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" /> Overdue Tasks ({overdueTasks.length})
                    </h3>
                    <div className="bg-red-50 border border-red-200 rounded-xl overflow-hidden">
                        {overdueTasks.map((t) => (
                            <div key={t.id} className="flex items-center justify-between px-4 py-2.5 border-b border-red-100 last:border-b-0">
                                <div>
                                    <span className="text-sm font-medium text-gray-800">{t.task_title}</span>
                                    <span className="text-xs text-gray-400 ml-2">→ {t.assigned_to || "Unassigned"}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-red-500 font-medium">Due: {t.work_date}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">Overdue</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ═══ Unlogged Tasks ═════════════════════════ */}
            {unloggedTasks.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-amber-600 mb-3 flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Unlogged Tasks ({unloggedTasks.length})
                    </h3>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl overflow-hidden">
                        {unloggedTasks.slice(0, 10).map((t) => (
                            <div key={t.id} className="flex items-center justify-between px-4 py-2.5 border-b border-amber-100 last:border-b-0">
                                <div>
                                    <span className="text-sm font-medium text-gray-800">{t.task_title}</span>
                                    <span className="text-xs text-gray-400 ml-2">→ {t.assigned_to || "Unassigned"}</span>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">No time logged</span>
                            </div>
                        ))}
                        {unloggedTasks.length > 10 && (
                            <div className="px-4 py-2 text-xs text-amber-500 text-center">… and {unloggedTasks.length - 10} more</div>
                        )}
                    </div>
                </div>
            )}

            {/* ═══ Filter bar ═══════════════════════════════ */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-semibold text-gray-500 uppercase mr-1">Filter:</span>
                    {(
                        [
                            { key: "all" as FilterStatus, label: "All" },
                            { key: "pending" as FilterStatus, label: "Pending" },
                            { key: "submitted" as FilterStatus, label: "Submitted" },
                            { key: "approved" as FilterStatus, label: "Approved" },
                            { key: "rejected" as FilterStatus, label: "Rejected" },
                        ] as const
                    ).map((f) => (
                        <button
                            key={f.key}
                            onClick={() => setFilterStatus(f.key)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                                filterStatus === f.key
                                    ? f.key === "all"
                                        ? "bg-gray-800 text-white"
                                        : f.key === "pending"
                                            ? "bg-amber-500 text-white"
                                            : f.key === "submitted"
                                                ? "bg-blue-500 text-white"
                                                : f.key === "approved"
                                                    ? "bg-emerald-500 text-white"
                                                    : "bg-red-500 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {f.label}{" "}
                            <span className="opacity-75">
                                ({counts[f.key]})
                            </span>
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={exportCSV} disabled={filteredTasks.length === 0}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium">
                        <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                    <button onClick={exportExcel} disabled={filteredTasks.length === 0}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-medium">
                        <Download className="w-3.5 h-3.5" /> Excel
                    </button>
                    <button onClick={() => window.print()}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium">
                        <Printer className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button onClick={loadTasks} disabled={loading}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50">
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
                    </button>
                </div>
            </div>

            {/* ═══ Task Table ════════════════════════════════ */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                {/* Column headers */}
                <div className="grid grid-cols-[80px_1fr_140px_140px_120px_110px_100px] bg-gray-50 border-b border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <div>Task ID</div>
                    <div>Title</div>
                    <div>Assigned To</div>
                    <div>Project</div>
                    <div>Date</div>
                    <div className="text-center">Status</div>
                    <div className="text-right">Time</div>
                </div>

                {/* Loading state */}
                {loading && (
                    <div className="px-4 py-16 text-center">
                        <RefreshCw className="w-6 h-6 text-gray-300 animate-spin mx-auto mb-3" />
                        <p className="text-sm text-gray-400">Loading tasks…</p>
                    </div>
                )}

                {/* Empty state */}
                {!loading && filteredTasks.length === 0 && (
                    <div className="px-4 py-16 text-center">
                        <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-3 stroke-1" />
                        <p className="text-sm font-medium text-gray-400">No tasks found</p>
                        <p className="text-xs text-gray-400 mt-1">
                            {filterStatus !== "all"
                                ? "Try changing the filter above."
                                : "Assign tasks from the Timesheet page to see them here."}
                        </p>
                    </div>
                )}

                {/* Rows */}
                {!loading &&
                    filteredTasks.map((task) => {
                        const cfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
                        const taskIdLabel = `TSK-${String(task.id).padStart(3, "0")}`;
                        const entries = task.time_entries && Array.isArray(task.time_entries) ? task.time_entries : [];
                        const totalSecs = entries.reduce((sum, e) => sum + (e.duration || 0), 0);
                        const totalMins = Math.round(totalSecs / 60);
                        const timeDisplay = totalMins > 0
                            ? totalMins >= 60
                                ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`
                                : `${totalMins}m`
                            : "—";
                        return (
                            <div key={task.id}>
                                <div
                                    className="grid grid-cols-[80px_1fr_140px_140px_120px_110px_100px] px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors text-sm items-center"
                                >
                                    {/* Task ID */}
                                    <div className="font-mono text-xs text-indigo-500 font-semibold">
                                        {taskIdLabel}
                                    </div>

                                    {/* Title */}
                                    <div className="text-gray-800 font-medium truncate pr-2">
                                        {task.task_title}
                                    </div>

                                    {/* Assigned To */}
                                    <div className="flex items-center gap-1.5 truncate">
                                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                                            {(task.assigned_to || "?")[0].toUpperCase()}
                                        </div>
                                        <span className="text-gray-600 text-xs truncate">
                                            {task.assigned_to || "—"}
                                        </span>
                                    </div>

                                    {/* Project */}
                                    <div className="flex items-center gap-1.5 truncate">
                                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getProjectColor(task.project_info || "Unassigned") }} />
                                        <span className="text-gray-600 text-xs truncate">
                                            {task.project_info || "Unassigned"}
                                        </span>
                                    </div>

                                    {/* Date */}
                                    <div className="text-xs text-gray-500">
                                        {task.work_date ? formatDateNice(task.work_date) : "—"}
                                    </div>

                                    {/* Status */}
                                    <div className="flex justify-center">
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                                            {cfg.label}
                                        </span>
                                    </div>

                                    {/* Time */}
                                    <div className="text-xs text-right font-medium text-gray-700">
                                        {timeDisplay}
                                    </div>
                                </div>

                                {/* Work descriptions sub-row */}
                                {entries.length > 0 && (
                                    <div className="px-4 py-2 bg-gradient-to-r from-slate-50 to-gray-50 border-b border-gray-100">
                                        <div className="flex items-start gap-2 ml-[80px]">
                                            <Clock className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                                            <div className="flex flex-wrap gap-2">
                                                {entries.map((entry, idx) => {
                                                    const mins = Math.round(entry.duration / 60);
                                                    const hourLabel = entry.hour < 12
                                                        ? `${entry.hour === 0 ? 12 : entry.hour} AM`
                                                        : `${entry.hour === 12 ? 12 : entry.hour - 12} PM`;
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-gray-200 rounded-lg text-xs shadow-sm"
                                                        >
                                                            <span className="text-indigo-500 font-semibold">{mins}m</span>
                                                            <span className="text-gray-400">@{hourLabel}</span>
                                                            {entry.description && (
                                                                <>
                                                                    <span className="text-gray-300">·</span>
                                                                    <span className="text-gray-600">{entry.description}</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
            </div>

            {/* ── Footer count ────────────────────────────────── */}
            {!loading && filteredTasks.length > 0 && (
                <div className="mt-3 text-xs text-gray-400 text-right">
                    Showing {filteredTasks.length} of {tasks.length} task{tasks.length !== 1 ? "s" : ""}
                </div>
            )}
        </div>
    );
}

// ── Main Team Reports View ───────────────────────────────────────────

export function TeamReportsView({ initialTab = "attendance" }: TeamReportsViewProps) {
    const today = useMemo(() => new Date(), []);
    const [activeTab, setActiveTab] = useState<TeamTab>(initialTab);
    const [weekOffset, setWeekOffset] = useState(0);

    const weekStart = useMemo(
        () => addDays(startOfWeek(today), weekOffset * 7),
        [today, weekOffset],
    );
    const weekDates = useMemo(
        () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
        [weekStart],
    );

    const rangeLabel = useMemo(() => {
        if (weekOffset === 0) return "This week";
        const s = weekDates[0];
        const e = weekDates[6];
        return `${formatDDMMYYYY(s)} - ${formatDDMMYYYY(e)}`;
    }, [weekDates, weekOffset]);

    const tabs: { key: TeamTab; label: string }[] = [
        { key: "attendance", label: "Attendance" },
        { key: "assignments", label: "Assignments" },
    ];

    return (
        <div className="flex flex-col h-full bg-[#f2f6f8] overflow-y-auto">
            {/* ── Header ──────────────────────────────── */}
            <div className="flex items-center justify-between px-8 pt-5 pb-4">
                {/* Tab bar */}
                <div className="flex items-center border border-gray-300 rounded overflow-hidden bg-white">
                    <button className="px-3 py-1.5 text-xs font-medium text-gray-600 border-r border-gray-300 flex items-center gap-1">
                        TEAM REPORT <ChevronDown className="w-3 h-3" />
                    </button>
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-4 py-1.5 text-sm font-medium transition-colors ${activeTab === tab.key
                                ? "bg-gray-800 text-white"
                                : "text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Week navigation */}
                <div className="flex items-center gap-2">
                    <button className="flex items-center gap-1.5 border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 bg-white hover:bg-gray-50">
                        <CalendarIcon className="w-4 h-4" />
                        {rangeLabel}
                    </button>
                    <button
                        onClick={() => setWeekOffset((w) => w - 1)}
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100 bg-white"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setWeekOffset((w) => w + 1)}
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100 bg-white"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* ── Tab content ─────────────────────────── */}
            <div className="px-8 pb-8">
                {activeTab === "attendance" && <AttendanceTab />}
                {activeTab === "assignments" && <AssignmentsTab weekStart={weekDates[0]} weekEnd={weekDates[6]} />}
            </div>
        </div>
    );
}
