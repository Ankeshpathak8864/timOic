"use client";

import { useState, useMemo, useCallback } from "react";
import {
    Search,
    ChevronDown,
    ChevronUp,
    Star,
    MoreVertical,
    X,
    Check,
} from "lucide-react";

/* ───────────────── types ───────────────── */

interface Project {
    id: string;
    name: string;
    client: string;
    tracked: string;
    amount: string;
    progress: string;
    access: "Public" | "Private";
    color: string;
    starred: boolean;
}

type SortKey = "name" | "client" | "tracked" | "amount" | "progress" | "access";
type SortDir = "asc" | "desc";

/* ────────────── preset colors ──────────── */

const PRESET_COLORS = [
    "#03a9f4", "#4caf50", "#ff9800", "#e91e63",
    "#9c27b0", "#3f51b5", "#009688", "#795548",
    "#607d8b", "#f44336", "#ff5722", "#00bcd4",
    "#8bc34a", "#cddc39", "#ffc107", "#673ab7",
];

/* ──────────── seed data ──────────── */

const SEED_PROJECTS: Project[] = [
    { id: "1", name: "demo", client: "--", tracked: "0,00h", amount: "0,00 USD", progress: "-", access: "Public", color: "#03a9f4", starred: false },
    { id: "2", name: "dflddf", client: "--", tracked: "0,00h", amount: "0,00 USD", progress: "-", access: "Public", color: "#e91e63", starred: false },
    { id: "3", name: "project-1", client: "--", tracked: "0,82h", amount: "0,00 USD", progress: "-", access: "Public", color: "#e91e63", starred: false },
    { id: "4", name: "sds", client: "--", tracked: "0,00h", amount: "0,00 USD", progress: "-", access: "Public", color: "#03a9f4", starred: false },
];

/* ═══════════════════════════════════════════
   Create‑New‑Project Modal
   ═══════════════════════════════════════════ */

function CreateProjectModal({
    onClose,
    onCreate,
}: {
    onClose: () => void;
    onCreate: (p: Omit<Project, "id" | "tracked" | "amount" | "progress" | "starred">) => void;
}) {
    const [name, setName] = useState("");
    const [client, setClient] = useState("");
    const [color, setColor] = useState("#03a9f4");
    const [isPublic, setIsPublic] = useState(true);
    const [template, setTemplate] = useState("No template");
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [showClientDropdown, setShowClientDropdown] = useState(false);
    const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);

    const clients = ["Select client", "Client A", "Client B", "Client C"];
    const templates = ["No template", "Software Dev", "Marketing", "Design"];

    const handleCreate = () => {
        if (!name.trim()) return;
        onCreate({
            name: name.trim(),
            client: client || "--",
            access: isPublic ? "Public" : "Private",
            color,
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* backdrop */}
            <div className="absolute inset-0 bg-black/30" onClick={onClose} />

            {/* dialog */}
            <div className="relative bg-white rounded-lg shadow-2xl w-[520px] z-10">
                {/* header */}
                <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-800">Create new Project</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* body */}
                <div className="px-6 py-5 space-y-4">
                    {/* row 1: name + client */}
                    <div className="flex gap-3">
                        <input
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter Project name"
                            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />

                        {/* client dropdown */}
                        <div className="relative flex-1">
                            <button
                                type="button"
                                onClick={() => setShowClientDropdown((v) => !v)}
                                className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-left flex items-center justify-between hover:border-gray-400 transition-colors"
                            >
                                <span className={client ? "text-gray-800" : "text-gray-400"}>
                                    {client || "Select client"}
                                </span>
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                            </button>
                            {showClientDropdown && (
                                <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded shadow-lg z-20">
                                    {clients.map((c) => (
                                        <button
                                            key={c}
                                            className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                            onClick={() => {
                                                setClient(c === "Select client" ? "" : c);
                                                setShowClientDropdown(false);
                                            }}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* row 2: color + public + template */}
                    <div className="flex items-center gap-3">
                        {/* color picker */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowColorPicker((v) => !v)}
                                className="flex items-center gap-1 border border-gray-300 rounded px-2 py-2 hover:border-gray-400 transition-colors"
                            >
                                <span
                                    className="w-5 h-5 rounded"
                                    style={{ backgroundColor: color }}
                                />
                                <ChevronDown className="w-3 h-3 text-gray-400" />
                            </button>
                            {showColorPicker && (
                                <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 p-2 grid grid-cols-4 gap-1 w-[140px]">
                                    {PRESET_COLORS.map((c) => (
                                        <button
                                            key={c}
                                            className="w-7 h-7 rounded flex items-center justify-center hover:scale-110 transition-transform"
                                            style={{ backgroundColor: c }}
                                            onClick={() => {
                                                setColor(c);
                                                setShowColorPicker(false);
                                            }}
                                        >
                                            {c === color && <Check className="w-4 h-4 text-white" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* public toggle */}
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <span
                                className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isPublic ? "bg-[#03a9f4] border-[#03a9f4]" : "border-gray-300 bg-white"
                                    }`}
                                onClick={() => setIsPublic((v) => !v)}
                            >
                                {isPublic && <Check className="w-3.5 h-3.5 text-white" />}
                            </span>
                            <span className="text-sm text-gray-600">Public</span>
                        </label>

                        {/* template dropdown */}
                        <div className="relative flex-1">
                            <button
                                type="button"
                                onClick={() => setShowTemplateDropdown((v) => !v)}
                                className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-left flex items-center justify-between hover:border-gray-400 transition-colors"
                            >
                                <span className="text-gray-600">{template}</span>
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                            </button>
                            {showTemplateDropdown && (
                                <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded shadow-lg z-20">
                                    {templates.map((t) => (
                                        <button
                                            key={t}
                                            className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                            onClick={() => {
                                                setTemplate(t);
                                                setShowTemplateDropdown(false);
                                            }}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* footer */}
                <div className="flex items-center justify-end gap-3 px-6 pb-5 pt-2">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 text-sm text-[#03a9f4] hover:text-[#0288d1] font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleCreate}
                        className="px-6 py-2 text-sm text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded font-medium transition-colors"
                    >
                        CREATE
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Projects View (main export)
   ═══════════════════════════════════════════ */

export function ProjectsView() {
    const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("name");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [activeFilter, setActiveFilter] = useState("Active");
    const [accessFilter, setAccessFilter] = useState("All");
    const [showActiveDropdown, setShowActiveDropdown] = useState(false);
    const [showAccessDropdown, setShowAccessDropdown] = useState(false);
    const [showClientFilter, setShowClientFilter] = useState(false);
    const [showBillingFilter, setShowBillingFilter] = useState(false);
    const [showExportDropdown, setShowExportDropdown] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [selectAll, setSelectAll] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    /* ── create project ── */
    const handleCreate = useCallback(
        (p: Omit<Project, "id" | "tracked" | "amount" | "progress" | "starred">) => {
            const newProject: Project = {
                ...p,
                id: Date.now().toString(),
                tracked: "0,00h",
                amount: "0,00 USD",
                progress: "-",
                starred: false,
            };
            setProjects((prev) => [...prev, newProject]);
        },
        [],
    );

    /* ── delete project ── */
    const handleDelete = useCallback((id: string) => {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setOpenMenuId(null);
    }, []);

    /* ── star toggle ── */
    const toggleStar = useCallback((id: string) => {
        setProjects((prev) =>
            prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)),
        );
    }, []);

    /* ── sort ── */
    const handleSort = useCallback(
        (key: SortKey) => {
            if (sortKey === key) {
                setSortDir((d) => (d === "asc" ? "desc" : "asc"));
            } else {
                setSortKey(key);
                setSortDir("asc");
            }
        },
        [sortKey],
    );

    /* ── select row ── */
    const toggleSelect = useCallback((id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const toggleSelectAll = useCallback(() => {
        if (selectAll) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(projects.map((p) => p.id)));
        }
        setSelectAll((v) => !v);
    }, [selectAll, projects]);

    /* ── filtered + sorted ── */
    const displayed = useMemo(() => {
        let list = [...projects];
        // search
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            list = list.filter((p) => p.name.toLowerCase().includes(term));
        }
        // access filter
        if (accessFilter !== "All") {
            list = list.filter((p) => p.access === accessFilter);
        }
        // sort
        list.sort((a, b) => {
            const av = a[sortKey].toLowerCase();
            const bv = b[sortKey].toLowerCase();
            const cmp = av < bv ? -1 : av > bv ? 1 : 0;
            return sortDir === "asc" ? cmp : -cmp;
        });
        return list;
    }, [projects, searchTerm, sortKey, sortDir, accessFilter]);

    /* ── sort icon ── */
    const SortIcon = ({ col }: { col: SortKey }) => (
        <span className="inline-flex flex-col ml-1 -space-y-1 text-gray-400">
            <ChevronUp className={`w-3 h-3 ${sortKey === col && sortDir === "asc" ? "text-gray-700" : ""}`} />
            <ChevronDown className={`w-3 h-3 ${sortKey === col && sortDir === "desc" ? "text-gray-700" : ""}`} />
        </span>
    );

    return (
        <div className="h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto px-6 py-6">
                {/* ── header ── */}
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-semibold text-gray-800">Projects</h1>
                    <button
                        onClick={() => setShowModal(true)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded border-2 border-[#03a9f4] hover:border-[#0288d1] tracking-wide transition-colors"
                    >
                        CREATE NEW PROJECT
                    </button>
                </div>

                {/* ── filter bar ── */}
                <div className="flex items-center gap-3 mb-4 flex-wrap">
                    <span className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Filter</span>

                    {/* Active dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowActiveDropdown((v) => !v)}
                            className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                        >
                            {activeFilter} <ChevronDown className="w-3 h-3" />
                        </button>
                        {showActiveDropdown && (
                            <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                {["Active", "Archived", "All"].map((opt) => (
                                    <button
                                        key={opt}
                                        className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${activeFilter === opt ? "text-blue-600 bg-blue-50" : ""
                                            }`}
                                        onClick={() => {
                                            setActiveFilter(opt);
                                            setShowActiveDropdown(false);
                                        }}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Client dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowClientFilter((v) => !v)}
                            className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                        >
                            Client <ChevronDown className="w-3 h-3" />
                        </button>
                        {showClientFilter && (
                            <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                {["All", "Client A", "Client B", "Client C"].map((opt) => (
                                    <button
                                        key={opt}
                                        className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                        onClick={() => setShowClientFilter(false)}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Access dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowAccessDropdown((v) => !v)}
                            className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                        >
                            Access <ChevronDown className="w-3 h-3" />
                        </button>
                        {showAccessDropdown && (
                            <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                {["All", "Public", "Private"].map((opt) => (
                                    <button
                                        key={opt}
                                        className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${accessFilter === opt ? "text-blue-600 bg-blue-50" : ""
                                            }`}
                                        onClick={() => {
                                            setAccessFilter(opt);
                                            setShowAccessDropdown(false);
                                        }}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Billing dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowBillingFilter((v) => !v)}
                            className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                        >
                            Billing <ChevronDown className="w-3 h-3" />
                        </button>
                        {showBillingFilter && (
                            <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                {["All", "Billable", "Non‑billable"].map((opt) => (
                                    <button
                                        key={opt}
                                        className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                        onClick={() => setShowBillingFilter(false)}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* search */}
                    <div className="flex items-center border border-gray-300 rounded px-2 py-1.5 bg-white ml-auto">
                        <Search className="w-4 h-4 text-gray-400 mr-2" />
                        <input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Find by name"
                            className="text-sm focus:outline-none w-44"
                        />
                    </div>

                    <button className="px-4 py-1.5 text-xs font-semibold tracking-wider border border-[#03a9f4] text-[#03a9f4] rounded hover:bg-[#03a9f4] hover:text-white transition-colors uppercase">
                        Apply Filter
                    </button>
                </div>

                {/* ── table ── */}
                <div className="bg-white rounded shadow-sm border border-gray-200 overflow-hidden">
                    {/* table header bar */}
                    <div className="flex items-center justify-between px-4 py-2 bg-[#e8f0fe] text-sm font-semibold text-[#03a9f4]">
                        <span>Projects</span>
                        {/* export dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setShowExportDropdown((v) => !v)}
                                className="flex items-center gap-1 text-sm text-[#03a9f4] hover:text-[#0288d1] transition-colors"
                            >
                                Export <ChevronDown className="w-3 h-3" />
                            </button>
                            {showExportDropdown && (
                                <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[100px]">
                                    {["CSV", "Excel"].map((opt) => (
                                        <button
                                            key={opt}
                                            className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                            onClick={() => setShowExportDropdown(false)}
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* column headers */}
                    <div className="grid grid-cols-[40px_1fr_1fr_1fr_1fr_1fr_1fr_40px_40px] items-center px-4 py-2 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center justify-center">
                            <input
                                type="checkbox"
                                checked={selectAll}
                                onChange={toggleSelectAll}
                                className="accent-[#03a9f4] w-3.5 h-3.5 cursor-pointer"
                            />
                        </div>
                        <button onClick={() => handleSort("name")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Name <SortIcon col="name" />
                        </button>
                        <button onClick={() => handleSort("client")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Client <SortIcon col="client" />
                        </button>
                        <button onClick={() => handleSort("tracked")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Tracked <SortIcon col="tracked" />
                        </button>
                        <button onClick={() => handleSort("amount")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Amount <SortIcon col="amount" />
                        </button>
                        <button onClick={() => handleSort("progress")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Progress <SortIcon col="progress" />
                        </button>
                        <button onClick={() => handleSort("access")} className="flex items-center gap-0.5 hover:text-gray-700 transition-colors">
                            Access
                        </button>
                        {/* star + menu column headers — empty */}
                        <div />
                        <div />
                    </div>

                    {/* rows */}
                    {displayed.length === 0 && (
                        <div className="px-4 py-8 text-center text-sm text-gray-400">No projects found.</div>
                    )}
                    {displayed.map((p) => (
                        <div
                            key={p.id}
                            className="grid grid-cols-[40px_1fr_1fr_1fr_1fr_1fr_1fr_40px_40px] items-center px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors text-sm"
                        >
                            {/* checkbox */}
                            <div className="flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={selectedIds.has(p.id)}
                                    onChange={() => toggleSelect(p.id)}
                                    className="accent-[#03a9f4] w-3.5 h-3.5 cursor-pointer"
                                />
                            </div>

                            {/* name with color dot */}
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                                <span className="text-[#03a9f4] font-medium hover:underline cursor-pointer">{p.name}</span>
                            </div>

                            <span className="text-gray-500">{p.client}</span>
                            <span className="text-gray-700">{p.tracked}</span>
                            <span className="text-gray-700">{p.amount}</span>
                            <span className="text-gray-500">{p.progress}</span>
                            <span className="text-gray-700">{p.access}</span>

                            {/* star */}
                            <button
                                onClick={() => toggleStar(p.id)}
                                className="flex items-center justify-center text-gray-300 hover:text-yellow-400 transition-colors"
                            >
                                <Star className={`w-4 h-4 ${p.starred ? "fill-yellow-400 text-yellow-400" : ""}`} />
                            </button>

                            {/* 3‑dot menu */}
                            <div className="relative flex items-center justify-center">
                                <button
                                    onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <MoreVertical className="w-4 h-4" />
                                </button>
                                {openMenuId === p.id && (
                                    <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                        <button
                                            className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                            onClick={() => setOpenMenuId(null)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            className="block w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                            onClick={() => handleDelete(p.id)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── modal ── */}
            {showModal && (
                <CreateProjectModal onClose={() => setShowModal(false)} onCreate={handleCreate} />
            )}
        </div>
    );
}
