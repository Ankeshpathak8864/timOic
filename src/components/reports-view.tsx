"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Calendar as CalendarIcon,
    Printer,
    Share2,
    Search,
    MoreVertical,
    Download,
    FileText,
    X,
    Users,
    BarChart3,
    AlertTriangle,
} from "lucide-react";

// ── helpers ──────────────────────────────────────────────────────────

function pad(n: number) { return n.toString().padStart(2, "0"); }

function startOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
    d.setHours(0, 0, 0, 0);
    return d;
}

function addDays(date: Date, n: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}

const DAY_NAMES_SHORT = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isSameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatDDMMYYYY(d: Date) { return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }

function secsToHMS(secs: number): string {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function getProjectColor(name: string): string {
    const palette: Record<string, string> = { demo: "#03a9f4", "project-1": "#ff5722", dffddf: "#9e9e9e", "clockify-clone": "#4caf50", design: "#ff9800", meeting: "#9c27b0" };
    if (palette[name]) return palette[name];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const colors = ["#03a9f4", "#4caf50", "#ff9800", "#e91e63", "#9c27b0", "#00bcd4", "#ff5722", "#607d8b"];
    return colors[Math.abs(hash) % colors.length];
}

function timeDiffSecs(start: string, end: string): number {
    if (!start || !end || start === "00:00:00" && end === "00:00:00") return 0;
    const [sh, sm, ss] = start.split(":").map(Number);
    const [eh, em, es] = end.split(":").map(Number);
    return Math.max(0, (eh * 3600 + em * 60 + (es || 0)) - (sh * 3600 + sm * 60 + (ss || 0)));
}

// ── Types ────────────────────────────────────────────────────────────

type TaskStatus = "pending" | "submitted" | "approved" | "rejected";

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
}

interface ReportEntry {
    id: string;
    description: string;
    project: string;
    user: string;
    date: string;
    startTime: string;
    endTime: string;
    durationSecs: number;
    amount: number;
    tags: string[];
    billable: boolean;
    status: TaskStatus;
}

function taskToEntry(t: TaskRow): ReportEntry {
    return {
        id: String(t.id),
        description: t.task_title,
        project: t.project_info || "Unassigned",
        user: t.assigned_to || "Unknown",
        date: t.work_date || "",
        startTime: t.start_time || "00:00",
        endTime: t.end_time || "00:00",
        durationSecs: timeDiffSecs(t.start_time, t.end_time),
        amount: 0,
        tags: [],
        billable: true,
        status: t.status,
    };
}

type ReportTab = "summary" | "detailed" | "weekly" | "workload";

interface ReportsViewProps { initialTab?: ReportTab; }

// ── Export helpers ────────────────────────────────────────────────────

function exportCSV(entries: ReportEntry[], filename: string) {
    const header = "Task ID,Description,Project,User,Date,Start,End,Status\n";
    const rows = entries.map((e) =>
        `${e.id},"${e.description}","${e.project}","${e.user}","${e.date}","${e.startTime}","${e.endTime}","${e.status}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
}

function exportExcel(entries: ReportEntry[], filename: string) {
    const header = "Task ID\tDescription\tProject\tUser\tDate\tStart\tEnd\tStatus\n";
    const rows = entries.map((e) =>
        `${e.id}\t${e.description}\t${e.project}\t${e.user}\t${e.date}\t${e.startTime}\t${e.endTime}\t${e.status}`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
}

function printReport() { window.print(); }

// ── Filter Bar ───────────────────────────────────────────────────────

function FilterBar({ projects, users, filters, setFilters }: {
    projects: string[]; users: string[];
    filters: { project: string; user: string; status: string };
    setFilters: (f: { project: string; user: string; status: string }) => void;
}) {
    return (
        <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-3 mb-4">
            <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs text-gray-400 font-semibold uppercase">Filter</span>
                <select value={filters.user} onChange={(e) => setFilters({ ...filters, user: e.target.value })}
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-600">
                    <option value="">All Team</option>
                    {users.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                <select value={filters.project} onChange={(e) => setFilters({ ...filters, project: e.target.value })}
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-600">
                    <option value="">All Projects</option>
                    {projects.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="text-sm border border-gray-300 rounded px-2 py-1 bg-white text-gray-600">
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="submitted">Submitted</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                </select>
            </div>
            {(filters.project || filters.user || filters.status) && (
                <button onClick={() => setFilters({ project: "", user: "", status: "" })}
                    className="px-3 py-1.5 text-xs font-medium text-red-500 border border-red-200 rounded hover:bg-red-50">
                    Clear Filters
                </button>
            )}
        </div>
    );
}

// ── Totals Bar ───────────────────────────────────────────────────────

function TotalsBar({ totalTasks, approvedTasks, entries, onInvoice }: {
    totalTasks: number; approvedTasks: number; entries: ReportEntry[]; onInvoice: () => void;
}) {
    const [showExport, setShowExport] = useState(false);
    return (
        <div className="flex items-center justify-between bg-[#e8f5e9] rounded px-4 py-2.5 mb-4">
            <div className="flex items-center gap-6 text-sm">
                <span><span className="text-gray-500 text-xs">Tasks: </span><span className="font-bold text-gray-800">{totalTasks}</span></span>
                <span><span className="text-gray-500 text-xs">Approved: </span><span className="font-bold text-emerald-700">{approvedTasks}</span></span>
            </div>
            <div className="flex items-center gap-3">
                <button onClick={onInvoice} className="text-sm text-gray-600 hover:text-gray-800">Create invoice</button>
                <div className="relative">
                    <button onClick={() => setShowExport(!showExport)} className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1">
                        Export <ChevronDown className="w-3 h-3" />
                    </button>
                    {showExport && (
                        <div className="absolute right-0 top-7 bg-white border border-gray-200 rounded-lg shadow-lg z-20 w-36 py-1">
                            <button onClick={() => { exportCSV(entries, "report.csv"); setShowExport(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"><Download className="w-3 h-3" /> CSV</button>
                            <button onClick={() => { exportExcel(entries, "report.xls"); setShowExport(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"><Download className="w-3 h-3" /> Excel</button>
                            <button onClick={() => { printReport(); setShowExport(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"><Printer className="w-3 h-3" /> PDF</button>
                        </div>
                    )}
                </div>
                <button onClick={printReport} className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-200 text-gray-500"><Printer className="w-4 h-4" /></button>
            </div>
        </div>
    );
}

// ── Summary Tab ──────────────────────────────────────────────────────

function SummaryTab({ entries, weekDates, today }: { entries: ReportEntry[]; weekDates: Date[]; today: Date }) {
    const totalTasks = entries.length;
    const approvedCount = entries.filter((e) => e.status === "approved").length;

    const projectBreakdown = useMemo(() => {
        const map: Record<string, { count: number }> = {};
        for (const e of entries) {
            if (!map[e.project]) map[e.project] = { count: 0 };
            map[e.project].count += 1;
        }
        return Object.entries(map).map(([project, data]) => ({
            project, count: data.count, color: getProjectColor(project),
            percent: totalTasks > 0 ? (data.count / totalTasks) * 100 : 0,
        })).sort((a, b) => b.count - a.count);
    }, [entries, totalTasks]);

    const barData = useMemo(() => weekDates.map((d) => {
        const dayKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const dayEntries = entries.filter((e) => e.date === dayKey);
        return { label: `${DAY_NAMES_SHORT[(d.getDay() + 6) % 7]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`, total: dayEntries.length, isToday: isSameDay(d, today) };
    }), [weekDates, entries, today]);

    const barMax = Math.max(...barData.map((d) => d.total), 1) * 1.3;

    const statusBreakdown = useMemo(() => {
        const counts = { pending: 0, submitted: 0, approved: 0, rejected: 0 };
        entries.forEach((e) => { if (counts[e.status] !== undefined) counts[e.status]++; });
        return counts;
    }, [entries]);

    return (
        <div>
            {/* Status overview cards */}
            <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                    { label: "Total", value: totalTasks, color: "bg-indigo-500" },
                    { label: "Pending", value: statusBreakdown.pending + statusBreakdown.submitted, color: "bg-amber-500" },
                    { label: "Approved", value: statusBreakdown.approved, color: "bg-emerald-500" },
                    { label: "Rejected", value: statusBreakdown.rejected, color: "bg-red-500" },
                ].map((s) => (
                    <div key={s.label} className={`${s.color} text-white rounded-lg p-3 shadow`}>
                        <p className="text-2xl font-bold">{s.value}</p>
                        <p className="text-xs opacity-80">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Bar chart - tasks per day */}
            <div className="bg-white rounded-lg border border-gray-200 p-5 mb-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">Tasks per Day</h3>
                <div className="flex items-end gap-1" style={{ height: 180 }}>
                    {barData.map((day, di) => {
                        const h = barMax > 0 ? (day.total / barMax) * 100 : 0;
                        return (
                            <div key={di} className="flex-1 flex flex-col items-center">
                                {day.total > 0 && <div className="text-xs text-gray-600 font-bold mb-1">{day.total}</div>}
                                <div className="w-full max-w-[60px] rounded-t transition-all duration-300"
                                    style={{ height: `${h}%`, minHeight: day.total > 0 ? 8 : 0, backgroundColor: day.total > 0 ? "#8bc34a" : "transparent" }} />
                                <div className={`text-[10px] mt-1 ${day.isToday ? "text-orange-500 font-semibold" : "text-gray-500"}`}>{day.label}</div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Project breakdown + donut */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="flex">
                    <div className="flex-1">
                        <div className="grid grid-cols-[1fr_100px] bg-gray-50 border-b border-gray-200 px-4 py-2 text-xs font-semibold text-gray-500 uppercase">
                            <div>Project</div><div className="text-right">Tasks</div>
                        </div>
                        {projectBreakdown.map((p) => (
                            <div key={p.project} className="grid grid-cols-[1fr_100px] px-4 py-3 border-b border-gray-100 hover:bg-gray-50 text-sm">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                                    <span className="text-[#03a9f4] font-medium">{p.project}</span>
                                </div>
                                <div className="text-right text-gray-700 font-semibold">{p.count}</div>
                            </div>
                        ))}
                        {projectBreakdown.length === 0 && <div className="px-4 py-8 text-center text-sm text-gray-400">No tasks for this period</div>}
                    </div>
                    <div className="w-[200px] flex items-center justify-center p-4 border-l border-gray-200">
                        <svg width={140} height={140} viewBox="0 0 140 140">
                            <circle cx="70" cy="70" r="50" fill="none" stroke="#e8ecef" strokeWidth={20} />
                            {(() => {
                                let cum = 0; const circ = 2 * Math.PI * 50;
                                return projectBreakdown.filter((s) => s.count > 0).map((seg, i) => {
                                    const frac = totalTasks > 0 ? seg.count / totalTasks : 0;
                                    const dash = frac * circ; const rot = cum * 360 - 90; cum += frac;
                                    return <circle key={i} cx="70" cy="70" r="50" fill="none" stroke={seg.color} strokeWidth={20} strokeDasharray={`${dash} ${circ - dash}`} transform={`rotate(${rot} 70 70)`} />;
                                });
                            })()}
                            <text x="70" y="70" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="bold" fill="#555">{totalTasks}</text>
                        </svg>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Detailed Tab ─────────────────────────────────────────────────────

function DetailedTab({ entries }: { entries: ReportEntry[] }) {
    return (
        <div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="grid grid-cols-[40px_1fr_120px_120px_100px_120px_90px] bg-gray-50 border-b border-gray-200 px-4 py-2 text-xs font-semibold text-gray-500 uppercase">
                    <div><input type="checkbox" className="w-3.5 h-3.5 accent-blue-500" /></div>
                    <div>Task</div><div>Project</div><div>User</div><div>Date</div><div className="text-center">Status</div><div className="text-right">Time</div>
                </div>
                {entries.map((e) => {
                    const dateDisplay = e.date ? (() => { const [y, m, d] = e.date.split("-"); return `${d}/${m}/${y}`; })() : "—";
                    const statusCfg: Record<string, { bg: string; text: string }> = {
                        pending: { bg: "bg-amber-50 border-amber-200", text: "text-amber-700" },
                        submitted: { bg: "bg-blue-50 border-blue-200", text: "text-blue-700" },
                        approved: { bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700" },
                        rejected: { bg: "bg-red-50 border-red-200", text: "text-red-700" },
                    };
                    const sc = statusCfg[e.status] || statusCfg.pending;
                    return (
                        <div key={e.id} className="grid grid-cols-[40px_1fr_120px_120px_100px_120px_90px] px-4 py-3 border-b border-gray-100 hover:bg-gray-50 text-sm items-center">
                            <div><input type="checkbox" className="w-3.5 h-3.5 accent-blue-500" /></div>
                            <div className="text-gray-700 truncate">{e.description || "No description"}</div>
                            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: getProjectColor(e.project) }} /><span className="text-[#03a9f4] text-xs truncate">{e.project}</span></div>
                            <div className="text-xs text-gray-500 truncate">{e.user}</div>
                            <div className="text-xs text-gray-500">{dateDisplay}</div>
                            <div className="text-center"><span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${sc.bg} ${sc.text}`}>{e.status}</span></div>
                            <div className="text-right text-xs text-gray-500">{e.startTime} – {e.endTime}</div>
                        </div>
                    );
                })}
                {entries.length === 0 && <div className="px-4 py-12 text-center text-gray-400 text-sm">No tasks for this period</div>}
            </div>
        </div>
    );
}

// ── Weekly Tab ────────────────────────────────────────────────────────

function WeeklyTab({ entries, weekDates, today }: { entries: ReportEntry[]; weekDates: Date[]; today: Date }) {
    const dayKeys = weekDates.map((d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    const projectRows = useMemo(() => {
        const map: Record<string, Record<string, number>> = {};
        for (const e of entries) {
            if (!map[e.project]) map[e.project] = {};
            map[e.project][e.date] = (map[e.project][e.date] || 0) + 1;
        }
        return Object.entries(map).map(([project, days]) => ({
            project, color: getProjectColor(project), days, total: Object.values(days).reduce((a, v) => a + v, 0),
        })).sort((a, b) => b.total - a.total);
    }, [entries]);

    const colTotals = dayKeys.map((dk) => entries.filter((e) => e.date === dk).length);

    return (
        <div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
                <table className="w-full min-w-[800px]">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                            <th className="text-left px-4 py-2.5 w-[200px]">Project</th>
                            {weekDates.map((d, i) => <th key={i} className={`text-right px-3 py-2.5 ${isSameDay(d, today) ? "text-orange-500" : ""}`}>{DAY_NAMES_SHORT[i]}, {MONTH_NAMES[d.getMonth()]} {d.getDate()}</th>)}
                            <th className="text-right px-4 py-2.5">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {projectRows.map((row) => (
                            <tr key={row.project} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="px-4 py-3"><div className="flex items-center gap-2 text-sm"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: row.color }} /><span className="text-[#03a9f4] font-medium">{row.project}</span></div></td>
                                {dayKeys.map((dk, i) => <td key={i} className="text-right px-3 py-3 text-sm text-gray-500">{row.days[dk] || "—"}</td>)}
                                <td className="text-right px-4 py-3 text-sm font-medium text-gray-700">{row.total}</td>
                            </tr>
                        ))}
                        <tr className="bg-gray-50 border-t border-gray-200">
                            <td className="px-4 py-3 text-sm text-gray-500">Total:</td>
                            {colTotals.map((ct, i) => <td key={i} className="text-right px-3 py-3 text-sm text-gray-500">{ct > 0 ? ct : "—"}</td>)}
                            <td className="text-right px-4 py-3 text-sm font-bold text-gray-700">{entries.length}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ── Workload Tab ─────────────────────────────────────────────────────

function WorkloadTab({ entries, weekDates, today }: { entries: ReportEntry[]; weekDates: Date[]; today: Date }) {
    const dayKeys = weekDates.map((d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);

    const userRows = useMemo(() => {
        const map: Record<string, Record<string, number>> = {};
        for (const e of entries) {
            if (!map[e.user]) map[e.user] = {};
            map[e.user][e.date] = (map[e.user][e.date] || 0) + 1;
        }
        return Object.entries(map).map(([user, days]) => {
            const total = Object.values(days).reduce((a, v) => a + v, 0);
            const activeDays = Object.keys(days).length;
            return { user, days, total, activeDays };
        }).sort((a, b) => b.total - a.total);
    }, [entries]);

    const maxCellVal = Math.max(...userRows.flatMap((r) => Object.values(r.days)), 1);

    const getCellColor = (val: number) => {
        if (val === 0) return "bg-gray-50";
        const intensity = Math.min(val / maxCellVal, 1);
        if (intensity > 0.7) return "bg-indigo-500 text-white";
        if (intensity > 0.4) return "bg-indigo-300 text-white";
        return "bg-indigo-100 text-indigo-700";
    };

    return (
        <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" /> Per-User Workload
            </h3>
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
                <table className="w-full min-w-[700px]">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
                            <th className="text-left px-4 py-2.5 w-[180px]">Team Member</th>
                            {weekDates.map((d, i) => <th key={i} className={`text-center px-2 py-2.5 ${isSameDay(d, today) ? "text-orange-500" : ""}`}>{DAY_NAMES_SHORT[i]}</th>)}
                            <th className="text-center px-3 py-2.5">Total</th>
                            <th className="text-center px-3 py-2.5">Flag</th>
                        </tr>
                    </thead>
                    <tbody>
                        {userRows.map((row) => (
                            <tr key={row.user} className="border-b border-gray-100">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold">{(row.user || "?")[0].toUpperCase()}</div>
                                        <span className="text-sm font-medium text-gray-800 truncate">{row.user}</span>
                                    </div>
                                </td>
                                {dayKeys.map((dk, i) => {
                                    const val = row.days[dk] || 0;
                                    return <td key={i} className="text-center px-2 py-3"><div className={`mx-auto w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold ${getCellColor(val)}`}>{val || ""}</div></td>;
                                })}
                                <td className="text-center px-3 py-3 text-sm font-bold text-gray-700">{row.total}</td>
                                <td className="text-center px-3 py-3">
                                    {row.activeDays >= 5 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200"><AlertTriangle className="w-3 h-3" /> Burnout</span>}
                                    {row.total === 0 && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-200">Idle</span>}
                                </td>
                            </tr>
                        ))}
                        {userRows.length === 0 && <tr><td colSpan={10} className="px-4 py-12 text-center text-gray-400 text-sm">No task data for this period</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ── Invoice Modal ────────────────────────────────────────────────────

function InvoiceModal({ entries, onClose }: { entries: ReportEntry[]; onClose: () => void }) {
    const approvedEntries = entries.filter((e) => e.status === "approved");
    const projectGroups = useMemo(() => {
        const map: Record<string, ReportEntry[]> = {};
        approvedEntries.forEach((e) => { if (!map[e.project]) map[e.project] = []; map[e.project].push(e); });
        return Object.entries(map);
    }, [approvedEntries]);
    const invoiceDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 print:bg-white print:items-start">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 print:shadow-none print:max-w-none print:rounded-none">
                <div className="flex items-center justify-between mb-6 print:hidden">
                    <h2 className="text-lg font-bold text-gray-800">Invoice Preview</h2>
                    <div className="flex items-center gap-2">
                        <button onClick={printReport} className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Print / Save PDF</button>
                        <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
                    </div>
                </div>
                {/* Invoice content */}
                <div className="border-b-2 border-indigo-500 pb-4 mb-6">
                    <h1 className="text-2xl font-bold text-gray-800">INVOICE</h1>
                    <p className="text-sm text-gray-500 mt-1">Date: {invoiceDate}</p>
                    <p className="text-sm text-gray-500">Invoice #: INV-{Date.now().toString().slice(-6)}</p>
                </div>
                <div className="grid grid-cols-2 gap-8 mb-6 text-sm">
                    <div><p className="font-semibold text-gray-700 mb-1">From:</p><p className="text-gray-500">Your Company Name<br />Company Address<br />City, State</p></div>
                    <div><p className="font-semibold text-gray-700 mb-1">To:</p><p className="text-gray-500">Client Name<br />Client Address<br />City, State</p></div>
                </div>
                <table className="w-full mb-6 text-sm">
                    <thead><tr className="border-b-2 border-gray-200"><th className="text-left py-2 font-semibold text-gray-700">Project / Task</th><th className="text-center py-2 font-semibold text-gray-700">Qty</th><th className="text-right py-2 font-semibold text-gray-700">Status</th></tr></thead>
                    <tbody>
                        {projectGroups.map(([project, tasks]) => (
                            <tr key={project} className="border-b border-gray-100">
                                <td className="py-2"><span className="font-medium text-gray-800">{project}</span><br /><span className="text-xs text-gray-400">{tasks.map((t) => t.description).filter(Boolean).join(", ") || "Various tasks"}</span></td>
                                <td className="text-center py-2 text-gray-600">{tasks.length} tasks</td>
                                <td className="text-right py-2 text-emerald-600 font-medium">Completed</td>
                            </tr>
                        ))}
                        {projectGroups.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-gray-400">No approved tasks to invoice</td></tr>}
                    </tbody>
                </table>
                <div className="border-t-2 border-gray-200 pt-4 text-right">
                    <p className="text-sm text-gray-500">Total Tasks Completed: <span className="font-bold text-gray-800">{approvedEntries.length}</span></p>
                </div>
            </div>
        </div>
    );
}

// ── Main Reports View ────────────────────────────────────────────────

export function ReportsView({ initialTab = "summary" }: ReportsViewProps) {
    const today = useMemo(() => new Date(), []);
    const [activeTab, setActiveTab] = useState<ReportTab>(initialTab);
    const [weekOffset, setWeekOffset] = useState(0);
    const [allTasks, setAllTasks] = useState<TaskRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [showInvoice, setShowInvoice] = useState(false);
    const [filters, setFilters] = useState({ project: "", user: "", status: "" });

    const weekStart = useMemo(() => addDays(startOfWeek(today), weekOffset * 7), [today, weekOffset]);
    const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
    const rangeLabel = useMemo(() => {
        if (weekOffset === 0) return "This week";
        return `${formatDDMMYYYY(weekDates[0])} - ${formatDDMMYYYY(weekDates[6])}`;
    }, [weekDates, weekOffset]);

    // Fetch from Supabase
    const loadTasks = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase.from("tasks").select("*").order("created_at", { ascending: false });
        if (!error) setAllTasks((data || []) as TaskRow[]);
        setLoading(false);
    }, []);

    useEffect(() => { loadTasks(); }, [loadTasks]);

    // Extract unique projects and users for filter dropdowns
    const uniqueProjects = useMemo(() => [...new Set(allTasks.map((t) => t.project_info || "Unassigned"))], [allTasks]);
    const uniqueUsers = useMemo(() => [...new Set(allTasks.map((t) => t.assigned_to || "Unknown").filter(Boolean))], [allTasks]);

    // Filter by week + user filters
    const entries = useMemo(() => {
        const startStr = `${weekStart.getFullYear()}-${pad(weekStart.getMonth() + 1)}-${pad(weekStart.getDate())}`;
        const endDate = weekDates[6];
        const endStr = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())}`;
        let filtered = allTasks.filter((t) => !t.work_date || (t.work_date >= startStr && t.work_date <= endStr));
        if (filters.project) filtered = filtered.filter((t) => (t.project_info || "Unassigned") === filters.project);
        if (filters.user) filtered = filtered.filter((t) => (t.assigned_to || "Unknown") === filters.user);
        if (filters.status) filtered = filtered.filter((t) => t.status === filters.status);
        return filtered.map(taskToEntry);
    }, [allTasks, weekStart, weekDates, filters]);

    const tabs: { key: ReportTab; label: string }[] = [
        { key: "summary", label: "Summary" },
        { key: "detailed", label: "Detailed" },
        { key: "weekly", label: "Weekly" },
        { key: "workload", label: "Workload" },
    ];

    return (
        <div className="flex flex-col h-full bg-[#f2f6f8] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-8 pt-5 pb-4">
                <div className="flex items-center border border-gray-300 rounded overflow-hidden bg-white">
                    <button className="px-3 py-1.5 text-xs font-medium text-gray-600 border-r border-gray-300 flex items-center gap-1">
                        TIME REPORT <ChevronDown className="w-3 h-3" />
                    </button>
                    {tabs.map((tab) => (
                        <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                            className={`px-4 py-1.5 text-sm font-medium transition-colors ${activeTab === tab.key ? "bg-gray-800 text-white" : "text-gray-600 hover:bg-gray-100"}`}>
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <button className="flex items-center gap-1.5 border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 bg-white hover:bg-gray-50">
                        <CalendarIcon className="w-4 h-4" />{rangeLabel}
                    </button>
                    <button onClick={() => setWeekOffset((w) => w - 1)} className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100 bg-white"><ChevronLeft className="w-4 h-4" /></button>
                    <button onClick={() => setWeekOffset((w) => w + 1)} className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100 bg-white"><ChevronRight className="w-4 h-4" /></button>
                </div>
            </div>

            {/* Filter bar */}
            <div className="px-8">
                <FilterBar projects={uniqueProjects} users={uniqueUsers} filters={filters} setFilters={setFilters} />
            </div>

            {/* Loading */}
            {loading && <div className="px-8 py-16 text-center text-gray-400 text-sm">Loading reports…</div>}

            {/* Tab content */}
            {!loading && (
                <div className="px-8 pb-8">
                    {activeTab === "summary" && (
                        <>
                            <TotalsBar totalTasks={entries.length} approvedTasks={entries.filter((e) => e.status === "approved").length} entries={entries} onInvoice={() => setShowInvoice(true)} />
                            <SummaryTab entries={entries} weekDates={weekDates} today={today} />
                        </>
                    )}
                    {activeTab === "detailed" && (
                        <>
                            <TotalsBar totalTasks={entries.length} approvedTasks={entries.filter((e) => e.status === "approved").length} entries={entries} onInvoice={() => setShowInvoice(true)} />
                            <DetailedTab entries={entries} />
                        </>
                    )}
                    {activeTab === "weekly" && <WeeklyTab entries={entries} weekDates={weekDates} today={today} />}
                    {activeTab === "workload" && <WorkloadTab entries={entries} weekDates={weekDates} today={today} />}
                </div>
            )}

            {/* Invoice modal */}
            {showInvoice && <InvoiceModal entries={entries} onClose={() => setShowInvoice(false)} />}
        </div>
    );
}