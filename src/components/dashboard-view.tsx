"use client";

import { useState, useMemo } from "react";
import {
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Calendar as CalendarIcon,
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

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function isSameDay(a: Date, b: Date) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function formatDDMMYYYY(d: Date) {
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

const PROJECT_COLORS: Record<string, string> = {
    demo: "#03a9f4",
    "project-1": "#ff5722",
    dffddf: "#9e9e9e",
    "clockify-clone": "#4caf50",
    design: "#ff9800",
    meeting: "#9c27b0",
};

function getProjectColor(name: string): string {
    if (PROJECT_COLORS[name]) return PROJECT_COLORS[name];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = ["#03a9f4", "#4caf50", "#ff9800", "#e91e63", "#9c27b0", "#00bcd4", "#ff5722", "#607d8b"];
    return colors[Math.abs(hash) % colors.length];
}

function secsToHMS(secs: number): string {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

// ── Demo data ────────────────────────────────────────────────────────

interface DashboardEntry {
    id: string;
    description: string;
    project: string;
    client: string;
    date: string;       // YYYY-MM-DD
    durationSecs: number;
}

function generateDemoData(weekStart: Date): DashboardEntry[] {
    const entries: DashboardEntry[] = [];
    // Wed (index 2) - Thu (index 3) have entries
    const thu = addDays(weekStart, 3);
    const thuKey = `${thu.getFullYear()}-${pad(thu.getMonth() + 1)}-${pad(thu.getDate())}`;

    entries.push({
        id: "d1",
        description: "",
        project: "demo",
        client: "",
        date: thuKey,
        durationSecs: 6,
    });
    entries.push({
        id: "d2",
        description: "",
        project: "project-1",
        client: "",
        date: thuKey,
        durationSecs: 4,
    });

    const wed = addDays(weekStart, 2);
    const wedKey = `${wed.getFullYear()}-${pad(wed.getMonth() + 1)}-${pad(wed.getDate())}`;
    entries.push({
        id: "d3",
        description: "dfdfd",
        project: "dffddf",
        client: "",
        date: wedKey,
        durationSecs: 0,
    });

    return entries;
}

// ── Donut Chart (pure SVG) ───────────────────────────────────────────

function DonutChart({
    segments,
    totalLabel,
    size = 220,
}: {
    segments: { label: string; value: number; color: string }[];
    totalLabel: string;
    size?: number;
}) {
    const total = segments.reduce((a, s) => a + s.value, 0);
    const radius = 85;
    const strokeWidth = 35;
    const center = size / 2;
    const circumference = 2 * Math.PI * radius;

    let cumulativeAngle = 0;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Background circle */}
            <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#e8ecef"
                strokeWidth={strokeWidth}
            />
            {/* Segments */}
            {total > 0 &&
                segments
                    .filter((s) => s.value > 0)
                    .map((segment, i) => {
                        const fraction = segment.value / total;
                        const dashLength = fraction * circumference;
                        const gapLength = circumference - dashLength;
                        const rotation = cumulativeAngle * 360 - 90;
                        cumulativeAngle += fraction;
                        return (
                            <circle
                                key={i}
                                cx={center}
                                cy={center}
                                r={radius}
                                fill="none"
                                stroke={segment.color}
                                strokeWidth={strokeWidth}
                                strokeDasharray={`${dashLength} ${gapLength}`}
                                transform={`rotate(${rotation} ${center} ${center})`}
                                className="transition-all duration-500"
                            />
                        );
                    })}
            {/* Center text */}
            <text
                x={center}
                y={center}
                textAnchor="middle"
                dominantBaseline="central"
                className="text-lg font-bold fill-gray-700"
                fontSize="18"
            >
                {totalLabel}
            </text>
        </svg>
    );
}

// ── Bar Chart (pure CSS) ─────────────────────────────────────────────

function BarChart({
    days,
    maxVal,
}: {
    days: { label: string; sublabel: string; isToday: boolean; segments: { project: string; value: number; color: string }[] }[];
    maxVal: number;
}) {
    // Y-axis labels
    const yLabels = useMemo(() => {
        if (maxVal === 0) return ["0:00", "0:00", "0:00", "0:00", "0:00"];
        const step = maxVal / 4;
        return [4, 3, 2, 1, 0].map((i) => secsToHMS(Math.round(step * i)));
    }, [maxVal]);

    return (
        <div className="flex flex-col">
            <div className="flex">
                {/* Y axis */}
                <div className="flex flex-col justify-between pr-2 text-[10px] text-gray-400 w-14 text-right" style={{ height: 200 }}>
                    {yLabels.map((l, i) => (
                        <span key={i}>{l}</span>
                    ))}
                </div>
                {/* Bars */}
                <div className="flex-1 flex items-end gap-1" style={{ height: 200 }}>
                    {days.map((day, di) => {
                        const total = day.segments.reduce((a, s) => a + s.value, 0);
                        const barHeight = maxVal > 0 ? (total / maxVal) * 100 : 0;
                        return (
                            <div key={di} className="flex-1 flex flex-col items-center">
                                {/* Total label above bar */}
                                {total > 0 && (
                                    <div className="text-[10px] text-gray-500 mb-1 whitespace-nowrap">
                                        {secsToHMS(total)}
                                    </div>
                                )}
                                {/* Stacked bar */}
                                <div
                                    className="w-full max-w-[60px] flex flex-col-reverse rounded-t overflow-hidden"
                                    style={{ height: `${barHeight}%`, minHeight: total > 0 ? 4 : 0 }}
                                >
                                    {day.segments
                                        .filter((s) => s.value > 0)
                                        .map((seg, si) => (
                                            <div
                                                key={si}
                                                style={{
                                                    backgroundColor: seg.color,
                                                    flexGrow: seg.value,
                                                }}
                                                className="min-h-[2px] transition-all duration-300"
                                            />
                                        ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            {/* X axis labels */}
            <div className="flex ml-14 mt-2">
                {days.map((day, di) => (
                    <div key={di} className="flex-1 text-center">
                        <div className={`text-[10px] ${day.isToday ? "text-orange-500 font-semibold" : "text-gray-400"}`}>
                            {day.sublabel}
                        </div>
                        <div className={`text-[10px] ${day.isToday ? "text-orange-500 font-semibold" : "text-gray-500"}`}>
                            {day.label}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Main Dashboard View ──────────────────────────────────────────────

export function DashboardView() {
    const today = useMemo(() => new Date(), []);
    const [weekOffset, setWeekOffset] = useState(0);
    const [filterProject, setFilterProject] = useState("all");
    const [filterUser, setFilterUser] = useState("me");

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

    // Demo entries
    const entries = useMemo(() => generateDemoData(weekStart), [weekStart]);

    // Filter entries
    const filteredEntries = useMemo(() => {
        if (filterProject === "all") return entries;
        return entries.filter((e) => e.project === filterProject);
    }, [entries, filterProject]);

    // Total time
    const totalSecs = useMemo(
        () => filteredEntries.reduce((a, e) => a + e.durationSecs, 0),
        [filteredEntries],
    );

    // Top project
    const topProject = useMemo(() => {
        const map: Record<string, number> = {};
        for (const e of filteredEntries) {
            map[e.project] = (map[e.project] ?? 0) + e.durationSecs;
        }
        let best = "";
        let bestVal = 0;
        Object.entries(map).forEach(([p, v]) => {
            if (v > bestVal) { best = p; bestVal = v; }
        });
        return best || "—";
    }, [filteredEntries]);

    // All unique projects
    const allProjects = useMemo(() => {
        const set = new Set(entries.map((e) => e.project));
        return Array.from(set);
    }, [entries]);

    // Project breakdown  
    const projectBreakdown = useMemo(() => {
        const map: Record<string, number> = {};
        for (const e of filteredEntries) {
            map[e.project] = (map[e.project] ?? 0) + e.durationSecs;
        }
        return Object.entries(map)
            .map(([project, secs]) => ({
                project,
                secs,
                color: getProjectColor(project),
                percent: totalSecs > 0 ? (secs / totalSecs) * 100 : 0,
            }))
            .sort((a, b) => b.secs - a.secs);
    }, [filteredEntries, totalSecs]);

    // Bar chart data
    const barChartData = useMemo(() => {
        return weekDates.map((d) => {
            const dayKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
            const dayEntries = filteredEntries.filter((e) => e.date === dayKey);
            const projectMap: Record<string, number> = {};
            for (const e of dayEntries) {
                projectMap[e.project] = (projectMap[e.project] ?? 0) + e.durationSecs;
            }
            const segments = Object.entries(projectMap).map(([project, value]) => ({
                project,
                value,
                color: getProjectColor(project),
            }));
            return {
                label: `${DAY_NAMES[(d.getDay() + 6) % 7]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`,
                sublabel: secsToHMS(segments.reduce((a, s) => a + s.value, 0)),
                isToday: isSameDay(d, today),
                segments,
            };
        });
    }, [weekDates, filteredEntries, today]);

    const barMaxVal = useMemo(() => {
        const max = Math.max(...barChartData.map((d) => d.segments.reduce((a, s) => a + s.value, 0)));
        return max > 0 ? max * 1.3 : 10;
    }, [barChartData]);

    // Most tracked activities
    const trackedActivities = useMemo(() => {
        const map: Record<string, { description: string; project: string; secs: number }> = {};
        for (const e of filteredEntries) {
            const key = `${e.description || "(no description)"}|${e.project}`;
            const existing = map[key];
            if (existing) {
                existing.secs += e.durationSecs;
            } else {
                map[key] = {
                    description: e.description || "(no description)",
                    project: e.project,
                    secs: e.durationSecs,
                };
            }
        }
        return Object.values(map).sort((a, b) => b.secs - a.secs).slice(0, 10);
    }, [filteredEntries]);

    // Donut segments
    const donutSegments = useMemo(() => {
        return projectBreakdown.map((p) => ({
            label: p.project,
            value: p.secs,
            color: p.color,
        }));
    }, [projectBreakdown]);

    return (
        <div className="flex flex-col h-full bg-[#f2f6f8] overflow-y-auto">
            {/* ── Header ──────────────────────────────── */}
            <div className="flex items-center justify-between px-8 pt-6 pb-4">
                <h1 className="text-2xl font-normal text-gray-800">Dashboard</h1>
                <div className="flex items-center gap-3">
                    {/* Project filter */}
                    <div className="relative">
                        <select
                            value={filterProject}
                            onChange={(e) => setFilterProject(e.target.value)}
                            className="appearance-none border border-gray-300 rounded px-3 py-1.5 pr-8 text-sm text-gray-600 bg-white hover:bg-gray-50 cursor-pointer focus:outline-none"
                        >
                            <option value="all">Project</option>
                            {allProjects.map((p) => (
                                <option key={p} value={p}>{p}</option>
                            ))}
                        </select>
                        <ChevronDown className="w-3 h-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    {/* User filter */}
                    <div className="relative">
                        <select
                            value={filterUser}
                            onChange={(e) => setFilterUser(e.target.value)}
                            className="appearance-none border border-gray-300 rounded px-3 py-1.5 pr-8 text-sm text-gray-600 bg-white hover:bg-gray-50 cursor-pointer focus:outline-none"
                        >
                            <option value="me">Only me</option>
                            <option value="all">Everyone</option>
                        </select>
                        <ChevronDown className="w-3 h-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    {/* Week navigation */}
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

            {/* ── Content ─────────────────────────────── */}
            <div className="flex gap-5 px-8 pb-8">
                {/* Left: main content */}
                <div className="flex-1 min-w-0 space-y-5">
                    {/* Summary cards */}
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                        <div className="grid grid-cols-3 divide-x divide-gray-200">
                            {/* Total time */}
                            <div className="p-5 text-center">
                                <div className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">
                                    Total time
                                </div>
                                <div className="text-2xl font-bold text-gray-800">
                                    {secsToHMS(totalSecs)}
                                </div>
                            </div>
                            {/* Top Project */}
                            <div className="p-5 text-center">
                                <div className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">
                                    Top Project
                                </div>
                                <div className="text-2xl font-bold text-gray-800">
                                    {topProject}
                                </div>
                            </div>
                            {/* Top Client */}
                            <div className="p-5 text-center">
                                <div className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">
                                    Top Client
                                </div>
                                <div className="text-2xl font-bold text-gray-500">
                                    —
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bar chart */}
                    <div className="bg-white rounded-lg border border-gray-200 p-5">
                        <BarChart days={barChartData} maxVal={barMaxVal} />
                    </div>

                    {/* Donut + breakdown */}
                    <div className="bg-white rounded-lg border border-gray-200 p-5">
                        <div className="flex gap-8 items-center">
                            {/* Donut */}
                            <div className="shrink-0">
                                <DonutChart
                                    segments={donutSegments}
                                    totalLabel={secsToHMS(totalSecs)}
                                    size={220}
                                />
                            </div>

                            {/* Project breakdown table */}
                            <div className="flex-1 space-y-3">
                                {projectBreakdown.map((p) => (
                                    <div key={p.project} className="flex items-center gap-3">
                                        <div className="w-20 text-sm text-gray-700 font-medium truncate text-right">
                                            {p.project}
                                        </div>
                                        <div className="text-xs text-gray-500 w-16 text-right font-mono">
                                            {secsToHMS(p.secs)}
                                        </div>
                                        {/* Progress bar */}
                                        <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden">
                                            <div
                                                className="h-full rounded transition-all duration-500"
                                                style={{
                                                    width: `${Math.max(p.percent, 1)}%`,
                                                    backgroundColor: p.color,
                                                }}
                                            />
                                        </div>
                                        <div className="text-xs text-gray-500 w-14 text-right">
                                            {p.percent.toFixed(2)}%
                                        </div>
                                    </div>
                                ))}
                                {projectBreakdown.length === 0 && (
                                    <div className="text-sm text-gray-400 text-center py-8">
                                        No data for this period
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Most tracked activities */}
                <div className="w-[280px] shrink-0">
                    <div className="bg-white rounded-lg border border-gray-200">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                            <span className="text-sm font-medium text-gray-700">
                                Most tracked activities
                            </span>
                            <div className="relative">
                                <select className="appearance-none text-xs text-[#03a9f4] font-medium bg-transparent pr-4 cursor-pointer focus:outline-none">
                                    <option>Top 10</option>
                                    <option>Top 5</option>
                                    <option>Top 20</option>
                                </select>
                                <ChevronDown className="w-3 h-3 text-[#03a9f4] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>
                        {/* Activities list */}
                        <div className="divide-y divide-gray-100">
                            {trackedActivities.map((activity, i) => (
                                <div key={i} className="px-4 py-3">
                                    <div className="flex items-center justify-between">
                                        <div className="min-w-0 flex-1">
                                            <div className="text-sm text-gray-700 truncate">
                                                {activity.description}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <span
                                                    className="w-2 h-2 rounded-full shrink-0"
                                                    style={{ backgroundColor: getProjectColor(activity.project) }}
                                                />
                                                <span className="text-xs text-gray-500 truncate">
                                                    {activity.project}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-xs text-gray-500 font-mono ml-3 shrink-0">
                                            {secsToHMS(activity.secs)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {trackedActivities.length === 0 && (
                                <div className="px-4 py-8 text-sm text-gray-400 text-center">
                                    No activities tracked
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
