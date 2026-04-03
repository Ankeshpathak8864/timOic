"use client";

import { supabase } from "@/lib/supabase";

import { useState, useMemo, useCallback, useEffect } from "react";
import {
    PlusCircle,
    ChevronLeft,
    ChevronRight,
    X,
    Save,
    Users,
    List,
    Calendar,
    Check,
    ShieldCheck,
    ShieldX,
    ClipboardList,
    UserPlus,
    Filter,
    Clock,
    User,
    LogOut,
    Send,
    AlertTriangle,
    FileText,
} from "lucide-react";
import { TimeTrackerInput } from "./time-tracker-input";

// ── Type for entries from timer and manual ──────────────────────────
export interface TimerEntry {
    id: string;
    description: string;
    project: string;
    startTime: Date;
    endTime: Date;
    duration: number; // seconds
}

// ── helpers ──────────────────────────────────────────────────────────

const HOURS_IN_DAY = 24;

// Time selection options (in seconds)
const TIME_OPTIONS = [
    { label: "—", value: 0 },
    { label: "10 min", value: 600 },
    { label: "15 min", value: 900 },
    { label: "30 min", value: 1800 },
];

// Duplicate detection threshold in seconds (30 minutes)
const DUPLICATE_THRESHOLD = 1800;

function addDays(date: Date, n: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}

function getToday(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function fmtFullDate(d: Date) {
    return d.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function pad(n: number) {
    return String(n).padStart(2, "0");
}

function fmtHourLabel(hour: number) {
    if (hour === 0) return "12 AM";
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return "12 PM";
    return `${hour - 12} PM`;
}

function secsToHMS(totalSecs: number) {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function parseInput(val: string): number {
    const trimmed = val.trim();
    if (!trimmed) return 0;

    if (trimmed.includes(":")) {
        const parts = trimmed.split(":");
        const m = parseInt(parts[0] || "0", 10) || 0;
        const s = parseInt(parts[1] || "0", 10) || 0;
        return m * 60 + s;
    }

    if (trimmed.includes(".")) {
        const parts = trimmed.split(".");
        const m = parseInt(parts[0] || "0", 10) || 0;
        const s = parseInt(parts[1] || "0", 10) || 0;
        return m * 60 + s;
    }

    const m = parseInt(trimmed, 10) || 0;
    return m * 60;
}

function isSameDay(a: Date, b: Date) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

// ── types ────────────────────────────────────────────────────────────

type TaskStatus = "pending" | "approved" | "rejected" | "submitted";

interface TimeEntry {
    hour: number;
    duration: number;
    description: string;
}

type TaskRow = {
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
};
function dbRowToTask(row: TaskRow): Task {
    const hours = emptyHours();
    const descriptions = emptyDescriptions();

    // Restore hours and descriptions from time_entries JSONB
    if (row.time_entries && Array.isArray(row.time_entries)) {
        for (const entry of row.time_entries) {
            if (entry.hour >= 0 && entry.hour < HOURS_IN_DAY) {
                hours[entry.hour].push(entry.duration);
                descriptions[entry.hour].push(entry.description || "");
            }
        }
    }

    return {
        id: String(row.id),
        taskId: `TSK-${String(row.id).padStart(3, "0")}`,
        title: row.task_title,
        assignedTo: row.assigned_to || "",
        project: row.project_info || "Unassigned",
        hours,
        descriptions,
        status: row.status || "pending",
        adminNote: "",
        justification: "",
    };
}

interface Task {
    id: string;
    taskId: string;
    title: string;
    assignedTo: string;
    project: string;
    hours: number[][];          // each hour holds an array of durations
    descriptions: string[][];   // each hour holds an array of descriptions
    status: TaskStatus;
    adminNote: string;
    justification: string;
}

const MAX_HOUR_SECS = 3600; // 60 min cap per hour
const emptyDescriptions = (): string[][] => Array.from({ length: HOURS_IN_DAY }, () => []);

/** Check if two descriptions are "similar" (case-insensitive substring overlap) */
function areTitlesSimilar(a: string, b: string): boolean {
    const la = a.toLowerCase().trim();
    const lb = b.toLowerCase().trim();
    if (!la || !lb) return false;
    return la === lb || la.includes(lb) || lb.includes(la);
}

// mock team members
const TEAM_MEMBERS = [
    "John Doe",
    "Rahul Sharma",
    "Priya Patel",
    "Amit Singh",
    "Neha Gupta",
    "Vikram Reddy",
];

// default logged-in user
const DEFAULT_USER = TEAM_MEMBERS[0];

const emptyHours = (): number[][] => Array.from({ length: HOURS_IN_DAY }, () => []);
const sumSlots = (slots: number[]) => slots.reduce((a, b) => a + b, 0);

let taskCounter = 0;
function nextTaskId() {
    taskCounter++;
    return `TSK-${String(taskCounter).padStart(3, "0")}`;
}

// ── status badge config ──────────────────────────────────────────────

const STATUS_CONFIG: Record<
    TaskStatus,
    { label: string; bg: string; text: string; dot: string }
> = {
    pending: {
        label: "Pending",
        bg: "bg-amber-50 border-amber-200",
        text: "text-amber-700",
        dot: "bg-amber-400",
    },
    submitted: {
        label: "Submitted",
        bg: "bg-blue-50 border-blue-200",
        text: "text-blue-700",
        dot: "bg-blue-400",
    },
    approved: {
        label: "Approved",
        bg: "bg-emerald-50 border-emerald-200",
        text: "text-emerald-700",
        dot: "bg-emerald-400",
    },
    rejected: {
        label: "Rejected",
        bg: "bg-red-50 border-red-200",
        text: "text-red-700",
        dot: "bg-red-400",
    },
};

type FilterStatus = "all" | TaskStatus;

// ── component ────────────────────────────────────────────────────────

export function Timesheet() {

    const [loggedInUserEmail, setLoggedInUserEmail] = useState<string | null>(null);

   const loadTasks = useCallback(async () => {
    const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });

    console.log("Loaded tasks:", data);
    console.log("Load error:", error);

    if (error) {
        alert(error.message);
        return;
    }

    setTasks((data || []).map(dbRowToTask));
}, []);

useEffect(() => {
    const checkSession = async () => {
        const {
            data: { session },
            error,
        } = await supabase.auth.getSession();

        console.log("Session:", session);
        console.log("Session error:", error);

        setLoggedInUserId(session?.user?.id ?? null);
        setSessionChecked(true);
    };

    checkSession();
}, []);

    useEffect(() => {
    loadTasks();
}, [loadTasks]);

    const [dayOffset, setDayOffset] = useState(0);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [currentUser, setCurrentUser] = useState(DEFAULT_USER);

    // modal form state
    const [modalTitle, setModalTitle] = useState("");
    const [modalAssignee, setModalAssignee] = useState("");
    const [modalProject, setModalProject] = useState("");
    const [sessionChecked, setSessionChecked] = useState(false);
    const [loggedInUserId, setLoggedInUserId] = useState<string | null>(null);
    // justification modal state
    const [showJustificationModal, setShowJustificationModal] = useState(false);
    const [justificationText, setJustificationText] = useState("");
    const [justificationTaskId, setJustificationTaskId] = useState<string | null>(null);
    const [duplicateInfo, setDuplicateInfo] = useState<{ matchedTitles: string[]; totalMins: number } | null>(null);

    // validation state: tracks which tasks the user tried to submit without meeting requirements
    const [submitAttempted, setSubmitAttempted] = useState<Record<string, boolean>>({});

    const currentDay = useMemo(
        () => addDays(getToday(), dayOffset),
        [dayOffset]
    );

    const isToday = isSameDay(currentDay, getToday());
    const dayLabel = isToday ? "Today" : fmtFullDate(currentDay);

    // ── MEMBER MODE: only show tasks assigned to current user
    // ── ADMIN MODE: show all tasks, optionally filtered by status
    const visibleTasks = useMemo(() => {
        let list = tasks;
        if (!isAdmin) {
            // Member only sees their own tasks
            list = tasks.filter((t) => t.assignedTo === currentUser);
        } else if (filterStatus !== "all") {
            list = tasks.filter((t) => t.status === filterStatus);
        }
        return list;
    }, [tasks, isAdmin, filterStatus, currentUser]);

    // totals
    const colTotals = useMemo(() => {
        const t = Array.from({ length: HOURS_IN_DAY }, () => 0);
        visibleTasks.forEach((r) => r.hours.forEach((slots, i) => (t[i] += sumSlots(slots))));
        return t;
    }, [visibleTasks]);

    const grandTotal = colTotals.reduce((a, b) => a + b, 0);
    const rowTotal = (r: Task) => r.hours.reduce((a, b) => a + sumSlots(b), 0);

    // ── status counts (admin only, across ALL tasks) ─────────────────
    const statusCounts = useMemo(() => {
        const counts = { all: tasks.length, pending: 0, submitted: 0, approved: 0, rejected: 0 };
        tasks.forEach((t) => counts[t.status]++);
        return counts;
    }, [tasks]);

    // ── handlers ─────────────────────────────────────────────────────

    // ── Integration: Handle entries from Timer/Manual/Calendar ───────
    const handleAddTimerEntry = (entry: TimerEntry) => {
        if (!loggedInUserId) {
            alert("User not logged in");
            return;
        }

        // Calculate which hours the entry spans
        const startHour = entry.startTime.getHours();
        const endHour = entry.endTime.getHours();
        const durationMinutes = entry.duration / 60;

        // Create new task from timer entry
        const newTask: Task = {
            id: String(Date.now()),
            taskId: nextTaskId(),
            title: entry.description || entry.project,
            assignedTo: currentUser,
            project: entry.project,
            hours: emptyHours(),
            descriptions: emptyDescriptions(),
            status: "pending",
            adminNote: "",
            justification: "",
        };

        // Add the duration to the appropriate hour
        if (entry.duration > 0) {
            const hourIndex = startHour % HOURS_IN_DAY;
            newTask.hours[hourIndex] = [entry.duration];
            newTask.descriptions[hourIndex] = [entry.description || entry.project];
        }

        // Add to tasks
        setTasks((prev) => [newTask, ...prev]);

        console.log("✅ Timer entry added to timesheet:", newTask);
    };

  const assignTask = async () => {
    if (!modalTitle.trim() || !modalAssignee) return;

    try {
        const workDate = new Date().toISOString().split("T")[0];

        const { data, error } = await supabase
            .from("tasks")
            .insert([
                {
                    user_id: loggedInUserId,
                    task_title: modalTitle.trim(),
                    assigned_to: modalAssignee,
                    project_info: modalProject.trim() || "Unassigned",
                    work_date: workDate,
                    start_time: "00:00:00",
                    end_time: "00:00:00",
                    status: "pending",
                },
            ])
            .select();

        console.log("Inserted data:", data);
        console.log("Insert error:", error);

        if (error) {
            alert(error.message);
            return;
        }

        alert("Task added successfully");

        setModalTitle("");
        setModalAssignee("");
        setModalProject("");
        setShowAssignModal(false);

        await loadTasks();
    } catch (err) {
        console.error("Unexpected error:", err);
        alert("Unexpected error");
    }
};

    const removeTask = async (id: string) => {
    const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", Number(id));

    console.log("Delete error:", error);

    if (error) {
        alert(error.message);
        return;
    }

    setTasks((prev) => prev.filter((r) => r.id !== id));
};

    const addSlot = (id: string, hourIdx: number, val: number) =>
        setTasks((prev) =>
            prev.map((r) => {
                if (r.id !== id) return r;
                const currentTotal = sumSlots(r.hours[hourIdx]);
                if (currentTotal + val > MAX_HOUR_SECS) return r; // cap at 60 min
                return {
                    ...r,
                    hours: r.hours.map((slots, i) =>
                        i === hourIdx ? [...slots, val] : slots
                    ),
                    descriptions: r.descriptions.map((descs, i) =>
                        i === hourIdx ? [...descs, ""] : descs
                    ),
                };
            })
        );

    const removeSlot = (id: string, hourIdx: number, slotIdx: number) =>
        setTasks((prev) =>
            prev.map((r) => {
                if (r.id !== id) return r;
                return {
                    ...r,
                    hours: r.hours.map((slots, i) =>
                        i === hourIdx ? slots.filter((_, si) => si !== slotIdx) : slots
                    ),
                    descriptions: r.descriptions.map((descs, i) =>
                        i === hourIdx ? descs.filter((_, si) => si !== slotIdx) : descs
                    ),
                };
            })
        );

/** Convert a task's hours[][] and descriptions[][] into a flat TimeEntry[] for DB storage */
const buildTimeEntries = (task: Task): TimeEntry[] => {
    const entries: TimeEntry[] = [];
    task.hours.forEach((slots, hour) => {
        slots.forEach((duration, si) => {
            if (duration > 0) {
                entries.push({
                    hour,
                    duration,
                    description: task.descriptions[hour]?.[si] || "",
                });
            }
        });
    });
    return entries;
};

/** Compute start_time and end_time from the hours array */
const computeStartEnd = (task: Task): { start_time: string; end_time: string } => {
    let earliest = -1;
    let latest = -1;
    task.hours.forEach((slots, hour) => {
        if (slots.length > 0 && slots.some((v) => v > 0)) {
            if (earliest === -1) earliest = hour;
            latest = hour;
        }
    });
    if (earliest === -1) return { start_time: "00:00:00", end_time: "00:00:00" };
    return {
        start_time: `${pad(earliest)}:00:00`,
        end_time: `${pad(latest + 1)}:00:00`,
    };
};

const setStatus = async (id: string, status: TaskStatus, saveTimeData = false) => {
    const task = tasks.find((t) => t.id === id);
    const updatePayload: Record<string, unknown> = { status };

    if (saveTimeData && task) {
        updatePayload.time_entries = buildTimeEntries(task);
        const { start_time, end_time } = computeStartEnd(task);
        updatePayload.start_time = start_time;
        updatePayload.end_time = end_time;
    }

    const { error } = await supabase
        .from("tasks")
        .update(updatePayload)
        .eq("id", Number(id));

    console.log("Status update error:", error);

    if (error) {
        alert(error.message);
        return;
    }

    setTasks((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
};

    const setSlotDescription = (id: string, hourIdx: number, slotIdx: number, desc: string) =>
        setTasks((prev) =>
            prev.map((r) =>
                r.id === id
                    ? {
                        ...r,
                        descriptions: r.descriptions.map((descs, i) =>
                            i === hourIdx
                                ? descs.map((d, si) => (si === slotIdx ? desc : d))
                                : descs
                        ),
                    }
                    : r
            )
        );

    const goToToday = () => setDayOffset(0);

    // ── submit handler with per-slot duplicate detection ─────────────

    const canSubmit = useCallback(
        (task: Task) => {
            const hasTime = task.hours.some((slots) => slots.length > 0);
            // Every sub-slot that has time must also have a description
            const allDescsOk = task.hours.every(
                (slots, i) => slots.every((_, si) => task.descriptions[i]?.[si]?.trim().length > 0)
            );
            return hasTime && allDescsOk;
        },
        []
    );

    /** Check which hour indices have sub-slots missing a description */
    const getMissingDescSlots = (task: Task) =>
        task.hours
            .map((slots, i) =>
                slots.some((_, si) => !task.descriptions[i]?.[si]?.trim()) ? i : -1
            )
            .filter((i) => i >= 0);

    const handleSubmit = useCallback(
        (taskId: string) => {
            const task = tasks.find((t) => t.id === taskId);
            if (!task) return;

            // Mark that a submit was attempted (for validation display)
            setSubmitAttempted((prev) => ({ ...prev, [taskId]: true }));

            if (!canSubmit(task)) return;

            // Duplicate detection: check WITHIN this task
            // Group sub-slots by description and sum their time
            const descMap = new Map<string, { totalSecs: number; slots: string[] }>();
            task.hours.forEach((slots, i) => {
                slots.forEach((val, si) => {
                    if (val === 0) return;
                    const desc = task.descriptions[i]?.[si]?.trim().toLowerCase();
                    if (!desc) return;
                    const existing = descMap.get(desc);
                    if (existing) {
                        existing.totalSecs += val;
                        existing.slots.push(fmtHourLabel(i));
                    } else {
                        descMap.set(desc, {
                            totalSecs: val,
                            slots: [fmtHourLabel(i)],
                        });
                    }
                });
            });

            // Find descriptions that appear in multiple slots and exceed threshold
            const duplicates: { desc: string; combinedMins: number; slots: string[] }[] = [];
            descMap.forEach((info, desc) => {
                if (info.slots.length > 1 && info.totalSecs > DUPLICATE_THRESHOLD) {
                    duplicates.push({
                        desc,
                        combinedMins: Math.round(info.totalSecs / 60),
                        slots: info.slots,
                    });
                }
            });

            if (duplicates.length > 0) {
                setJustificationTaskId(taskId);
                setJustificationText("");
                setDuplicateInfo({
                    matchedTitles: duplicates.map(
                        (d) => `"${d.desc}" — ${d.combinedMins} min total (slots: ${d.slots.join(", ")})`
                    ),
                    totalMins: duplicates.reduce((s, d) => s + d.combinedMins, 0),
                });
                setShowJustificationModal(true);
                return;
            }

            // No duplicate issue — submit directly
            setStatus(taskId, "submitted", true);
        },
        [tasks, canSubmit]
    );

    const confirmJustification = () => {
        if (!justificationTaskId || !justificationText.trim()) return;
        setTasks((prev) =>
            prev.map((r) =>
                r.id === justificationTaskId
                    ? { ...r, status: "submitted" as TaskStatus, justification: justificationText.trim() }
                    : r
            )
        );
        // Save time entries to DB along with status
        setStatus(justificationTaskId, "submitted", true);
        setShowJustificationModal(false);
        setJustificationTaskId(null);
        setJustificationText("");
        setDuplicateInfo(null);
    };

    // grid columns differ by mode
    const gridCols = isAdmin
        ? `100px 180px 130px repeat(${HOURS_IN_DAY}, minmax(64px, 1fr)) 80px 100px 100px 40px`
        : `100px 180px repeat(${HOURS_IN_DAY}, minmax(64px, 1fr)) 80px 100px`;

    return (
        <div className="flex flex-col h-full">
            {/* ── Header bar ─────────────────────────────────────── */}
            <div className="flex items-center justify-between px-6 py-4">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-800">
                        Timesheet
                    </h1>
                    {/* User switcher in member mode */}
                    {!isAdmin && (
                        <div className="flex items-center mt-1 space-x-2 text-sm text-gray-500">
                            <User className="w-3.5 h-3.5" />
                            <span>Logged in as</span>
                            <select
                                value={currentUser}
                                onChange={(e) => setCurrentUser(e.target.value)}
                                className="font-semibold text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-indigo-400 outline-none cursor-pointer hover:text-indigo-600 transition-colors py-0.5 pr-1"
                            >
                                {TEAM_MEMBERS.map((m) => (
                                    <option key={m} value={m}>{m}</option>
                                ))}
                            </select>
                            <button
                                onClick={() => setCurrentUser(DEFAULT_USER)}
                                title="Switch user"
                                className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}
                </div>

                <div className="flex items-center space-x-3">
                    {/* Admin / Member toggle */}
                    <button
                        onClick={() => {
                            setIsAdmin(!isAdmin);
                            setFilterStatus("all");
                        }}
                        className={`flex items-center space-x-1.5 border rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${isAdmin
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200"
                            : "bg-white text-gray-600 hover:bg-gray-50 border-gray-300"
                            }`}
                    >
                        {isAdmin ? (
                            <ShieldCheck className="w-4 h-4" />
                        ) : (
                            <User className="w-4 h-4" />
                        )}
                        <span>{isAdmin ? "Admin View" : "My Tasks"}</span>
                    </button>

                    {/* Teammates (admin only) */}
                    {isAdmin && (
                        <button className="flex items-center space-x-1.5 border rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                            <Users className="w-4 h-4" />
                            <span>Teammates</span>
                            <ChevronRight className="w-3 h-3 rotate-90" />
                        </button>
                    )}

                    {/* View toggle */}
                    <div className="flex border rounded overflow-hidden">
                        <button className="p-1.5 bg-gray-100 text-gray-600">
                            <List className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 text-gray-400 hover:bg-gray-50">
                            <Calendar className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Day picker */}
                    <div className="flex items-center border rounded">
                        <button
                            onClick={goToToday}
                            className="px-3 py-1.5 text-sm text-gray-600 border-r hover:bg-gray-50 flex items-center space-x-1.5"
                        >
                            <Calendar className="w-4 h-4" />
                            <span>{dayLabel}</span>
                        </button>
                        <button
                            onClick={() => setDayOffset((p) => p - 1)}
                            className="px-2 py-1.5 text-gray-500 hover:bg-gray-50 border-r transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setDayOffset((p) => p + 1)}
                            className="px-2 py-1.5 text-gray-500 hover:bg-gray-50 transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Date subtitle ───────────────────────────────────── */}
            {isToday && (
                <div className="px-6 pb-2 text-sm text-gray-500">
                    {fmtFullDate(currentDay)}
                </div>
            )}

            {/* ── Timer Feature (only for members, when not admin) ──── */}
            {!isAdmin && (
                <div className="px-6 pb-4">
                    <TimeTrackerInput
                        onAddEntry={() => {}} // Not used when onTimerSave is provided
                        projects={["Frontend", "Backend", "Design", "Testing", "Documentation"]}
                        onCreateProject={() => {}}
                        onTimerSave={handleAddTimerEntry}
                    />
                </div>
            )}

            {/* ── Admin: filter bar | Member: summary banner ──────── */}
            {isAdmin ? (
                <div className="px-6 pb-3 flex items-center space-x-2">
                    <Filter className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-semibold text-gray-500 uppercase mr-1">
                        Filter:
                    </span>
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
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${filterStatus === f.key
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
                                ({statusCounts[f.key]})
                            </span>
                        </button>
                    ))}
                </div>
            ) : (
                /* Member: summary of their task statuses */
                <div className="px-6 pb-3">
                    <div className="flex items-center space-x-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg px-4 py-2.5 border border-blue-100">
                        <div className="flex items-center space-x-1.5 text-sm">
                            <ClipboardList className="w-4 h-4 text-indigo-500" />
                            <span className="font-medium text-gray-700">My Tasks:</span>
                            <span className="text-gray-600">{visibleTasks.length}</span>
                        </div>
                        <div className="w-px h-4 bg-blue-200" />
                        <div className="flex items-center space-x-1">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            <span className="text-xs text-gray-600">
                                {visibleTasks.filter((t) => t.status === "pending").length} pending
                            </span>
                        </div>
                        <div className="flex items-center space-x-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-xs text-gray-600">
                                {visibleTasks.filter((t) => t.status === "approved").length} approved
                            </span>
                        </div>
                        <div className="flex items-center space-x-1">
                            <span className="w-2 h-2 rounded-full bg-red-400" />
                            <span className="text-xs text-gray-600">
                                {visibleTasks.filter((t) => t.status === "rejected").length} rejected
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Half-day salary deduction warning ───────────────── */}
            {!isAdmin && visibleTasks.length > 0 && grandTotal < 18000 && (
                <div className="px-6 pb-3">
                    <div className="flex items-center space-x-3 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg px-4 py-3 border border-red-200 shadow-sm">
                        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-red-100 flex items-center justify-center">
                            <AlertTriangle className="w-5 h-5 text-red-500" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-red-700">
                                Half-Day Salary Deduction
                            </p>
                            <p className="text-xs text-red-600 mt-0.5">
                                Your total logged time is <span className="font-bold">{secsToHMS(grandTotal)}</span> — less than 5 hours.
                                A half-day salary will be deducted. Please log at least 5:00:00 to avoid deduction.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Table ───────────────────────────────────────────── */}
            <div className="px-6 flex-1 overflow-auto">
                <div className="bg-white border rounded shadow-sm overflow-x-auto">
                    {/* col headers */}
                    <div
                        className="grid bg-[#f7f7f7] border-b text-xs font-semibold text-gray-500 uppercase tracking-wider"
                        style={{ gridTemplateColumns: gridCols }}
                    >
                        <div className="px-3 py-3 sticky left-0 bg-[#f7f7f7] z-10">
                            Task ID
                        </div>
                        <div className="px-3 py-3">Title</div>
                        {isAdmin && <div className="px-3 py-3">Assigned To</div>}
                        {Array.from({ length: HOURS_IN_DAY }, (_, i) => (
                            <div
                                key={i}
                                className="px-1 py-3 text-center whitespace-nowrap text-[10px]"
                            >
                                {fmtHourLabel(i)}
                            </div>
                        ))}
                        <div className="px-2 py-3 text-center">Total</div>
                        <div className="px-2 py-3 text-center">Status</div>
                        {isAdmin && (
                            <div className="px-2 py-3 text-center">Actions</div>
                        )}
                        {isAdmin && <div />}
                    </div>

                    {/* empty state */}
                    {visibleTasks.length === 0 && (
                        <div className="py-12 text-center text-gray-400">
                            {isAdmin ? (
                                <>
                                    <ClipboardList className="w-10 h-10 mx-auto mb-3 stroke-1" />
                                    <p className="text-sm font-medium">No tasks yet</p>
                                    <p className="text-xs mt-1">
                                        Click &quot;Assign Task&quot; to assign work to team members
                                    </p>
                                </>
                            ) : (
                                <>
                                    <Clock className="w-10 h-10 mx-auto mb-3 stroke-1" />
                                    <p className="text-sm font-medium">No tasks assigned to you</p>
                                    <p className="text-xs mt-1">
                                        Your admin will assign tasks here
                                    </p>
                                </>
                            )}
                        </div>
                    )}

                    {/* task rows */}
                    {visibleTasks.map((task) => {
                        const sc = STATUS_CONFIG[task.status];
                        return (
                            <>
                                <div
                                    key={task.id}
                                    className={`grid border-b last:border-b-0 items-center group hover:bg-blue-50/30 transition-colors ${!isAdmin && task.status === "rejected"
                                        ? "bg-red-50/30"
                                        : !isAdmin && task.status === "approved"
                                            ? "bg-emerald-50/20"
                                            : ""
                                        }`}
                                    style={{ gridTemplateColumns: gridCols }}
                                >
                                    {/* Task ID */}
                                    <div className="px-3 py-2.5 sticky left-0 bg-white z-10 group-hover:bg-blue-50/30">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-mono font-semibold border border-indigo-200">
                                            {task.taskId}
                                        </span>
                                    </div>

                                    {/* Title */}
                                    <div className="px-3 py-2.5">
                                        <span className="text-sm text-gray-800 font-medium truncate block">
                                            {task.title}
                                        </span>
                                        <span className="text-[10px] text-gray-400">
                                            {task.project}
                                        </span>
                                    </div>

                                    {/* Assigned To (admin only) */}
                                    {isAdmin && (
                                        <div className="px-3 py-2.5">
                                            <div className="flex items-center space-x-1.5">
                                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                                                    {task.assignedTo
                                                        .split(" ")
                                                        .map((w) => w[0])
                                                        .join("")}
                                                </div>
                                                <span className="text-xs text-gray-700 truncate">
                                                    {task.assignedTo}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* hour cells — multi-slot chips + per-slot description */}
                                    {task.hours.map((slots, i) => {
                                        const hourTotal = sumSlots(slots);
                                        const canAdd = hourTotal < MAX_HOUR_SECS;
                                        const isLocked = task.status === "approved" || task.status === "submitted";
                                        // Which TIME_OPTIONS can still fit?
                                        const availableOpts = TIME_OPTIONS.filter(
                                            (opt) => opt.value > 0 && hourTotal + opt.value <= MAX_HOUR_SECS
                                        );
                                        return (
                                            <div key={i} className="px-0.5 py-1">
                                                {isAdmin ? (
                                                    /* Admin: read-only chips */
                                                    <div className="space-y-0.5">
                                                        {slots.length === 0 && (
                                                            <div className="w-full text-center text-xs py-1.5 text-gray-400">—</div>
                                                        )}
                                                        {slots.map((val, si) => (
                                                            <div key={si} className="flex items-center gap-0.5 px-1 py-0.5 bg-indigo-50/60 rounded border border-indigo-100">
                                                                <span className="text-[9px] text-indigo-700 font-medium tabular-nums">
                                                                    {val >= 3600 ? "1 hr" : `${val / 60}m`}
                                                                </span>
                                                                {task.descriptions[i]?.[si]?.trim() && (
                                                                    <span className="text-[8px] text-gray-500 truncate" title={task.descriptions[i][si]}>
                                                                        · {task.descriptions[i][si].length > 12
                                                                            ? task.descriptions[i][si].slice(0, 12) + "…"
                                                                            : task.descriptions[i][si]}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))}
                                                        {slots.length > 0 && (
                                                            <div className="text-[9px] text-center text-gray-400 tabular-nums">
                                                                {hourTotal >= 3600 ? "1:00:00" : `${Math.floor(hourTotal / 60)}m`}
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    /* Member: chip-based additive UI */
                                                    <div className="space-y-0.5">
                                                        {slots.map((val, si) => (
                                                            <div key={si} className="space-y-0.5">
                                                                <div className={`flex items-center justify-between px-1 py-0.5 rounded border text-[9px] ${isLocked
                                                                        ? "bg-gray-50 border-gray-100 text-gray-400"
                                                                        : "bg-blue-50 border-blue-200 text-blue-700"
                                                                    }`}>
                                                                    <span className="font-medium tabular-nums">
                                                                        {val >= 3600 ? "1 hr" : `${val / 60}m`}
                                                                    </span>
                                                                    {!isLocked && (
                                                                        <button
                                                                            onClick={() => removeSlot(task.id, i, si)}
                                                                            className="ml-0.5 text-blue-400 hover:text-red-500 transition-colors leading-none"
                                                                            title="Remove"
                                                                        >
                                                                            ×
                                                                        </button>
                                                                    )}
                                                                </div>
                                                                {/* Description input per sub-slot */}
                                                                {!isLocked && (
                                                                    <input
                                                                        type="text"
                                                                        value={task.descriptions[i]?.[si] || ""}
                                                                        onChange={(e) => setSlotDescription(task.id, i, si, e.target.value)}
                                                                        placeholder="desc…"
                                                                        className={`w-full px-1 py-0.5 text-[9px] border rounded outline-none transition-all ${submitAttempted[task.id] && !task.descriptions[i]?.[si]?.trim()
                                                                                ? "border-red-400 bg-red-50/50 placeholder:text-red-300"
                                                                                : "border-gray-200 bg-white focus:border-indigo-400 placeholder:text-gray-400"
                                                                            }`}
                                                                    />
                                                                )}
                                                                {/* Read-only desc for submitted/approved */}
                                                                {isLocked && task.descriptions[i]?.[si]?.trim() && (
                                                                    <div className="px-1 py-0.5 bg-gray-50 rounded text-[8px] text-gray-500 border border-gray-100 truncate" title={task.descriptions[i][si]}>
                                                                        {task.descriptions[i][si].length > 20
                                                                            ? task.descriptions[i][si].slice(0, 20) + "…"
                                                                            : task.descriptions[i][si]}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                        {/* Add slot button */}
                                                        {!isLocked && canAdd && availableOpts.length > 0 && (
                                                            <select
                                                                value=""
                                                                onChange={(e) => {
                                                                    const v = Number(e.target.value);
                                                                    if (v > 0) addSlot(task.id, i, v);
                                                                }}
                                                                className="w-full text-center text-[9px] py-1 border border-dashed border-gray-300 rounded outline-none cursor-pointer bg-white hover:border-indigo-400 hover:bg-indigo-50/30 text-gray-400 hover:text-indigo-500 transition-all appearance-none"
                                                            >
                                                                <option value="">+ add</option>
                                                                {availableOpts.map((opt) => (
                                                                    <option key={opt.value} value={opt.value}>
                                                                        {opt.label}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        )}
                                                        {/* Show nothing or dash when empty and locked */}
                                                        {slots.length === 0 && isLocked && (
                                                            <div className="w-full text-center text-xs py-1.5 text-gray-400">—</div>
                                                        )}
                                                        {/* Show nothing or dash when empty and unlocked (the select above handles it) */}
                                                        {slots.length === 0 && !isLocked && !canAdd && (
                                                            <div className="w-full text-center text-xs py-1.5 text-gray-400">—</div>
                                                        )}
                                                        {/* Hour total when there are multiple slots */}
                                                        {slots.length > 1 && (
                                                            <div className="text-[9px] text-center text-gray-400 tabular-nums border-t border-gray-100 pt-0.5">
                                                                Σ {hourTotal >= 3600 ? "1:00:00" : `${Math.floor(hourTotal / 60)}m`}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* row total */}
                                    <div className="text-center text-sm font-medium text-gray-700 tabular-nums">
                                        {secsToHMS(rowTotal(task))}
                                    </div>

                                    {/* status badge */}
                                    <div className="px-2 py-2.5 flex justify-center">
                                        <span
                                            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${sc.bg} ${sc.text}`}
                                        >
                                            <span
                                                className={`w-1.5 h-1.5 rounded-full ${sc.dot}`}
                                            />
                                            <span>{sc.label}</span>
                                        </span>
                                    </div>

                                    {/* member: description + submit (shown below via a second sub-row) */}

                                    {/* admin actions */}
                                    {isAdmin && (
                                        <div className="px-1 py-2.5 flex items-center justify-center space-x-1">
                                            <button
                                                onClick={() =>
                                                    setStatus(task.id, "approved")
                                                }
                                                title="Approve"
                                                className={`p-1.5 rounded transition-all ${task.status === "approved"
                                                    ? "bg-emerald-100 text-emerald-600"
                                                    : "text-gray-400 hover:bg-emerald-50 hover:text-emerald-600"
                                                    }`}
                                            >
                                                <Check className="w-4 h-4 stroke-[2.5]" />
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setStatus(task.id, "rejected")
                                                }
                                                title="Reject"
                                                className={`p-1.5 rounded transition-all ${task.status === "rejected"
                                                    ? "bg-red-100 text-red-600"
                                                    : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                                                    }`}
                                            >
                                                <ShieldX className="w-4 h-4 stroke-[2.5]" />
                                            </button>
                                        </div>
                                    )}

                                    {/* remove (admin only) */}
                                    {isAdmin && (
                                        <div className="flex items-center justify-center">
                                            <button
                                                onClick={() => removeTask(task.id)}
                                                className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* ── Member submit row ── */}
                                {!isAdmin && task.status !== "approved" && task.status !== "submitted" && (
                                    <div className="border-b last:border-b-0 px-4 py-2.5 bg-gradient-to-r from-slate-50 to-gray-50">
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                {submitAttempted[task.id] && getMissingDescSlots(task).length > 0 && (
                                                    <p className="text-xs text-red-500 flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" />
                                                        Add description for each time slot ({getMissingDescSlots(task).map(i => fmtHourLabel(i)).join(", ")})
                                                    </p>
                                                )}
                                                {submitAttempted[task.id] && !task.hours.some((slots) => slots.length > 0) && (
                                                    <p className="text-xs text-red-500 flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" />
                                                        Select time for at least one hour slot
                                                    </p>
                                                )}
                                                {!submitAttempted[task.id] && (
                                                    <p className="text-xs text-gray-400 flex items-center gap-1">
                                                        <FileText className="w-3 h-3" />
                                                        Select time and add description for each slot, then submit
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => handleSubmit(task.id)}
                                                className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all flex-shrink-0 ${canSubmit(task)
                                                    ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md"
                                                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                                                    }`}
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                                <span>Submit</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Show justification if present (both views) */}
                                {task.justification && (
                                    <div className="border-b last:border-b-0 px-4 py-2 bg-amber-50/50">
                                        <div className="flex items-center gap-2 text-xs text-amber-600">
                                            <AlertTriangle className="w-3.5 h-3.5" />
                                            <span className="font-medium">Duplicate Justification:</span>
                                            <span>{task.justification}</span>
                                        </div>
                                    </div>
                                )}
                            </>
                        );
                    })}

                    {/* ── Totals row ─────────────────────────────────── */}
                    {visibleTasks.length > 0 && (
                        <div
                            className="grid bg-[#faf5ff] border-t text-sm font-semibold text-gray-600"
                            style={{ gridTemplateColumns: gridCols }}
                        >
                            <div className={`px-3 py-3 sticky left-0 bg-[#faf5ff] z-10 ${isAdmin ? "col-span-3" : "col-span-2"}`}>
                                Total:
                            </div>
                            {colTotals.map((t, i) => (
                                <div
                                    key={i}
                                    className="px-1 py-3 text-center tabular-nums text-xs"
                                >
                                    {secsToHMS(t)}
                                </div>
                            ))}
                            <div className="px-2 py-3 text-center tabular-nums text-gray-800">
                                {secsToHMS(grandTotal)}
                            </div>
                            <div />
                            {isAdmin && <div />}
                            {isAdmin && <div />}
                        </div>
                    )}
                </div>

                {/* ── Actions ──────────────────────────────────────── */}
                <div className="flex items-center space-x-4 mt-4 mb-8">
                    {isAdmin ? (
                        /* Admin: can assign tasks */
                        <button
                            onClick={() => setShowAssignModal(true)}
                            className="flex items-center space-x-1.5 bg-indigo-600 text-white rounded px-4 py-2 text-sm font-medium hover:bg-indigo-700 shadow-sm hover:shadow-md transition-all"
                        >
                            <UserPlus className="w-4 h-4" />
                            <span>Assign Task</span>
                        </button>
                    ) : (
                        /* Member: no assign button, just save */
                        <div className="text-xs text-gray-400 flex items-center space-x-1.5">
                            <Clock className="w-4 h-4" />
                            <span>Log your time in the cells above. Admin will review and approve.</span>
                        </div>
                    )}

                    <button className="flex items-center space-x-1.5 border rounded px-4 py-2 text-sm text-gray-600 hover:bg-white hover:shadow-sm transition-all">
                        <Save className="w-4 h-4" />
                        <span>Save as template</span>
                    </button>
                </div>
            </div>

            {/* ── Assign Task Modal (admin only) ──────────────────── */}
            {showAssignModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setShowAssignModal(false)}
                    />
                    <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                        {/* header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-indigo-50 to-purple-50">
                            <div className="flex items-center space-x-2">
                                <ClipboardList className="w-5 h-5 text-indigo-600" />
                                <h2 className="text-lg font-semibold text-gray-800">
                                    Assign New Task
                                </h2>
                            </div>
                            <button
                                onClick={() => setShowAssignModal(false)}
                                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* body */}
                        <div className="px-6 py-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Task Title{" "}
                                    <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={modalTitle}
                                    onChange={(e) =>
                                        setModalTitle(e.target.value)
                                    }
                                    placeholder="e.g. Design homepage mockup"
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Assign To{" "}
                                    <span className="text-red-400">*</span>
                                </label>
                                <select
                                    value={modalAssignee}
                                    onChange={(e) =>
                                        setModalAssignee(e.target.value)
                                    }
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all bg-white"
                                >
                                    <option value="">
                                        Select team member...
                                    </option>
                                    {TEAM_MEMBERS.map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Project{" "}
                                    <span className="text-gray-400 font-normal">
                                        (optional)
                                    </span>
                                </label>
                                <input
                                    type="text"
                                    value={modalProject}
                                    onChange={(e) =>
                                        setModalProject(e.target.value)
                                    }
                                    placeholder="e.g. Website Redesign"
                                    className="w-full px-3 py-2 border rounded-lg text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                                />
                            </div>
                        </div>

                        {/* footer */}
                        <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
                            <button
                                onClick={() => setShowAssignModal(false)}
                                className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={assignTask}
                                disabled={
                                    !modalTitle.trim() || !modalAssignee
                                }
                                className="px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
                            >
                                <span className="flex items-center space-x-1.5">
                                    <PlusCircle className="w-4 h-4" />
                                    <span>Assign Task</span>
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Justification Modal (duplicate detection) ────────── */}
            {showJustificationModal && duplicateInfo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setShowJustificationModal(false)}
                    />
                    <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
                        {/* header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-amber-50 to-orange-50">
                            <div className="flex items-center space-x-2">
                                <AlertTriangle className="w-5 h-5 text-amber-600" />
                                <h2 className="text-lg font-semibold text-gray-800">
                                    Duplicate Work Detected
                                </h2>
                            </div>
                            <button
                                onClick={() => setShowJustificationModal(false)}
                                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* body */}
                        <div className="px-6 py-5 space-y-4">
                            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2">
                                <p className="text-sm text-amber-800 font-medium">
                                    Similar work entries found with a combined total of{" "}
                                    <span className="font-bold">{duplicateInfo.totalMins} minutes</span> (exceeds 30-minute threshold).
                                </p>
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-amber-700">Matching tasks:</p>
                                    {duplicateInfo.matchedTitles.map((t, i) => (
                                        <div key={i} className="flex items-center gap-1.5 text-xs text-amber-700">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                            <span>{t}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Justification <span className="text-red-400">*</span>
                                </label>
                                <textarea
                                    value={justificationText}
                                    onChange={(e) => setJustificationText(e.target.value)}
                                    placeholder="Please explain why this additional time is being logged for similar work..."
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all resize-none placeholder:text-gray-400"
                                />
                            </div>
                        </div>

                        {/* footer */}
                        <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
                            <button
                                onClick={() => setShowJustificationModal(false)}
                                className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmJustification}
                                disabled={!justificationText.trim()}
                                className="px-5 py-2 rounded-lg text-sm font-medium bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Send className="w-4 h-4" />
                                    <span>Submit with Justification</span>
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
