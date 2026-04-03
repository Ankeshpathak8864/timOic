"use client";

import { useState, useCallback } from "react";
import { X } from "lucide-react";

/* ───────── Types ───────── */

interface Tag {
    id: string;
    name: string;
    color: string;
}

/* ───────── Seed / demo data ───────── */

const TAG_COLORS = ["#ff9800", "#4caf50", "#03a9f4", "#9c27b0", "#e91e63", "#607d8b"];

const SEED_ENTRIES = [
    {
        title: "Emails",
        project: "Office",
        tags: [] as string[],
        showAddTags: true,
    },
    {
        title: "Creating Illustrations",
        project: "ACME",
        tags: ["Overtime"],
        showAddTags: false,
    },
    {
        title: "Fixbug #130",
        project: "Project X",
        tags: [] as string[],
        showAddTags: true,
    },
];

const TAG_TABLE_DATA = [
    { title: "Overtime", duration: "10:00", amount: "$500", cost: "$200", color: "#ff9800" },
    { title: "Education & Workshops", duration: "3:00", amount: "-", cost: "$100", color: "#4caf50" },
];

/* ───────── Donut Chart (SVG) ───────── */

function DonutChart({
    slices,
    total,
}: {
    slices: { value: number; color: string }[];
    total: string;
}) {
    const size = 130;
    const strokeWidth = 22;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const sum = slices.reduce((a, s) => a + s.value, 0) || 1;
    let offset = 0;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#e8edf0"
                strokeWidth={strokeWidth}
            />
            {slices.map((s, i) => {
                const dash = (s.value / sum) * circumference;
                const gap = circumference - dash;
                const o = offset;
                offset += dash;
                return (
                    <circle
                        key={i}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${dash} ${gap}`}
                        strokeDashoffset={-o}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                        className="transition-all duration-500"
                    />
                );
            })}
            <text
                x={size / 2}
                y={size / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#4a5568"
                fontSize="16"
                fontWeight="600"
            >
                {total}
            </text>
        </svg>
    );
}

/* ═══════════════════════════════════════════
   Tags View (main export)
   ═══════════════════════════════════════════ */

export function TagsView() {
    const [tags, setTags] = useState<Tag[]>([
        { id: "1", name: "Overtime", color: "#ff9800" },
        { id: "2", name: "Education & Workshops", color: "#4caf50" },
    ]);
    const [newName, setNewName] = useState("");

    const handleAdd = useCallback(() => {
        if (!newName.trim()) return;
        const color = TAG_COLORS[tags.length % TAG_COLORS.length];
        setTags((prev) => [
            ...prev,
            { id: Date.now().toString(), name: newName.trim(), color },
        ]);
        setNewName("");
    }, [newName, tags.length]);

    return (
        <div className="h-full overflow-y-auto">
            <div className="max-w-5xl mx-auto px-6 py-6">
                {/* header */}
                <h1 className="text-2xl font-semibold text-gray-800 mb-8">Tags</h1>

                {/* hero */}
                <div className="text-center py-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-2">
                        Organize your entries with tags
                    </h2>
                    <p className="text-sm text-gray-400">
                        Use tags to add an additional information to time entries, and get
                        more data insights with reports.
                    </p>
                </div>

                {/* add tag */}
                <div className="flex items-center justify-center gap-3 mb-6">
                    <input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                        placeholder="Add new tag"
                        className="border border-gray-300 rounded px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <button
                        onClick={handleAdd}
                        className="px-6 py-2 text-sm text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded font-semibold tracking-wide transition-colors"
                    >
                        ADD
                    </button>
                </div>

                {/* created tags list */}
                {tags.length > 0 && (
                    <div className="max-w-md mx-auto mb-8 space-y-2">
                        {tags.map((t) => (
                            <div
                                key={t.id}
                                className="flex items-center justify-between bg-white border border-gray-200 rounded px-4 py-3 shadow-sm text-sm"
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className="w-3 h-3 rounded-full shrink-0"
                                        style={{ backgroundColor: t.color }}
                                    />
                                    <span className="text-gray-800 font-medium">{t.name}</span>
                                </div>
                                <button
                                    onClick={() =>
                                        setTags((prev) => prev.filter((x) => x.id !== t.id))
                                    }
                                    className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* showcase area */}
                <div className="flex gap-8 items-start flex-wrap justify-center">
                    {/* tag table + donut */}
                    <div className="flex gap-6 items-center">
                        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 min-w-[340px]">
                            {/* table header */}
                            <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200 pb-2 mb-2">
                                <span>Title</span>
                                <span>Duration</span>
                                <span>Amount</span>
                                <span>Cost</span>
                            </div>
                            {TAG_TABLE_DATA.map((row) => (
                                <div
                                    key={row.title}
                                    className="grid grid-cols-4 gap-2 text-sm py-2.5 border-b border-gray-100 items-center"
                                >
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full shrink-0"
                                            style={{ backgroundColor: row.color }}
                                        />
                                        <span className="text-gray-800">{row.title}</span>
                                    </div>
                                    <span className="text-gray-600">{row.duration}</span>
                                    <span className="text-gray-600">{row.amount}</span>
                                    <span className="text-gray-600">{row.cost}</span>
                                </div>
                            ))}
                        </div>

                        <DonutChart
                            slices={[
                                { value: 10, color: "#ff9800" },
                                { value: 3, color: "#4caf50" },
                            ]}
                            total="53:00"
                        />
                    </div>

                    {/* entries showcase */}
                    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 min-w-[300px]">
                        <div className="space-y-3">
                            {SEED_ENTRIES.map((entry, i) => (
                                <div
                                    key={i}
                                    className="flex items-center justify-between border-b border-gray-100 pb-2"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-gray-800">
                                            {entry.title}
                                        </span>
                                        <span className="text-xs text-[#03a9f4]">
                                            · {entry.project}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {entry.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="text-xs font-medium text-white bg-[#ff9800] rounded px-2 py-0.5"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                        {entry.showAddTags && (
                                            <button className="text-[10px] border border-gray-300 rounded px-2 py-0.5 text-gray-500 hover:border-[#03a9f4] hover:text-[#03a9f4] transition-colors">
                                                Add tags
                                            </button>
                                        )}
                                        <span className="text-gray-400 text-sm">$</span>
                                    </div>
                                </div>
                            ))}

                            {/* tag labels below */}
                            <div className="flex flex-col items-end gap-1 pt-2">
                                <span className="text-xs font-medium text-[#ff9800] border border-[#ff9800] rounded px-2 py-0.5 flex items-center gap-1">
                                    Overtime
                                    <span className="text-gray-400">$</span>
                                </span>
                                <span className="text-xs font-medium text-[#4caf50] border border-[#4caf50] rounded px-2 py-0.5 flex items-center gap-1">
                                    Education &amp; Workshops
                                    <span className="text-gray-400">$</span>
                                </span>
                                <button className="text-[10px] border border-gray-300 rounded px-2 py-0.5 text-gray-500 hover:border-[#03a9f4] hover:text-[#03a9f4] transition-colors">
                                    Add tags
                                    <span className="text-gray-400 ml-1">$</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
