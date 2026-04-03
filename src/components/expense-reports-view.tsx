"use client";

import { useState, useMemo } from "react";
import {
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Calendar as CalendarIcon,
} from "lucide-react";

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

export function ExpenseReportsView() {
    const today = useMemo(() => new Date(), []);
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

    return (
        <div className="flex flex-col h-full bg-[#f2f6f8] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-8 pt-5 pb-4">
                <div className="flex items-center border border-gray-300 rounded overflow-hidden bg-white">
                    <button className="px-3 py-1.5 text-xs font-medium text-gray-600 border-r border-gray-300 flex items-center gap-1">
                        EXPENSE REPORT <ChevronDown className="w-3 h-3" />
                    </button>
                    <button className="px-4 py-1.5 text-sm font-medium bg-gray-800 text-white">
                        Detailed
                    </button>
                </div>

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

            <div className="px-8 pb-8">
                {/* Upgrade banner */}
                <div className="bg-[#e0f2fe] rounded px-4 py-2.5 mb-5 flex items-center gap-3">
                    <span className="text-sm text-[#0284c7] font-medium">PRO feature</span>
                    <button className="px-3 py-1 text-xs font-bold text-white bg-[#f59e0b] rounded hover:bg-[#d97706]">
                        Upgrade
                    </button>
                </div>

                {/* Filter bar */}
                <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-3 mb-5">
                    <div className="flex items-center gap-4 flex-wrap">
                        <span className="text-sm text-gray-400 font-medium">FILTER</span>
                        {["Team", "Client", "Project", "Task", "Status", "Note"].map((f) => (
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

                {/* Totals bar */}
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="flex items-center justify-between bg-[#f0f7ff] px-4 py-2.5 border-b border-gray-200">
                        <div className="flex items-center gap-6 text-sm">
                            <span>
                                <span className="text-gray-500 text-xs">Total: </span>
                                <span className="font-bold text-gray-800">0,00 USD</span>
                            </span>
                            <span>
                                <span className="text-gray-500 text-xs">Billable: </span>
                                <span className="font-bold text-gray-800">0,00 USD</span>
                            </span>
                        </div>
                        <button className="text-sm text-gray-500 flex items-center gap-1 hover:text-gray-700">
                            Export <ChevronDown className="w-3 h-3" />
                        </button>
                    </div>

                    {/* Column headers */}
                    <div className="grid grid-cols-6 px-4 py-2.5 border-b border-gray-200 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        <div className="flex items-center gap-1">DATE ↕</div>
                        <div className="flex items-center gap-1">PROJECT ↕</div>
                        <div className="flex items-center gap-1">CATEGORY ↕</div>
                        <div className="flex items-center gap-1">USER ↕</div>
                        <div>NOTE</div>
                        <div className="text-right flex items-center justify-end gap-1">AMOUNT ↕</div>
                    </div>

                    {/* Empty state */}
                    <div className="px-4 py-20 text-center text-gray-400 text-sm">
                        No expense entries for this period.
                    </div>
                </div>
            </div>
        </div>
    );
}
