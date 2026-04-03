"use client";

import { Tag, DollarSign, Calendar, Play, MoreVertical, Edit3 } from "lucide-react";
import { TimeEntry } from "./time-tracker-input";

function pad(n: number) {
    return String(n).padStart(2, "0");
}

function formatDuration(totalSec: number) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function formatTime(d: Date) {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isToday(d: Date) {
    const now = new Date();
    return d.toDateString() === now.toDateString();
}

function isYesterday(d: Date) {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return d.toDateString() === y.toDateString();
}

function getDayLabel(d: Date) {
    if (isToday(d)) return "Today";
    if (isYesterday(d)) return "Yesterday";
    return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

interface Props {
    entries: TimeEntry[];
    onPlayEntry: (entry: TimeEntry) => void;
}

// Group entries by day
function groupByDay(entries: TimeEntry[]) {
    const groups: { label: string; date: Date; entries: TimeEntry[]; total: number }[] = [];
    const map = new Map<string, TimeEntry[]>();

    for (const entry of entries) {
        const key = entry.startTime.toDateString();
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(entry);
    }

    for (const [, dayEntries] of map) {
        const sorted = dayEntries.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
        const total = sorted.reduce((s, e) => s + e.duration, 0);
        groups.push({
            label: getDayLabel(sorted[0].startTime),
            date: sorted[0].startTime,
            entries: sorted,
            total,
        });
    }

    return groups.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function TimeEntryList({ entries, onPlayEntry }: Props) {
    if (entries.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <Calendar className="w-12 h-12 mb-3 stroke-1" />
                <p className="text-sm">No time entries yet. Start tracking!</p>
            </div>
        );
    }

    const weekTotal = entries.reduce((s, e) => s + e.duration, 0);
    const dayGroups = groupByDay(entries);

    return (
        <div className="flex flex-col mt-4">
            {/* Week header */}
            <div className="flex justify-between items-end mb-2 px-2">
                <h2 className="text-gray-600 font-medium text-sm">This week</h2>
                <div className="text-gray-500 text-sm">
                    Week total:{" "}
                    <span className="font-semibold text-gray-800 text-lg ml-1 tabular-nums">
                        {formatDuration(weekTotal)}
                    </span>
                </div>
            </div>

            <div className="bg-white border rounded shadow-sm overflow-hidden">
                {dayGroups.map((group) => (
                    <div key={group.label}>
                        {/* Day Header */}
                        <div className="bg-gray-100 flex justify-between items-center py-2 px-4 border-b">
                            <div className="text-gray-500 text-sm">{group.label}</div>
                            <div className="flex items-center text-sm text-gray-500">
                                <span className="mr-2">Total:</span>
                                <span className="font-semibold text-gray-800 text-base mr-3 tabular-nums">
                                    {formatDuration(group.total)}
                                </span>
                                <button className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <Edit3 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Entries */}
                        {group.entries.map((entry) => (
                            <div
                                key={entry.id}
                                className="flex items-center py-3 px-4 hover:bg-gray-50 group border-l-4 border-transparent hover:border-blue-400 transition-colors"
                            >
                                <div className="flex-1 flex items-center min-w-0">
                                    <span className="text-gray-400 text-sm w-1/3 truncate italic">
                                        {entry.description || "Add description"}
                                    </span>
                                    <div className="flex items-center text-sm font-medium ml-4">
                                        <span
                                            className="w-2 h-2 rounded-full mr-2 shrink-0"
                                            style={{ backgroundColor: entry.projectColor }}
                                        />
                                        <span style={{ color: entry.projectColor }}>{entry.project}</span>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-6 shrink-0">
                                    <div className="flex items-center space-x-4">
                                        <button className="text-gray-300 hover:text-gray-500 transition-colors">
                                            <Tag className="w-5 h-5" />
                                        </button>
                                        <button className="text-blue-500 transition-colors">
                                            <DollarSign className="w-5 h-5 stroke-[2.5]" />
                                        </button>
                                    </div>

                                    <div className="flex items-center space-x-4 border-r pr-6 border-gray-200">
                                        <span className="text-gray-700 text-sm tabular-nums whitespace-nowrap">
                                            {formatTime(entry.startTime)} - {formatTime(entry.endTime)}
                                        </span>
                                        <button className="text-gray-300 hover:text-gray-500 transition-colors">
                                            <Calendar className="w-5 h-5" />
                                        </button>
                                    </div>

                                    <div className="flex items-center space-x-4 border-r pr-6 border-gray-200">
                                        <span className="text-gray-800 font-semibold text-lg tabular-nums tracking-wide">
                                            {formatDuration(entry.duration)}
                                        </span>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <button
                                            onClick={() => onPlayEntry(entry)}
                                            className="text-gray-400 hover:text-gray-600 p-1 transition-colors"
                                        >
                                            <Play className="w-5 h-5" />
                                        </button>
                                        <button className="text-gray-400 hover:text-gray-600 p-1 transition-colors">
                                            <MoreVertical className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
