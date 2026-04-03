"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Minus,
    Plus,
    Users,
    Calendar as CalendarIcon,
    Settings,
    X,
    Trash2,
} from "lucide-react";
import {
    AddTimeEntryModal,
    CalendarTimeEntry,
} from "@/components/add-time-entry-modal";

// ── helpers ──────────────────────────────────────────────────────────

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

function pad(n: number) {
    return n.toString().padStart(2, "0");
}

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

const DAY_NAMES_SHORT = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const MONTH_NAMES_FULL = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const ENTRY_COLORS = [
    "#03a9f4", "#4caf50", "#ff9800", "#e91e63",
    "#9c27b0", "#00bcd4", "#ff5722", "#607d8b",
];

function colorForProject(project: string): string {
    let hash = 0;
    for (let i = 0; i < project.length; i++) {
        hash = project.charCodeAt(i) + ((hash << 5) - hash);
    }
    return ENTRY_COLORS[Math.abs(hash) % ENTRY_COLORS.length];
}

// Returns a 6-row x 7-col grid of dates for the month calendar
function getMonthGrid(year: number, month: number): (Date | null)[][] {
    const first = new Date(year, month, 1);
    let startDay = first.getDay() - 1; // Monday = 0
    if (startDay < 0) startDay = 6;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid: (Date | null)[][] = [];
    let day = 1 - startDay;
    for (let row = 0; row < 6; row++) {
        const week: (Date | null)[] = [];
        for (let col = 0; col < 7; col++) {
            if (day >= 1 && day <= daysInMonth) {
                week.push(new Date(year, month, day));
            } else {
                // Show overflow dates from prev/next month
                week.push(new Date(year, month, day));
            }
            day++;
        }
        grid.push(week);
    }
    return grid;
}

// ── Settings Modal ───────────────────────────────────────────────────

function CalendarSettingsModal({
    open,
    onClose,
    workingDaysOnly,
    onToggleWorkingDays,
    googleConnected,
    onToggleGoogle,
    outlookConnected,
    onToggleOutlook,
}: {
    open: boolean;
    onClose: () => void;
    workingDaysOnly: boolean;
    onToggleWorkingDays: () => void;
    googleConnected: boolean;
    onToggleGoogle: () => void;
    outlookConnected: boolean;
    onToggleOutlook: () => void;
}) {
    if (!open) return null;
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-lg shadow-xl w-full max-w-[520px] mx-4"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-4">
                    <h2 className="text-xl font-normal text-gray-800">
                        Calendar settings
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="border-b border-gray-200" />

                {/* Body */}
                <div className="px-6 py-5 space-y-5">
                    {/* Show working days only */}
                    <label className="flex items-center gap-3 cursor-pointer">
                        <button
                            onClick={onToggleWorkingDays}
                            className={`relative w-11 h-6 rounded-full transition-colors ${workingDaysOnly ? "bg-[#03a9f4]" : "bg-gray-300"
                                }`}
                        >
                            <span
                                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${workingDaysOnly ? "translate-x-5" : ""
                                    }`}
                            />
                        </button>
                        <span className="text-sm text-gray-700">
                            Show working days only
                        </span>
                    </label>

                    <div className="border-b border-gray-200" />

                    {/* Google Calendar */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden">
                                <svg viewBox="0 0 48 48" className="w-8 h-8">
                                    <rect x="6" y="6" width="36" height="36" rx="3" fill="#4285F4" />
                                    <rect x="10" y="16" width="28" height="24" rx="1" fill="white" />
                                    <text x="24" y="34" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#4285F4">31</text>
                                </svg>
                            </div>
                            <div>
                                <div className="text-sm font-semibold text-gray-800">
                                    Google Calendar
                                </div>
                                <div className="text-xs text-gray-500">
                                    {googleConnected
                                        ? "Connected to your Google account"
                                        : "Connect Clockify to your Google account"}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onToggleGoogle}
                            className={`px-4 py-1.5 text-xs font-bold border-2 rounded transition-colors tracking-wider ${googleConnected
                                ? "text-red-500 border-red-500 hover:bg-red-50"
                                : "text-[#03a9f4] border-[#03a9f4] hover:bg-blue-50"
                                }`}
                        >
                            {googleConnected ? "DISCONNECT" : "CONNECT"}
                        </button>
                    </div>

                    {/* Outlook Calendar */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden">
                                <svg viewBox="0 0 48 48" className="w-8 h-8">
                                    <rect x="6" y="6" width="36" height="36" rx="3" fill="#0078D4" />
                                    <circle cx="20" cy="26" r="8" fill="white" />
                                    <text x="20" y="30" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0078D4">O</text>
                                    <rect x="28" y="14" width="12" height="20" rx="1" fill="white" opacity="0.8" />
                                </svg>
                            </div>
                            <div>
                                <div className="text-sm font-semibold text-gray-800">
                                    Outlook Calendar
                                </div>
                                <div className="text-xs text-gray-500">
                                    {outlookConnected
                                        ? "Connected to your Microsoft account"
                                        : "Connect Clockify to your Microsoft account"}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onToggleOutlook}
                            className={`px-4 py-1.5 text-xs font-bold border-2 rounded transition-colors tracking-wider ${outlookConnected
                                ? "text-red-500 border-red-500 hover:bg-red-50"
                                : "text-[#03a9f4] border-[#03a9f4] hover:bg-blue-50"
                                }`}
                        >
                            {outlookConnected ? "DISCONNECT" : "CONNECT"}
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200" />
                <div className="flex justify-end px-6 py-4">
                    <button
                        onClick={onClose}
                        className="px-8 py-2 text-sm font-semibold text-white bg-[#03a9f4] hover:bg-[#0299e0] rounded transition-colors"
                    >
                        CLOSE
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Teammates Dropdown ───────────────────────────────────────────────

interface TeamMember {
    id: string;
    name: string;
    initials: string;
    color: string;
    role: string;
}

const TEAM_MEMBERS: TeamMember[] = [
    { id: "1", name: "John (You)", initials: "JD", color: "#9c27b0", role: "Admin" },
    { id: "2", name: "John Smith", initials: "JS", color: "#4caf50", role: "Member" },
    { id: "3", name: "Sarah Johnson", initials: "SJ", color: "#f44336", role: "Member" },
    { id: "4", name: "Mike Wilson", initials: "MW", color: "#ff9800", role: "Member" },
    { id: "5", name: "Emily Davis", initials: "ED", color: "#03a9f4", role: "Member" },
];

function TeammatesDropdown({
    open,
    onClose,
    selectedIds,
    onToggleMember,
    onSelectAll,
}: {
    open: boolean;
    onClose: () => void;
    selectedIds: Set<string>;
    onToggleMember: (id: string) => void;
    onSelectAll: () => void;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [search, setSearch] = useState("");

    useEffect(() => {
        if (!open) return;
        function handleClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                onClose();
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open, onClose]);

    if (!open) return null;

    const filtered = TEAM_MEMBERS.filter((m) =>
        m.name.toLowerCase().includes(search.toLowerCase()),
    );
    const allSelected = TEAM_MEMBERS.every((m) => selectedIds.has(m.id));

    return (
        <div
            ref={ref}
            className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 z-50 w-[280px]"
        >
            {/* Search */}
            <div className="p-2 border-b border-gray-200">
                <input
                    type="text"
                    placeholder="Search team members..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 placeholder:text-gray-400"
                />
            </div>

            {/* Select All */}
            <button
                onClick={onSelectAll}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 border-b border-gray-100"
            >
                <div
                    className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${allSelected
                        ? "bg-[#03a9f4] border-[#03a9f4]"
                        : "border-gray-300"
                        }`}
                >
                    {allSelected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                    )}
                </div>
                <span className="text-gray-700 font-medium">Select All</span>
            </button>

            {/* Members */}
            <div className="max-h-[240px] overflow-y-auto py-1">
                {filtered.map((member) => {
                    const isSelected = selectedIds.has(member.id);
                    return (
                        <button
                            key={member.id}
                            onClick={() => onToggleMember(member.id)}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
                        >
                            <div
                                className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${isSelected
                                    ? "bg-[#03a9f4] border-[#03a9f4]"
                                    : "border-gray-300"
                                    }`}
                            >
                                {isSelected && (
                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </div>
                            <div
                                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                                style={{ backgroundColor: member.color }}
                            >
                                {member.initials}
                            </div>
                            <div className="flex-1 text-left">
                                <div className="text-gray-800 text-sm">
                                    {member.name}
                                </div>
                                <div className="text-gray-400 text-[11px]">
                                    {member.role}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ── Date Picker Dropdown ─────────────────────────────────────────────

function DatePickerDropdown({
    open,
    onClose,
    onSelectDate,
    currentDate,
}: {
    open: boolean;
    onClose: () => void;
    onSelectDate: (d: Date) => void;
    currentDate: Date;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const today = useMemo(() => new Date(), []);

    const [leftMonth, setLeftMonth] = useState(currentDate.getMonth());
    const [leftYear, setLeftYear] = useState(currentDate.getFullYear());

    // Right month is always leftMonth + 1
    const rightMonth = leftMonth === 11 ? 0 : leftMonth + 1;
    const rightYear = leftMonth === 11 ? leftYear + 1 : leftYear;

    // Reset when opening
    useEffect(() => {
        if (open) {
            setLeftMonth(currentDate.getMonth());
            setLeftYear(currentDate.getFullYear());
        }
    }, [open, currentDate]);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        function handleClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                onClose();
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open, onClose]);

    if (!open) return null;

    const leftGrid = getMonthGrid(leftYear, leftMonth);
    const rightGrid = getMonthGrid(rightYear, rightMonth);

    const prevMonth = () => {
        if (leftMonth === 0) {
            setLeftMonth(11);
            setLeftYear((y) => y - 1);
        } else {
            setLeftMonth((m) => m - 1);
        }
    };
    const nextMonth = () => {
        if (leftMonth === 11) {
            setLeftMonth(0);
            setLeftYear((y) => y + 1);
        } else {
            setLeftMonth((m) => m + 1);
        }
    };

    const quickOptions = [
        {
            label: "Today",
            action: () => {
                onSelectDate(new Date());
                onClose();
            },
        },
        {
            label: "Yesterday",
            action: () => {
                onSelectDate(addDays(new Date(), -1));
                onClose();
            },
        },
        {
            label: "This week",
            action: () => {
                onSelectDate(startOfWeek(new Date()));
                onClose();
            },
        },
        {
            label: "Last week",
            action: () => {
                onSelectDate(startOfWeek(addDays(new Date(), -7)));
                onClose();
            },
        },
    ];

    const renderMonthGrid = (
        grid: (Date | null)[][],
        monthNum: number,
    ) => (
        <table className="w-full text-xs">
            <thead>
                <tr>
                    {DAY_NAMES_SHORT.map((d) => (
                        <th
                            key={d}
                            className="py-1 text-center font-semibold text-gray-500 w-8"
                        >
                            {d}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {grid.map((week, wi) => (
                    <tr key={wi}>
                        {week.map((date, di) => {
                            if (!date) return <td key={di} />;
                            const isCurrentMonth = date.getMonth() === monthNum;
                            const isToday = isSameDay(date, today);
                            const isSelected = isSameDay(date, currentDate);
                            return (
                                <td key={di} className="text-center p-0">
                                    <button
                                        onClick={() => {
                                            onSelectDate(date);
                                            onClose();
                                        }}
                                        className={`w-7 h-7 rounded-full text-xs transition-colors ${isSelected
                                            ? "bg-[#3b86c8] text-white font-bold"
                                            : isToday
                                                ? "bg-blue-100 text-blue-700 font-semibold"
                                                : isCurrentMonth
                                                    ? "text-gray-700 hover:bg-gray-100"
                                                    : "text-gray-300"
                                            }`}
                                    >
                                        {date.getDate()}
                                    </button>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );

    return (
        <div
            ref={ref}
            className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-200 z-50 flex"
            style={{ minWidth: 540 }}
        >
            {/* Quick options */}
            <div className="w-[130px] border-r border-gray-200 py-2">
                {quickOptions.map((opt) => (
                    <button
                        key={opt.label}
                        onClick={opt.action}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-[#03a9f4] hover:text-white transition-colors"
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Two month calendars */}
            <div className="flex flex-1 p-3 gap-4">
                {/* Left month */}
                <div className="flex-1">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <button
                            onClick={prevMonth}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-semibold text-gray-700">
                            {MONTH_NAMES_FULL[leftMonth].slice(0, 3)} {leftYear}
                        </span>
                        <div className="w-4" />
                    </div>
                    {renderMonthGrid(leftGrid, leftMonth)}
                </div>

                {/* Right month */}
                <div className="flex-1">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <div className="w-4" />
                        <span className="text-sm font-semibold text-gray-700">
                            {MONTH_NAMES_FULL[rightMonth].slice(0, 3)} {rightYear}
                        </span>
                        <button
                            onClick={nextMonth}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                    {renderMonthGrid(rightGrid, rightMonth)}
                </div>
            </div>
        </div>
    );
}

// ── Main Calendar View ───────────────────────────────────────────────

type ViewMode = "week" | "day";

export function CalendarView() {
    const today = useMemo(() => new Date(), []);
    const [viewMode, setViewMode] = useState<ViewMode>("week");
    const [weekOffset, setWeekOffset] = useState(0);
    const [dayOffset, setDayOffset] = useState(0);
    const [entries, setEntries] = useState<CalendarTimeEntry[]>([]);
    const [projects] = useState<string[]>([
        "demo", "project-1", "clockify-clone", "design", "meeting",
    ]);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [clickedDate, setClickedDate] = useState<Date>(new Date());
    const [clickedHour, setClickedHour] = useState<number>(9);

    // Settings modal + state
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [workingDaysOnly, setWorkingDaysOnly] = useState(false);
    const [googleConnected, setGoogleConnected] = useState(false);
    const [outlookConnected, setOutlookConnected] = useState(false);

    // Date picker dropdown
    const [datePickerOpen, setDatePickerOpen] = useState(false);

    // Teammates dropdown
    const [teammatesOpen, setTeammatesOpen] = useState(false);
    const [selectedTeammates, setSelectedTeammates] = useState<Set<string>>(
        () => new Set(["1"]), // self selected by default
    );

    // Selected entry for popup
    const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

    // Drag state
    const [draggedEntryId, setDraggedEntryId] = useState<string | null>(null);
    const [draggedEntry, setDraggedEntry] = useState<CalendarTimeEntry | null>(null);
    const [isResizing, setIsResizing] = useState(false);

    // Current week reference
    const weekStart = useMemo(
        () => addDays(startOfWeek(today), weekOffset * 7),
        [today, weekOffset],
    );

    const weekDates = useMemo(
        () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
        [weekStart],
    );

    // Current day reference (for Day view)
    const currentDay = useMemo(
        () => addDays(today, dayOffset),
        [today, dayOffset],
    );

    // The dates to show in grid — 7 for week (or 5 if workingDaysOnly), 1 for day
    const visibleDates = useMemo(() => {
        if (viewMode === "day") return [currentDay];
        if (workingDaysOnly) return weekDates.slice(0, 5); // Mon-Fri
        return weekDates;
    }, [viewMode, weekDates, currentDay, workingDaysOnly]);

    // Visible hours 0-23
    const hours = useMemo(
        () => Array.from({ length: 24 }, (_, i) => i),
        [],
    );

    // Range label for toolbar
    const rangeLabel = useMemo(() => {
        if (viewMode === "day") {
            if (dayOffset === 0) return "Today";
            return `${formatDDMMYYYY(currentDay)} - ${formatDDMMYYYY(currentDay)}`;
        }
        if (weekOffset === 0) return "This week";
        const s = weekDates[0];
        const e = weekDates[6];
        return `${formatDDMMYYYY(s)} - ${formatDDMMYYYY(e)}`;
    }, [viewMode, weekDates, weekOffset, dayOffset, currentDay]);

    // Total hours per visible day column
    const dayTotals = useMemo(() => {
        return visibleDates.map((wd) => {
            const dayKey = `${wd.getFullYear()}-${pad(wd.getMonth() + 1)}-${pad(wd.getDate())}`;
            const dayEntries = entries.filter((e) => e.date === dayKey);
            let totalMins = 0;
            for (const e of dayEntries) {
                const [sh, sm] = e.startTime.split(":").map(Number);
                const [eh, em] = e.endTime.split(":").map(Number);
                totalMins += eh * 60 + em - (sh * 60 + sm);
            }
            const h = Math.floor(totalMins / 60);
            const m = totalMins % 60;
            return `${pad(h)}:${pad(m)}:00`;
        });
    }, [visibleDates, entries]);

    const handleCellClick = (date: Date, hour: number) => {
        setClickedDate(date);
        setClickedHour(hour);
        setModalOpen(true);
    };

    const handleAddEntry = (entry: CalendarTimeEntry) => {
        setEntries((prev) => [...prev, entry]);
    };

    const handleDeleteEntry = (id: string) => {
        setEntries((prev) => prev.filter((e) => e.id !== id));
        setSelectedEntryId(null);
    };

    const getEntriesForCell = (date: Date, hour: number) => {
        const dayKey = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
        return entries.filter((e) => {
            if (e.date !== dayKey) return false;
            const [sh] = e.startTime.split(":").map(Number);
            return sh === hour;
        });
    };

    // ── Drag and drop handlers ────────────────────────
    const handleDragStart = (e: React.DragEvent, entry: CalendarTimeEntry) => {
        setDraggedEntryId(entry.id);
        setDraggedEntry(entry);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("application/json", JSON.stringify(entry));
    };

    const handleDragEnd = () => {
        setDraggedEntryId(null);
        setDraggedEntry(null);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleDropOnCell = (e: React.DragEvent, targetDate: Date, targetHour: number) => {
        e.preventDefault();
        
        if (!draggedEntry) return;

        // Calculate new start time
        const minute = draggedEntry.startTime.split(":")[1];
        const newStartTime = `${pad(targetHour)}:${minute}`;

        // Calculate new end time based on duration
        const [sh, sm] = draggedEntry.startTime.split(":").map(Number);
        const [eh, em] = draggedEntry.endTime.split(":").map(Number);
        const durationMins = (eh * 60 + em) - (sh * 60 + sm);
        const newEndHour = Math.min(Math.floor((targetHour * 60 + parseInt(minute) + durationMins) / 60), 23);
        const newEndMin = (targetHour * 60 + parseInt(minute) + durationMins) % 60;
        const newEndTime = `${pad(newEndHour)}:${pad(newEndMin)}`;

        // Update the entry with new date and time
        setEntries((prev) =>
            prev.map((e) => {
                if (e.id === draggedEntry.id) {
                    return {
                        ...e,
                        date: `${targetDate.getFullYear()}-${pad(targetDate.getMonth() + 1)}-${pad(targetDate.getDate())}`,
                        startTime: newStartTime,
                        endTime: newEndTime,
                    };
                }
                return e;
            })
        );

        setDraggedEntryId(null);
        setDraggedEntry(null);
    };

    // Navigation
    const goPrev = () => {
        if (viewMode === "week") setWeekOffset((w) => w - 1);
        else setDayOffset((d) => d - 1);
    };
    const goNext = () => {
        if (viewMode === "week") setWeekOffset((w) => w + 1);
        else setDayOffset((d) => d + 1);
    };

    // Handle date picker selection
    const handleDatePickerSelect = (d: Date) => {
        if (viewMode === "day") {
            const diffMs = d.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
            const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
            setDayOffset(diffDays);
        } else {
            const ws = startOfWeek(d);
            const todayWs = startOfWeek(today);
            const diffMs = ws.getTime() - todayWs.getTime();
            const diffWeeks = Math.round(diffMs / (1000 * 60 * 60 * 24 * 7));
            setWeekOffset(diffWeeks);
        }
    };

    // Day name for day view header
    const dayViewHeader = useMemo(() => {
        const dayIdx = (currentDay.getDay() + 6) % 7; // Monday = 0
        return `${DAY_NAMES[dayIdx]}, ${MONTH_NAMES[currentDay.getMonth()]} ${currentDay.getDate()}`;
    }, [currentDay]);

    return (
        <div className="flex flex-col h-full bg-[#f2f6f8]">
            {/* ── Toolbar ──────────────────────────────── */}
            <div className="flex items-center justify-between bg-white border-b px-4 py-2">
                {/* Left: tabs */}
                <div className="flex items-center gap-2">
                    <div className="flex border border-gray-300 rounded overflow-hidden text-sm font-medium">
                        <button className="px-3 py-1.5 bg-white text-blue-600 border-r border-gray-300 font-semibold text-xs tracking-wider">
                            CALENDAR
                        </button>
                        <button
                            onClick={() => setViewMode("week")}
                            className={`px-3 py-1.5 border-r border-gray-300 text-xs transition-colors ${viewMode === "week"
                                ? "bg-white text-gray-800 font-semibold"
                                : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                                }`}
                        >
                            Week
                        </button>
                        <button
                            onClick={() => setViewMode("day")}
                            className={`px-3 py-1.5 text-xs transition-colors ${viewMode === "day"
                                ? "bg-white text-gray-800 font-semibold"
                                : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                                }`}
                        >
                            Day
                        </button>
                    </div>
                </div>

                {/* Right: settings + teammates + date picker + nav */}
                <div className="flex items-center gap-3">
                    {/* Settings button */}
                    <button
                        onClick={() => setSettingsOpen(true)}
                        className="flex items-center gap-1.5 border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                    {/* Teammates */}
                    <div className="relative">
                        <button
                            onClick={() => setTeammatesOpen(!teammatesOpen)}
                            className="flex items-center gap-1.5 border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                            <Users className="w-4 h-4" />
                            Teammates
                            {selectedTeammates.size > 0 && (
                                <span className="bg-[#03a9f4] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                                    {selectedTeammates.size}
                                </span>
                            )}
                            <ChevronRight className={`w-3 h-3 transition-transform ${teammatesOpen ? "rotate-180" : "rotate-90"}`} />
                        </button>
                        <TeammatesDropdown
                            open={teammatesOpen}
                            onClose={() => setTeammatesOpen(false)}
                            selectedIds={selectedTeammates}
                            onToggleMember={(id) => {
                                setSelectedTeammates((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(id)) next.delete(id);
                                    else next.add(id);
                                    return next;
                                });
                            }}
                            onSelectAll={() => {
                                const allSelected = TEAM_MEMBERS.every((m) => selectedTeammates.has(m.id));
                                if (allSelected) {
                                    setSelectedTeammates(new Set());
                                } else {
                                    setSelectedTeammates(new Set(TEAM_MEMBERS.map((m) => m.id)));
                                }
                            }}
                        />
                    </div>
                    {/* Date picker */}
                    <div className="relative">
                        <button
                            onClick={() => setDatePickerOpen(!datePickerOpen)}
                            className="flex items-center gap-1.5 border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                            <CalendarIcon className="w-4 h-4" />
                            {rangeLabel}
                        </button>
                        <DatePickerDropdown
                            open={datePickerOpen}
                            onClose={() => setDatePickerOpen(false)}
                            onSelectDate={handleDatePickerSelect}
                            currentDate={viewMode === "day" ? currentDay : weekStart}
                        />
                    </div>
                    {/* Nav arrows */}
                    <button
                        onClick={goPrev}
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        onClick={goNext}
                        className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* ── Zoom controls (below toolbar, left-aligned) ─── */}
            <div className="flex items-center bg-white border-b px-4 py-1 gap-1">
                <button className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100">
                    <Minus className="w-3.5 h-3.5" />
                </button>
                <button className="w-7 h-7 flex items-center justify-center border border-gray-300 rounded text-gray-500 hover:bg-gray-100">
                    <Plus className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* ── Calendar grid ────────────────────────── */}
            <div className="flex-1 overflow-auto">
                <table
                    className={`w-full border-collapse table-fixed ${viewMode === "week" ? "min-w-[800px]" : ""
                        }`}
                >
                    {/* Column headers */}
                    <thead className="sticky top-0 z-10 bg-white">
                        <tr>
                            {/* Time axis label */}
                            <th className="w-16 border-b border-r border-gray-200" />
                            {visibleDates.map((d, i) => {
                                const isToday = isSameDay(d, today);
                                const dayIdx = (d.getDay() + 6) % 7;
                                return (
                                    <th
                                        key={i}
                                        className={`border-b border-r border-gray-200 text-center py-2 ${isToday ? "bg-blue-50" : ""
                                            }`}
                                    >
                                        <div
                                            className={`text-xs font-semibold tracking-wide ${isToday ? "text-[#03a9f4]" : "text-gray-500"
                                                }`}
                                        >
                                            {DAY_NAMES[dayIdx]}, {MONTH_NAMES[d.getMonth()]}{" "}
                                            {d.getDate()}
                                        </div>
                                        <div
                                            className={`text-[11px] mt-0.5 ${isToday ? "text-[#03a9f4]" : "text-gray-400"
                                                }`}
                                        >
                                            {dayTotals[i]}
                                        </div>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {hours.map((h) => (
                            <tr key={h} className="group">
                                {/* Hour label */}
                                <td className="border-r border-b border-gray-200 text-[11px] text-gray-400 text-right pr-2 py-0 align-top h-14 bg-white">
                                    <span className="relative -top-2">{pad(h)}:00</span>
                                </td>
                                {/* Day cells */}
                                {visibleDates.map((d, di) => {
                                    const isToday = isSameDay(d, today);
                                    const cellEntries = getEntriesForCell(d, h);
                                    return (
                                        <td
                                            key={di}
                                            className={`border-r border-b border-gray-200 h-14 relative cursor-pointer transition-colors ${
                                                draggedEntryId ? "hover:bg-green-50/60" : "hover:bg-blue-50/40"
                                            } ${isToday ? "bg-blue-50/20" : ""}`}
                                            onClick={() => handleCellClick(d, h)}
                                            onDragOver={handleDragOver}
                                            onDrop={(e) => handleDropOnCell(e, d, h)}
                                        >
                                            {cellEntries.map((entry) => {
                                                const [sh, sm] = entry.startTime
                                                    .split(":")
                                                    .map(Number);
                                                const [eh, em] = entry.endTime.split(":").map(Number);
                                                const durationHours =
                                                    (eh * 60 + em - (sh * 60 + sm)) / 60;
                                                const color = colorForProject(entry.project);
                                                const isSelected = selectedEntryId === entry.id;
                                                const isDragging = draggedEntryId === entry.id;
                                                return (
                                                    <div
                                                        key={entry.id}
                                                        draggable
                                                        onDragStart={(e) => handleDragStart(e, entry)}
                                                        onDragEnd={handleDragEnd}
                                                        className={`absolute left-0.5 right-0.5 rounded text-[10px] text-white px-1.5 py-0.5 overflow-hidden z-[5] shadow-sm cursor-move transition-all ${
                                                            isDragging ? "opacity-50 scale-95" : "opacity-100"
                                                        }`}
                                                        style={{
                                                            backgroundColor: color,
                                                            height: `${Math.max(durationHours * 100, 100)}%`,
                                                            top: `${(sm / 60) * 100}%`,
                                                        }}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedEntryId(isSelected ? null : entry.id);
                                                        }}
                                                    >
                                                        <div className="font-medium truncate">
                                                            {entry.project}
                                                        </div>
                                                        {durationHours >= 0.5 && (
                                                            <div className="truncate opacity-80">
                                                                {entry.startTime} - {entry.endTime}
                                                            </div>
                                                        )}
                                                        {/* Delete popup */}
                                                        {isSelected && !isDragging && (
                                                            <div
                                                                className="absolute -top-10 left-0 bg-white rounded-lg shadow-xl border border-gray-200 flex items-center gap-1 px-2 py-1.5 z-[20] whitespace-nowrap"
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <span className="text-xs text-gray-700 font-medium mr-1">
                                                                    {entry.project}
                                                                </span>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDeleteEntry(entry.id);
                                                                    }}
                                                                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-red-50 text-red-500 hover:text-red-700 transition-colors"
                                                                    title="Delete entry"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ── Settings Modal ────────────────────────── */}
            <CalendarSettingsModal
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                workingDaysOnly={workingDaysOnly}
                onToggleWorkingDays={() => setWorkingDaysOnly((v) => !v)}
                googleConnected={googleConnected}
                onToggleGoogle={() => setGoogleConnected((v) => !v)}
                outlookConnected={outlookConnected}
                onToggleOutlook={() => setOutlookConnected((v) => !v)}
            />

            {/* ── Add Time Entry Modal ──────────────────── */}
            <AddTimeEntryModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onAdd={handleAddEntry}
                defaultDate={clickedDate}
                defaultHour={clickedHour}
                projects={projects}
            />
        </div>
    );
}
