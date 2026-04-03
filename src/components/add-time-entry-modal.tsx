"use client";

import { useState, useEffect, useRef } from "react";
import { X, Calendar as CalendarIcon } from "lucide-react";

// ── helpers ──────────────────────────────────────────────────────────

function pad(n: number) {
    return n.toString().padStart(2, "0");
}

function formatDateForDisplay(d: Date): string {
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatDateForInput(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function diffMinutes(start: string, end: string): number {
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
}

function minutesToDuration(mins: number): string {
    if (mins < 0) mins += 24 * 60;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${pad(h)}:${pad(m)}:00`;
}

// ── types ────────────────────────────────────────────────────────────

export interface CalendarTimeEntry {
    id: string;
    description: string;
    project: string;
    tags: string;
    billable: boolean;
    date: string;       // YYYY-MM-DD
    startTime: string;  // HH:MM
    endTime: string;    // HH:MM
    duration: string;   // HH:MM:SS
}

interface AddTimeEntryModalProps {
    open: boolean;
    onClose: () => void;
    onAdd: (entry: CalendarTimeEntry) => void;
    defaultDate?: Date;
    defaultHour?: number;
    projects?: string[];
}

// ── component ────────────────────────────────────────────────────────

export function AddTimeEntryModal({
    open,
    onClose,
    onAdd,
    defaultDate,
    defaultHour = 9,
    projects = [],
}: AddTimeEntryModalProps) {
    const [startTime, setStartTime] = useState("09:00");
    const [endTime, setEndTime] = useState("10:00");
    const [date, setDate] = useState(() => formatDateForInput(new Date()));
    const [description, setDescription] = useState("");
    const [project, setProject] = useState("");
    const [tags, setTags] = useState("");
    const [billable, setBillable] = useState(false);
    const [showProjectError, setShowProjectError] = useState(false);
    const [timeError, setTimeError] = useState("");
    const dateInputRef = useRef<HTMLInputElement>(null);

    // Reset fields when modal opens with new defaults
    useEffect(() => {
        if (open) {
            const d = defaultDate ?? new Date();
            setDate(formatDateForInput(d));
            const sh = defaultHour;
            const eh = Math.min(sh + 1, 23);
            setStartTime(`${pad(sh)}:00`);
            setEndTime(`${pad(eh)}:00`);
            setDescription("");
            setProject("");
            setTags("");
            setBillable(false);
            setShowProjectError(false);
            setTimeError("");
        }
    }, [open, defaultDate, defaultHour]);

    // Keyboard shortcuts
    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            } else if (e.key === "Enter" && e.ctrlKey) {
                handleAdd();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open]); // eslint-disable-line

    if (!open) return null;

    const duration = minutesToDuration(diffMinutes(startTime, endTime));
    const displayDate = (() => {
        const [y, m, d] = date.split("-").map(Number);
        return `${pad(d)}/${pad(m)}/${y}`;
    })();

    const handleAdd = () => {
        // Validate project
        if (!project) {
            setShowProjectError(true);
            return;
        }

        // Validate times
        const diff = diffMinutes(startTime, endTime);
        if (diff <= 0) {
            setTimeError("End time must be after start time");
            return;
        }

        setTimeError("");
        onAdd({
            id: crypto.randomUUID(),
            description,
            project,
            tags,
            billable,
            date,
            startTime,
            endTime,
            duration,
        });
        onClose();
    };

    return (
        /* Backdrop */
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={onClose}
        >
            {/* Dialog */}
            <div
                className="bg-white rounded-lg shadow-xl w-full max-w-[540px] mx-4"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3">
                    <h2 className="text-xl font-normal text-gray-800">Add time entry</h2>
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
                    {/* Time and date section */}
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-2">
                            Time and date
                        </label>
                        <div className="flex items-center gap-2 flex-wrap">
                            {/* Duration */}
                            <input
                                type="text"
                                readOnly
                                value={duration}
                                className="w-[100px] h-10 border border-gray-300 rounded px-3 text-sm text-center font-medium text-gray-800 bg-gray-50"
                            />
                            {/* Start time */}
                            <input
                                type="time"
                                value={startTime}
                                onChange={(e) => {
                                    setStartTime(e.target.value);
                                    setTimeError("");
                                }}
                                className={`w-[80px] h-10 border rounded px-2 text-sm text-center text-gray-700 focus:outline-none focus:ring-1 ${
                                    timeError ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-blue-400"
                                }`}
                            />
                            <span className="text-gray-400">-</span>
                            {/* End time */}
                            <input
                                type="time"
                                value={endTime}
                                onChange={(e) => {
                                    setEndTime(e.target.value);
                                    setTimeError("");
                                }}
                                className={`w-[80px] h-10 border rounded px-2 text-sm text-center text-gray-700 focus:outline-none focus:ring-1 ${
                                    timeError ? "border-red-500 ring-1 ring-red-500" : "border-gray-300 focus:ring-blue-400"
                                }`}
                            />
                            {/* Calendar icon + date */}
                            <div className="relative flex items-center">
                                <button
                                    type="button"
                                    onClick={() => dateInputRef.current?.showPicker?.()}
                                    className="h-10 w-10 flex items-center justify-center border border-gray-300 rounded-l text-gray-500 hover:bg-gray-50"
                                >
                                    <CalendarIcon className="w-4 h-4" />
                                </button>
                                <div className="relative">
                                    <div className="h-10 border border-l-0 border-gray-300 rounded-r px-3 flex items-center text-sm text-gray-700 min-w-[110px]">
                                        {displayDate}
                                    </div>
                                    <input
                                        ref={dateInputRef}
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                </div>
                            </div>
                        </div>
                        {timeError && (
                            <div className="text-xs text-red-500 font-medium mt-2 flex items-center gap-1">
                                <span>⚠</span>
                                {timeError}
                            </div>
                        )}
                    </div>

                    {/* Description */}
                    <div className="flex items-start gap-4">
                        <label className="text-sm font-medium text-gray-600 pt-2 w-24 shrink-0">
                            Description
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="What have you worked on?"
                            rows={2}
                            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                    </div>

                    {/* Project */}
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium text-gray-600 w-24 shrink-0">
                            Project <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={project}
                            onChange={(e) => {
                                setProject(e.target.value);
                                setShowProjectError(false);
                            }}
                            className={`flex-1 h-10 border rounded px-3 text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400 bg-white ${showProjectError && !project
                                    ? "border-red-500 ring-1 ring-red-500"
                                    : "border-gray-300"
                                }`}
                        >
                            <option value="" disabled>
                                Select Project
                            </option>
                            {projects.map((p) => (
                                <option key={p} value={p}>
                                    {p}
                                </option>
                            ))}
                        </select>
                        {showProjectError && !project && (
                            <span className="text-xs text-red-500 ml-1">Required</span>
                        )}
                    </div>

                    {/* Tags */}
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium text-gray-600 w-24 shrink-0">
                            Tags
                        </label>
                        <input
                            type="text"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                            placeholder="Add tags"
                            className="flex-1 h-10 border border-gray-300 rounded px-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                    </div>

                    {/* Billable */}
                    <div className="flex items-center gap-4">
                        <label className="text-sm font-medium text-gray-600 w-24 shrink-0">
                            Billable
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={billable}
                                onChange={(e) => setBillable(e.target.checked)}
                                className="w-4 h-4 accent-blue-500 rounded"
                            />
                            <span className="text-sm text-gray-700">Yes</span>
                        </label>
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200" />
                <div className="flex items-center justify-between gap-3 px-6 py-4 bg-gray-50">
                    <div className="text-xs text-gray-500">
                        <p><kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-[10px] font-mono">Ctrl+Enter</kbd> to submit • <kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-[10px] font-mono">Esc</kbd> to cancel</p>
                    </div>
                    <div className="flex items-center justify-end gap-3">
                        <button
                            onClick={onClose}
                            className="px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleAdd}
                            className="px-8 py-2 text-sm font-semibold text-white bg-[#03a9f4] hover:bg-[#0299e0] rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={!project || timeError.length > 0}
                        >
                            ADD
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
