"use client";

import { useState, useRef, useEffect } from "react";
import { PlusCircle, Tag, DollarSign, List, X, Search, Clock, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface TimeEntry {
    id: string;
    description: string;
    project: string;
    projectColor: string;
    startTime: Date;
    endTime: Date;
    duration: number; // seconds
}

interface Props {
    onAddEntry: (entry: TimeEntry) => void;
    projects: string[];
    onCreateProject: (name: string) => void;
    onTimerSave?: (entry: TimeEntry) => void; // New callback for timesheet integration
}

const PROJECT_COLORS = [
    "#e91e63", "#2196f3", "#4caf50", "#ff9800", "#9c27b0",
    "#00bcd4", "#f44336", "#3f51b5", "#8bc34a", "#ff5722",
];

function pad(n: number) {
    return String(n).padStart(2, "0");
}

function formatDuration(totalSec: number) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function nowTimeStr() {
    const d = new Date();
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TimeTrackerInput({ onAddEntry, projects, onCreateProject, onTimerSave }: Props) {
    // shared state
    const [description, setDescription] = useState("");
    const [selectedProject, setSelectedProject] = useState("");
    const [showProjectDropdown, setShowProjectDropdown] = useState(false);
    const [projectSearch, setProjectSearch] = useState("");
    const dropdownRef = useRef<HTMLDivElement>(null);
    const projectSearchRef = useRef<HTMLInputElement>(null);

    // mode: "timer" | "manual"
    const [mode, setMode] = useState<"timer" | "manual">("timer");

    // timer mode state
    const [isRunning, setIsRunning] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [totalElapsedWhenPaused, setTotalElapsedWhenPaused] = useState(0);
    const startTimeRef = useRef<Date | null>(null);
    const pausedTimeRef = useRef<number>(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // manual mode state
    const [manualStart, setManualStart] = useState(nowTimeStr);
    const [manualEnd, setManualEnd] = useState(nowTimeStr);
    const [manualDuration, setManualDuration] = useState("00:00:00");
    const [manualDateError, setManualDateError] = useState("");

    // close dropdown on outside click
    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setShowProjectDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    // focus search when dropdown opens
    useEffect(() => {
        if (showProjectDropdown && projectSearchRef.current) {
            projectSearchRef.current.focus();
        }
    }, [showProjectDropdown]);

    // recalculate manual duration when times change
    useEffect(() => {
        const [sh, sm] = manualStart.split(":").map(Number);
        const [eh, em] = manualEnd.split(":").map(Number);
        if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
            let diff = (eh * 60 + em) - (sh * 60 + sm);
            if (diff < 0) diff += 24 * 60; // next day wrap
            const secs = diff * 60;
            setManualDuration(formatDuration(secs));
        }
    }, [manualStart, manualEnd]);

    const filteredProjects = projects.filter((p) =>
        p.toLowerCase().includes(projectSearch.toLowerCase())
    );

    // ── Timer handlers ─────────────────────────────────────
    function handleStart() {
        if (isPaused) {
            // Resume from pause
            startTimeRef.current = new Date(Date.now() - pausedTimeRef.current);
            setIsPaused(false);
        } else {
            // Start fresh
            startTimeRef.current = new Date();
            setElapsed(0);
            setTotalElapsedWhenPaused(0);
        }
        setIsRunning(true);
        intervalRef.current = setInterval(() => {
            if (startTimeRef.current) {
                const now = new Date();
                const current = Math.floor((now.getTime() - startTimeRef.current.getTime()) / 1000);
                setElapsed(current);
            }
        }, 100);
    }

    function handlePause() {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsRunning(false);
        setIsPaused(true);
        pausedTimeRef.current = elapsed * 1000;
    }

    function handleStop() {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsRunning(false);
        setIsPaused(false);
        const endTime = new Date();
        const startTime = startTimeRef.current || new Date(endTime.getTime() - elapsed * 1000);
        const duration = elapsed > 0 ? elapsed : Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
        
        if (duration > 0) {
            createEntry(startTime, endTime, duration);
        }
        setElapsed(0);
        setTotalElapsedWhenPaused(0);
        startTimeRef.current = null;
    }

    function handleReset() {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsRunning(false);
        setIsPaused(false);
        setElapsed(0);
        setTotalElapsedWhenPaused(0);
        startTimeRef.current = null;
    }

    // ── Manual handler ─────────────────────────────────────
    function handleAdd() {
        // Validation
        if (!selectedProject) {
            setManualDateError("Please select a project");
            return;
        }

        const [sh, sm] = manualStart.split(":").map(Number);
        const [eh, em] = manualEnd.split(":").map(Number);

        if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) {
            setManualDateError("Invalid time format");
            return;
        }

        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), sh, sm, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh, em, 0);

        // If end time is before start time, assume it's next day
        if (end <= start) end.setDate(end.getDate() + 1);

        // Calculate duration
        const duration = Math.floor((end.getTime() - start.getTime()) / 1000);

        if (duration <= 0) {
            setManualDateError("End time must be after start time");
            return;
        }

        createEntry(start, end, duration);
        setManualDateError("");

        // reset
        const t = nowTimeStr();
        setManualStart(t);
        setManualEnd(t);
        setDescription("");
        setSelectedProject("");
    }

    // ── Shared create entry ────────────────────────────────
    function createEntry(startTime: Date, endTime: Date, duration: number) {
        const colorIndex = projects.indexOf(selectedProject);
        const entry: TimeEntry = {
            id: String(Date.now()),
            description: description || "",
            project: selectedProject || "No project",
            projectColor: colorIndex >= 0 ? PROJECT_COLORS[colorIndex % PROJECT_COLORS.length] : "#2196f3",
            startTime,
            endTime,
            duration,
        };
        onAddEntry(entry);
        
        // Also call timesheet integration callback if provided
        if (onTimerSave) {
            onTimerSave(entry);
        }
        
        setDescription("");
    }

    // ── Project helpers ────────────────────────────────────
    function handleProjectSelect(p: string) {
        setSelectedProject(p);
        setShowProjectDropdown(false);
        setProjectSearch("");
    }

    function handleCreateProject() {
        const name = projectSearch.trim();
        if (name) {
            onCreateProject(name);
            setSelectedProject(name);
            setShowProjectDropdown(false);
            setProjectSearch("");
        }
    }

    // ── Mode toggle ────────────────────────────────────────
    function toggleMode() {
        if (isRunning) return; // don't toggle while running
        setMode((m) => (m === "timer" ? "manual" : "timer"));
        // reset manual times to now when switching to manual
        if (mode === "timer") {
            const t = nowTimeStr();
            setManualStart(t);
            setManualEnd(t);
        }
    }

    // ── Project dropdown (shared) ──────────────────────────
    const projectDropdown = showProjectDropdown && (
        <div className="absolute top-full right-0 mt-2 w-72 bg-white border rounded-lg shadow-lg z-50 overflow-hidden">
            <div className="flex items-center border-b p-2 space-x-2">
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                    ref={projectSearchRef}
                    type="text"
                    placeholder="Search projects..."
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && filteredProjects.length === 0 && projectSearch.trim()) {
                            handleCreateProject();
                        }
                    }}
                    className="w-full text-sm outline-none"
                />
                {projectSearch && (
                    <button onClick={() => setProjectSearch("")}>
                        <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                    </button>
                )}
            </div>
            <div className="max-h-48 overflow-y-auto">
                {filteredProjects.length > 0 ? (
                    filteredProjects.map((p, idx) => (
                        <button
                            key={p}
                            onClick={() => handleProjectSelect(p)}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 flex items-center space-x-2 transition-colors"
                        >
                            <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: PROJECT_COLORS[idx % PROJECT_COLORS.length] }}
                            />
                            <span>{p}</span>
                        </button>
                    ))
                ) : (
                    <div className="px-3 py-3 text-sm text-gray-500">
                        <p className="font-medium text-gray-700">No matching projects</p>
                        <p className="text-xs mt-0.5">
                            Press Ctrl+Enter to quickly{" "}
                            <button onClick={handleCreateProject} className="text-blue-500 hover:underline">
                                create &apos;{projectSearch}&apos;
                            </button>{" "}
                            Project.
                        </p>
                    </div>
                )}
            </div>
            <button
                onClick={handleCreateProject}
                className="w-full text-left px-3 py-2.5 text-sm text-blue-500 hover:bg-blue-50 flex items-center space-x-2 border-t font-medium transition-colors"
            >
                <PlusCircle className="w-4 h-4" />
                <span>Create new Project</span>
            </button>
        </div>
    );

    return (
        <div className="bg-white border rounded shadow-sm flex items-center p-2 mb-8 relative">
            {/* Description input */}
            <Input
                type="text"
                placeholder={mode === "timer" ? "What are you working on?" : "What have you worked on?"}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex-1 border-none shadow-none focus-visible:ring-0 text-base"
            />

            <div className="flex items-center space-x-4 border-l pl-4 shrink-0">
                {/* Project selector */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                        className="flex items-center text-blue-500 hover:text-blue-600 font-medium text-sm transition-colors"
                    >
                        <PlusCircle className="w-4 h-4 mr-1 stroke-[2.5]" />
                        {selectedProject || "Project"}
                    </button>
                    {projectDropdown}
                </div>

                <div className="w-px h-6 bg-gray-200" />

                <button className="text-gray-400 hover:text-gray-600 transition-colors">
                    <Tag className="w-5 h-5" />
                </button>

                <div className="w-px h-6 bg-gray-200" />

                <button className="text-gray-400 hover:text-gray-600 transition-colors">
                    <DollarSign className="w-5 h-5" />
                </button>

                {/* ── MODE-SPECIFIC AREA ── */}
                {mode === "timer" ? (
                    <>
                        {/* Timer display with animated styling */}
                        <div className={`text-3xl font-bold tracking-wider w-32 text-center font-mono transition-all ${
                            isRunning ? "text-blue-600 animate-pulse" : "text-gray-800"
                        }`}>
                            {formatDuration(elapsed)}
                        </div>

                        {/* Timer controls */}
                        <div className="flex rounded overflow-hidden">
                            {!isRunning && !isPaused ? (
                                <Button
                                    variant="default"
                                    onClick={handleStart}
                                    className="bg-green-500 hover:bg-green-600 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                >
                                    START
                                </Button>
                            ) : isRunning ? (
                                <>
                                    <Button
                                        variant="default"
                                        onClick={handlePause}
                                        className="bg-yellow-500 hover:bg-yellow-600 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                    >
                                        PAUSE
                                    </Button>
                                    <div className="w-px bg-yellow-400" />
                                    <Button
                                        variant="default"
                                        onClick={handleStop}
                                        className="bg-red-500 hover:bg-red-600 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                    >
                                        STOP
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button
                                        variant="default"
                                        onClick={handleStart}
                                        className="bg-green-500 hover:bg-green-600 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                    >
                                        RESUME
                                    </Button>
                                    <div className="w-px bg-green-400" />
                                    <Button
                                        variant="default"
                                        onClick={handleReset}
                                        className="bg-gray-400 hover:bg-gray-500 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                    >
                                        RESET
                                    </Button>
                                    <div className="w-px bg-gray-300" />
                                    <Button
                                        variant="default"
                                        onClick={handleStop}
                                        className="bg-red-500 hover:bg-red-600 rounded-none h-10 px-6 font-semibold tracking-wider text-white"
                                    >
                                        SAVE
                                    </Button>
                                </>
                            )}
                            <div className={`w-px ${isRunning ? "bg-yellow-400" : isPaused ? "bg-green-400" : "bg-gray-300"}`} />
                            <Button
                                variant="default"
                                size="icon"
                                onClick={toggleMode}
                                className={`${isRunning ? "bg-yellow-500 hover:bg-yellow-600" : isPaused ? "bg-green-500 hover:bg-green-600" : "bg-blue-500 hover:bg-blue-600"} rounded-none h-10 w-10 text-white`}
                            >
                                <List className="w-5 h-5" />
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Manual time range */}
                        <div className="flex items-center space-x-1.5">
                            <input
                                type="time"
                                value={manualStart}
                                onChange={(e) => {
                                    setManualStart(e.target.value);
                                    setManualDateError("");
                                }}
                                className="text-sm text-gray-700 border border-gray-200 rounded px-2 py-1.5 w-[90px] text-center focus:border-blue-400 focus:ring-1 focus:ring-blue-200 outline-none tabular-nums"
                            />
                            <span className="text-gray-400">-</span>
                            <input
                                type="time"
                                value={manualEnd}
                                onChange={(e) => {
                                    setManualEnd(e.target.value);
                                    setManualDateError("");
                                }}
                                className="text-sm text-gray-700 border border-gray-200 rounded px-2 py-1.5 w-[90px] text-center focus:border-blue-400 focus:ring-1 focus:ring-blue-200 outline-none tabular-nums"
                            />
                        </div>

                        <button className="text-gray-400 hover:text-gray-600 transition-colors">
                            <Calendar className="w-5 h-5" />
                        </button>

                        <span className="text-sm text-gray-600 font-medium">Today</span>

                        {/* Duration display */}
                        <div className="text-3xl font-bold tracking-wider w-32 text-center text-gray-800 font-mono">
                            {manualDuration}
                        </div>

                        {/* ADD + toggle with error handling */}
                        <div className="flex flex-col items-end space-y-1">
                            <div className="flex rounded text-white overflow-hidden">
                                <Button
                                    variant="default"
                                    onClick={handleAdd}
                                    className="bg-blue-500 hover:bg-blue-600 rounded-none h-10 px-6 font-semibold tracking-wider"
                                >
                                    ADD
                                </Button>
                                <div className="w-px bg-blue-400" />
                                <Button
                                    variant="default"
                                    size="icon"
                                    onClick={toggleMode}
                                    className="bg-blue-500 hover:bg-blue-600 rounded-none h-10 w-10"
                                >
                                    <Clock className="w-5 h-5" />
                                </Button>
                            </div>
                            {manualDateError && (
                                <span className="text-xs text-red-500 font-medium">{manualDateError}</span>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
