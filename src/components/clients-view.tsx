"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { X } from "lucide-react";

/* ───────── Types ───────── */

interface Client {
    id: string;
    name: string;
}

/* ───────── Chart data ───────── */

interface DayData {
    label: string;
    total: string;
    segments: { name: string; hours: number; color: string; client: string; pct: string }[];
}

const CHART_DATA: DayData[] = [
    {
        label: "Mon, Dec 10",
        total: "35:00",
        segments: [
            { name: "Website", hours: 18, color: "#1a3a4a", client: "Client X", pct: "51.4%" },
            { name: "Marketing", hours: 10, color: "#2e7d6e", client: "Client X", pct: "28.6%" },
            { name: "Design", hours: 7, color: "#4db6ac", client: "Client X", pct: "20.0%" },
        ],
    },
    {
        label: "Tue, Dec 11",
        total: "20:00",
        segments: [
            { name: "Website", hours: 5, color: "#1a3a4a", client: "Client X", pct: "25.0%" },
            { name: "Marketing", hours: 8, color: "#2e7d6e", client: "Client X", pct: "40.0%" },
            { name: "Design", hours: 4, color: "#03a9f4", client: "Client X", pct: "20.0%" },
            { name: "Support", hours: 3, color: "#4db6ac", client: "Client X", pct: "15.0%" },
        ],
    },
    {
        label: "Wed, Dec 12",
        total: "22:00",
        segments: [
            { name: "Website", hours: 10, color: "#1a3a4a", client: "Client X", pct: "45.5%" },
            { name: "Marketing", hours: 7, color: "#03a9f4", client: "Client X", pct: "31.8%" },
            { name: "Design", hours: 5, color: "#2e7d6e", client: "Client X", pct: "22.7%" },
        ],
    },
    {
        label: "Thu, Dec 13",
        total: "32:33:26",
        segments: [
            { name: "Website", hours: 23, color: "#1a3a4a", client: "Client X", pct: "71.30%" },
            { name: "Marketing", hours: 7, color: "#2e7d6e", client: "Client X", pct: "22.52%" },
            { name: "Design", hours: 2, color: "#03a9f4", client: "Client X", pct: "6.18%" },
        ],
    },
    {
        label: "Fri, Dec 14",
        total: "10:00",
        segments: [
            { name: "Website", hours: 6, color: "#1a3a4a", client: "Client X", pct: "60.0%" },
            { name: "Marketing", hours: 4, color: "#4db6ac", client: "Client X", pct: "40.0%" },
        ],
    },
];

const MAX_HOURS = 40;

/* ───────── Stacked Bar Chart ───────── */

function StackedBarChart() {
    const [hoveredDay, setHoveredDay] = useState<number | null>(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
    const chartRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = useCallback(
        (e: React.MouseEvent, idx: number) => {
            if (chartRef.current) {
                const rect = chartRef.current.getBoundingClientRect();
                setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }
            setHoveredDay(idx);
        },
        []
    );

    return (
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mt-8">
            {/* summary row */}
            <div className="flex border-b border-gray-200 pb-4 mb-6">
                <div className="flex-1">
                    <p className="text-xs text-gray-400">Total:</p>
                    <p className="text-lg font-bold text-gray-800">119:33:26</p>
                </div>
                <div className="flex-1 border-l border-gray-200 pl-4">
                    <p className="text-xs text-gray-400">Billable:</p>
                    <p className="text-lg font-bold text-gray-800">46:08:55</p>
                </div>
                <div className="flex-1 border-l border-gray-200 pl-4">
                    <p className="text-xs text-gray-400">Amount:</p>
                    <p className="text-lg font-bold text-gray-800">EUR 816.16</p>
                </div>
            </div>

            {/* chart area */}
            <div className="relative" ref={chartRef}>
                {/* y-axis labels */}
                <div className="absolute left-0 top-0 bottom-8 w-8 flex flex-col justify-between text-[10px] text-gray-400">
                    <span>40</span>
                    <span>30</span>
                    <span>20</span>
                    <span>10</span>
                    <span>0</span>
                </div>

                {/* grid lines */}
                <div className="ml-10 relative" style={{ height: 240 }}>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <div
                            key={i}
                            className="absolute left-0 right-0 border-t border-gray-100"
                            style={{ top: `${(i / 4) * 100}%` }}
                        />
                    ))}

                    {/* bars */}
                    <div className="flex items-end justify-around h-full gap-4 relative z-10">
                        {CHART_DATA.map((day, di) => {
                            const totalHours = day.segments.reduce((a, s) => a + s.hours, 0);
                            return (
                                <div key={di} className="flex flex-col items-center flex-1">
                                    {/* total label */}
                                    <span className="text-[10px] text-gray-400 mb-1">
                                        {day.total}
                                    </span>
                                    {/* stacked bar */}
                                    <div
                                        className="w-full max-w-[70px] flex flex-col-reverse rounded-t overflow-hidden cursor-pointer transition-opacity"
                                        style={{
                                            height: `${(totalHours / MAX_HOURS) * 200}px`,
                                        }}
                                        onMouseMove={(e) => handleMouseMove(e, di)}
                                        onMouseLeave={() => setHoveredDay(null)}
                                    >
                                        {day.segments.map((seg, si) => (
                                            <div
                                                key={si}
                                                style={{
                                                    height: `${(seg.hours / totalHours) * 100}%`,
                                                    backgroundColor: seg.color,
                                                }}
                                                className="w-full transition-all hover:opacity-80"
                                            />
                                        ))}
                                    </div>
                                    {/* x label */}
                                    <span className="text-[10px] text-gray-400 mt-2">
                                        {day.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* tooltip */}
                {hoveredDay !== null && (
                    <div
                        className="absolute z-30 bg-[#263238] text-white rounded-lg px-3 py-2 text-xs shadow-lg pointer-events-none"
                        style={{
                            left: tooltipPos.x + 12,
                            top: tooltipPos.y - 20,
                            minWidth: 200,
                        }}
                    >
                        <div className="font-semibold mb-1 flex justify-between">
                            <span>{CHART_DATA[hoveredDay].label}</span>
                            <span>{CHART_DATA[hoveredDay].total}</span>
                        </div>
                        {CHART_DATA[hoveredDay].segments.map((seg, i) => (
                            <div key={i} className="flex items-center justify-between gap-3 py-0.5">
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: seg.color }}
                                    />
                                    <span>
                                        {seg.name} - {seg.client}
                                    </span>
                                </div>
                                <span className="tabular-nums">{seg.pct}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Clients View (main export)
   ═══════════════════════════════════════════ */

export function ClientsView() {
    const [clients, setClients] = useState<Client[]>([]);
    const [newName, setNewName] = useState("");

    const handleAdd = useCallback(() => {
        if (!newName.trim()) return;
        setClients((prev) => [
            ...prev,
            { id: Date.now().toString(), name: newName.trim() },
        ]);
        setNewName("");
    }, [newName]);

    return (
        <div className="h-full overflow-y-auto">
            <div className="max-w-4xl mx-auto px-6 py-6">
                {/* header */}
                <h1 className="text-2xl font-semibold text-gray-800 mb-8">Clients</h1>

                {/* hero */}
                <div className="text-center py-6">
                    <h2 className="text-xl font-semibold text-gray-700 mb-2">
                        Add clients to organize your projects
                    </h2>
                    <p className="text-sm text-gray-400">
                        Assign clients to projects, and keep track of each client&apos;s
                        progress.
                    </p>
                </div>

                {/* add client */}
                <div className="flex items-center justify-center gap-3 mb-4">
                    <input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                        placeholder="Add new client"
                        className="border border-gray-300 rounded px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <button
                        onClick={handleAdd}
                        className="px-6 py-2 text-sm text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded font-semibold tracking-wide transition-colors"
                    >
                        ADD
                    </button>
                </div>

                {/* client list */}
                {clients.length > 0 && (
                    <div className="max-w-md mx-auto mb-4 space-y-2">
                        {clients.map((c) => (
                            <div
                                key={c.id}
                                className="flex items-center justify-between bg-white border border-gray-200 rounded px-4 py-3 shadow-sm text-sm"
                            >
                                <span className="text-gray-800 font-medium">{c.name}</span>
                                <button
                                    onClick={() =>
                                        setClients((prev) =>
                                            prev.filter((x) => x.id !== c.id)
                                        )
                                    }
                                    className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* chart */}
                <StackedBarChart />
            </div>
        </div>
    );
}
