"use client";

import { useState, useMemo, useCallback } from "react";
import {
    Search,
    ChevronDown,
    ChevronUp,
    MoreVertical,
    X,
    Plus,
    Check,
} from "lucide-react";

/* ═══════════════════════════════════════════
   Types
   ═══════════════════════════════════════════ */

interface Member {
    id: string;
    name: string;
    email: string;
    billableRate: string;
    role: "Owner" | "Admin" | "Manager" | "Member";
    group: string;
    isYou?: boolean;
}

interface Group {
    id: string;
    name: string;
    members: string[];
}

interface GroupProject {
    title: string;
    amount: string;
    cost: string;
    profit: string;
    color: string;
}

type TabKey = "members" | "groups" | "reminders";
type SortKey = "name" | "email" | "billableRate" | "role" | "group";
type SortDir = "asc" | "desc";

/* ═══════════════════════════════════════════
   Seed Data
   ═══════════════════════════════════════════ */

const SEED_MEMBERS: Member[] = [
    {
        id: "1",
        name: "johndoe42",
        email: "johndoe42@gmail.com",
        billableRate: "--",
        role: "Owner",
        group: "Group",
        isYou: true,
    },
];

const SEED_GROUPS: Group[] = [];

const ROLE_COLORS: Record<string, string> = {
    Owner: "#4caf50",
    Admin: "#03a9f4",
    Manager: "#ff9800",
    Member: "#9e9e9e",
};

/* ═══════════════════════════════════════════
   Donut Chart (SVG)
   ═══════════════════════════════════════════ */

function DonutChart({
    slices,
    total,
}: {
    slices: { value: number; color: string }[];
    total: string;
}) {
    const size = 140;
    const strokeWidth = 22;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const sum = slices.reduce((a, s) => a + s.value, 0) || 1;
    let offset = 0;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* bg ring */}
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
                className="text-lg font-semibold"
                fill="#4a5568"
                fontSize="18"
            >
                {total}
            </text>
        </svg>
    );
}

/* ═══════════════════════════════════════════
   Add New Member Modal
   ═══════════════════════════════════════════ */

function AddMemberModal({
    onClose,
    onCreate,
}: {
    onClose: () => void;
    onCreate: (m: Omit<Member, "id">) => void;
}) {
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<Member["role"]>("Member");
    const [showRoleDropdown, setShowRoleDropdown] = useState(false);

    const handleAdd = () => {
        if (!email.trim()) return;
        const namePart = email.split("@")[0] || email;
        onCreate({
            name: namePart,
            email: email.trim(),
            billableRate: "--",
            role,
            group: "--",
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/30" onClick={onClose} />
            <div className="relative bg-white rounded-lg shadow-2xl w-[460px] z-10">
                <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-800">
                        Add New Member
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="px-6 py-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                            Email
                        </label>
                        <input
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter email address"
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                    </div>

                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                            Role
                        </label>
                        <button
                            type="button"
                            onClick={() => setShowRoleDropdown((v) => !v)}
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-left flex items-center justify-between hover:border-gray-400 transition-colors"
                        >
                            <span className="text-gray-800">{role}</span>
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                        </button>
                        {showRoleDropdown && (
                            <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded shadow-lg z-20">
                                {(
                                    ["Owner", "Admin", "Manager", "Member"] as Member["role"][]
                                ).map((r) => (
                                    <button
                                        key={r}
                                        className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                        onClick={() => {
                                            setRole(r);
                                            setShowRoleDropdown(false);
                                        }}
                                    >
                                        {r}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 px-6 pb-5 pt-2">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 text-sm text-[#03a9f4] hover:text-[#0288d1] font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAdd}
                        className="px-6 py-2 text-sm text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded font-medium transition-colors"
                    >
                        ADD
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Members Tab
   ═══════════════════════════════════════════ */

function MembersTab() {
    const [members, setMembers] = useState<Member[]>(SEED_MEMBERS);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("name");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [showAllFilter, setShowAllFilter] = useState(false);
    const [allFilter, setAllFilter] = useState("All");
    const [showBillableFilter, setShowBillableFilter] = useState(false);
    const [showRoleFilter, setShowRoleFilter] = useState(false);
    const [roleFilter, setRoleFilter] = useState("All");
    const [showGroupFilter, setShowGroupFilter] = useState(false);
    const [showExport, setShowExport] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [selectAll, setSelectAll] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const handleCreate = useCallback(
        (m: Omit<Member, "id">) => {
            setMembers((prev) => [
                ...prev,
                { ...m, id: Date.now().toString() },
            ]);
        },
        []
    );

    const handleDelete = useCallback((id: string) => {
        setMembers((prev) => prev.filter((m) => m.id !== id));
        setOpenMenuId(null);
    }, []);

    const handleSort = useCallback(
        (key: SortKey) => {
            if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
            else {
                setSortKey(key);
                setSortDir("asc");
            }
        },
        [sortKey]
    );

    const toggleSelect = useCallback((id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const toggleSelectAll = useCallback(() => {
        if (selectAll) setSelectedIds(new Set());
        else setSelectedIds(new Set(members.map((m) => m.id)));
        setSelectAll((v) => !v);
    }, [selectAll, members]);

    const displayed = useMemo(() => {
        let list = [...members];
        if (searchTerm) {
            const t = searchTerm.toLowerCase();
            list = list.filter(
                (m) =>
                    m.name.toLowerCase().includes(t) ||
                    m.email.toLowerCase().includes(t)
            );
        }
        if (roleFilter !== "All") {
            list = list.filter((m) => m.role === roleFilter);
        }
        list.sort((a, b) => {
            const av = a[sortKey].toLowerCase();
            const bv = b[sortKey].toLowerCase();
            const cmp = av < bv ? -1 : av > bv ? 1 : 0;
            return sortDir === "asc" ? cmp : -cmp;
        });
        return list;
    }, [members, searchTerm, sortKey, sortDir, roleFilter]);

    const SortIcon = ({ col }: { col: SortKey }) => (
        <span className="inline-flex flex-col ml-1 -space-y-1 text-gray-400">
            <ChevronUp
                className={`w-3 h-3 ${sortKey === col && sortDir === "asc" ? "text-gray-700" : ""
                    }`}
            />
            <ChevronDown
                className={`w-3 h-3 ${sortKey === col && sortDir === "desc" ? "text-gray-700" : ""
                    }`}
            />
        </span>
    );

    return (
        <div>
            {/* action bar */}
            <div className="flex items-center justify-end mb-4">
                <button
                    onClick={() => setShowModal(true)}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded border-2 border-[#03a9f4] hover:border-[#0288d1] tracking-wide transition-colors"
                >
                    ADD NEW MEMBER
                </button>
            </div>

            {/* filter bar */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
                <span className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                    Filter
                </span>

                {/* All dropdown */}
                <div className="relative">
                    <button
                        onClick={() => setShowAllFilter((v) => !v)}
                        className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                    >
                        {allFilter} <ChevronDown className="w-3 h-3" />
                    </button>
                    {showAllFilter && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                            {["All", "Active", "Inactive"].map((o) => (
                                <button
                                    key={o}
                                    className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${allFilter === o ? "text-blue-600 bg-blue-50" : ""
                                        }`}
                                    onClick={() => {
                                        setAllFilter(o);
                                        setShowAllFilter(false);
                                    }}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Billable rate */}
                <div className="relative">
                    <button
                        onClick={() => setShowBillableFilter((v) => !v)}
                        className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                    >
                        Billable rate <ChevronDown className="w-3 h-3" />
                    </button>
                    {showBillableFilter && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[140px]">
                            {["All", "With rate", "Without rate"].map((o) => (
                                <button
                                    key={o}
                                    className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                    onClick={() => setShowBillableFilter(false)}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Role */}
                <div className="relative">
                    <button
                        onClick={() => setShowRoleFilter((v) => !v)}
                        className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                    >
                        Role <ChevronDown className="w-3 h-3" />
                    </button>
                    {showRoleFilter && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                            {["All", "Owner", "Admin", "Manager", "Member"].map((o) => (
                                <button
                                    key={o}
                                    className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${roleFilter === o ? "text-blue-600 bg-blue-50" : ""
                                        }`}
                                    onClick={() => {
                                        setRoleFilter(o);
                                        setShowRoleFilter(false);
                                    }}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Group */}
                <div className="relative">
                    <button
                        onClick={() => setShowGroupFilter((v) => !v)}
                        className="flex items-center gap-1 text-sm text-gray-600 border-b border-dashed border-gray-400 pb-0.5 hover:text-gray-800 transition-colors"
                    >
                        Group <ChevronDown className="w-3 h-3" />
                    </button>
                    {showGroupFilter && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                            {["All", "Group"].map((o) => (
                                <button
                                    key={o}
                                    className="block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                    onClick={() => setShowGroupFilter(false)}
                                >
                                    {o}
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
                        placeholder="Search by name or email"
                        className="text-sm focus:outline-none w-48"
                    />
                </div>

                <button className="px-4 py-1.5 text-xs font-semibold tracking-wider border border-[#03a9f4] text-[#03a9f4] rounded hover:bg-[#03a9f4] hover:text-white transition-colors uppercase">
                    Apply Filter
                </button>
            </div>

            {/* table */}
            <div className="bg-white rounded shadow-sm border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-[#e8f0fe] text-sm font-semibold text-[#03a9f4]">
                    <span>Members</span>
                    <div className="relative">
                        <button
                            onClick={() => setShowExport((v) => !v)}
                            className="flex items-center gap-1 text-sm text-[#03a9f4] hover:text-[#0288d1] transition-colors"
                        >
                            Export <ChevronDown className="w-3 h-3" />
                        </button>
                        {showExport && (
                            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[100px]">
                                {["CSV", "Excel"].map((o) => (
                                    <button
                                        key={o}
                                        className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                        onClick={() => setShowExport(false)}
                                    >
                                        {o}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* columns */}
                <div className="grid grid-cols-[40px_1.2fr_1.5fr_1fr_0.8fr_1fr_40px] items-center px-4 py-2 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-center">
                        <input
                            type="checkbox"
                            checked={selectAll}
                            onChange={toggleSelectAll}
                            className="accent-[#03a9f4] w-3.5 h-3.5 cursor-pointer"
                        />
                    </div>
                    <button
                        onClick={() => handleSort("name")}
                        className="flex items-center gap-0.5 hover:text-gray-700 transition-colors"
                    >
                        Name <SortIcon col="name" />
                    </button>
                    <button
                        onClick={() => handleSort("email")}
                        className="flex items-center gap-0.5 hover:text-gray-700 transition-colors"
                    >
                        Email <SortIcon col="email" />
                    </button>
                    <span>Billable rate (USD)</span>
                    <button
                        onClick={() => handleSort("role")}
                        className="flex items-center gap-0.5 hover:text-gray-700 transition-colors"
                    >
                        Role
                    </button>
                    <span>Group</span>
                    <div />
                </div>

                {/* rows */}
                {displayed.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-gray-400">
                        No members found.
                    </div>
                )}
                {displayed.map((m) => (
                    <div
                        key={m.id}
                        className="grid grid-cols-[40px_1.2fr_1.5fr_1fr_0.8fr_1fr_40px] items-center px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors text-sm"
                    >
                        <div className="flex items-center justify-center">
                            <input
                                type="checkbox"
                                checked={selectedIds.has(m.id)}
                                onChange={() => toggleSelect(m.id)}
                                className="accent-[#03a9f4] w-3.5 h-3.5 cursor-pointer"
                            />
                        </div>
                        <span className="text-gray-800 font-medium">
                            {m.name}
                            {m.isYou && (
                                <span className="text-gray-400 ml-1 text-xs">(you)</span>
                            )}
                        </span>
                        <span className="text-gray-500">{m.email}</span>
                        <div className="flex items-center gap-2">
                            <span className="text-gray-500">{m.billableRate}</span>
                            <button className="text-xs text-[#03a9f4] border border-[#03a9f4] rounded px-2 py-0.5 hover:bg-[#03a9f4] hover:text-white transition-colors">
                                Change
                            </button>
                        </div>
                        <span>
                            <span
                                className="text-xs font-semibold px-2 py-1 rounded"
                                style={{
                                    backgroundColor:
                                        (ROLE_COLORS[m.role] || "#9e9e9e") + "20",
                                    color: ROLE_COLORS[m.role] || "#9e9e9e",
                                }}
                            >
                                {m.role}
                            </span>
                        </span>
                        <div className="flex items-center gap-1 text-gray-500">
                            <Plus className="w-4 h-4 text-[#03a9f4]" />
                            <span>{m.group}</span>
                        </div>

                        {/* 3-dot menu */}
                        <div className="relative flex items-center justify-center">
                            <button
                                onClick={() =>
                                    setOpenMenuId(openMenuId === m.id ? null : m.id)
                                }
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <MoreVertical className="w-4 h-4" />
                            </button>
                            {openMenuId === m.id && (
                                <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                                    <button
                                        className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                        onClick={() => setOpenMenuId(null)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="block w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                        onClick={() => handleDelete(m.id)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <AddMemberModal
                    onClose={() => setShowModal(false)}
                    onCreate={handleCreate}
                />
            )}
        </div>
    );
}

/* ═══════════════════════════════════════════
   Groups Tab
   ═══════════════════════════════════════════ */

const SEED_GROUP_PROJECTS: GroupProject[] = [
    { title: "Development", amount: "$1,000", cost: "$800", profit: "$200", color: "#03a9f4" },
    { title: "UX Design", amount: "$1,000", cost: "$500", profit: "$500", color: "#90caf9" },
    { title: "Marketing", amount: "$500", cost: "$500", profit: "$500", color: "#263238" },
];

function GroupsTab() {
    const [groups, setGroups] = useState<Group[]>(SEED_GROUPS);
    const [newGroupName, setNewGroupName] = useState("");
    const [visibility, setVisibility] = useState<"Private" | "Public">("Private");

    const handleAddGroup = () => {
        if (!newGroupName.trim()) return;
        setGroups((prev) => [
            ...prev,
            { id: Date.now().toString(), name: newGroupName.trim(), members: [] },
        ]);
        setNewGroupName("");
    };

    return (
        <div>
            {/* hero */}
            <div className="text-center py-8">
                <h2 className="text-xl font-semibold text-gray-700 mb-2">
                    Create groups to streamline management of users
                </h2>
                <p className="text-sm text-gray-400">
                    Add people to groups, and simplify management of people or track
                    progress on a group level.
                </p>
            </div>

            {/* add group */}
            <div className="flex items-center justify-center gap-3 mb-10">
                <input
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddGroup()}
                    placeholder="Add new group"
                    className="border border-gray-300 rounded px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <button
                    onClick={handleAddGroup}
                    className="px-6 py-2 text-sm text-white bg-[#03a9f4] hover:bg-[#0288d1] rounded font-semibold tracking-wide transition-colors"
                >
                    ADD
                </button>
            </div>

            {/* groups list */}
            {groups.length > 0 && (
                <div className="space-y-4 mb-8">
                    {groups.map((g) => (
                        <div
                            key={g.id}
                            className="bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-between shadow-sm"
                        >
                            <div className="flex items-center gap-3">
                                <span className="font-medium text-gray-800">{g.name}</span>
                                <span className="text-xs text-gray-400">
                                    {g.members.length} members
                                </span>
                            </div>
                            <button
                                onClick={() =>
                                    setGroups((prev) => prev.filter((x) => x.id !== g.id))
                                }
                                className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* project showcase + chart (demo) */}
            <div className="flex gap-8 items-start flex-wrap">
                {/* project card */}
                <div className="bg-white border border-gray-200 rounded-lg p-5 w-72 shadow-sm">
                    <h3 className="text-base font-semibold text-gray-800 mb-2">
                        Project X
                    </h3>
                    <p className="text-xs font-semibold text-gray-600 mb-0.5">
                        Visibility
                    </p>
                    <p className="text-xs text-gray-400 mb-2">
                        Only people you add to the project can track time on it.
                    </p>
                    <div className="flex items-center gap-4 mb-3">
                        <label className="flex items-center gap-1.5 cursor-pointer text-sm">
                            <input
                                type="radio"
                                name="visibility"
                                checked={visibility === "Private"}
                                onChange={() => setVisibility("Private")}
                                className="accent-[#03a9f4]"
                            />
                            Private
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-sm">
                            <input
                                type="radio"
                                name="visibility"
                                checked={visibility === "Public"}
                                onChange={() => setVisibility("Public")}
                                className="accent-[#03a9f4]"
                            />
                            Public
                        </label>
                    </div>

                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                        Groups
                    </p>
                    <div className="space-y-1">
                        {["Development", "UX Design", "Marketing"].map((g) => (
                            <div
                                key={g}
                                className="px-3 py-1.5 text-sm text-gray-600 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
                            >
                                {g}
                            </div>
                        ))}
                    </div>
                </div>

                {/* budget table + donut */}
                <div className="flex gap-6 items-center flex-1">
                    <div className="flex-1">
                        <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200 pb-2 mb-2">
                            <span>Title</span>
                            <span>Amount</span>
                            <span>Cost</span>
                            <span>Profit</span>
                        </div>
                        {SEED_GROUP_PROJECTS.map((p) => (
                            <div
                                key={p.title}
                                className="grid grid-cols-4 gap-2 text-sm py-2 border-b border-gray-100 items-center"
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: p.color }}
                                    />
                                    <span className="text-gray-800">{p.title}</span>
                                </div>
                                <span className="text-gray-600">{p.amount}</span>
                                <span className="text-gray-600">{p.cost}</span>
                                <span className="text-gray-600">{p.profit}</span>
                            </div>
                        ))}
                    </div>

                    <DonutChart
                        slices={[
                            { value: 40, color: "#03a9f4" },
                            { value: 35, color: "#90caf9" },
                            { value: 25, color: "#263238" },
                        ]}
                        total="122:00"
                    />
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Reminders Tab
   ═══════════════════════════════════════════ */

function RemindersTab() {
    const [condition, setCondition] = useState("Less");
    const [metric, setMetric] = useState("Their work capacity");
    const [basis, setBasis] = useState("Weekly");
    const [showConditionDropdown, setShowConditionDropdown] = useState(false);
    const [showMetricDropdown, setShowMetricDropdown] = useState(false);
    const [showBasisDropdown, setShowBasisDropdown] = useState(false);
    const [reminders, setReminders] = useState<
        { id: string; condition: string; metric: string; basis: string }[]
    >([]);

    const handleAdd = () => {
        setReminders((prev) => [
            ...prev,
            { id: Date.now().toString(), condition, metric, basis },
        ]);
    };

    // demo data for the preview cards
    const missedTargetUsers = [
        { name: "Josephine Rosen", hours: "0h", target: "8h" },
        { name: "Roger Tuberos", hours: "3h", target: "8h" },
        { name: "Synthia Lauren", hours: "7.5h", target: "8h" },
        { name: "Joshua M.", hours: "3h", target: "8h" },
        { name: "Diana Fernandez", hours: "7.5h", target: "8h" },
        { name: "Lorna Roshonia", hours: "5h", target: "8h" },
        { name: "Ashley Patterson", hours: "1h", target: "8h" },
        { name: "Russell Mo.", hours: "4h", target: "8h" },
        { name: "Ronald Matheson", hours: "2h", target: "8h" },
    ];

    return (
        <div>
            {/* upgrade banner */}
            <div className="bg-[#e3f2fd] border border-[#bbdefb] rounded px-4 py-2 mb-6 flex items-center gap-2 text-sm">
                <span className="font-semibold text-gray-600">STANDARD feature</span>
                <button className="px-3 py-1 text-xs font-semibold text-white bg-[#ff9800] rounded hover:bg-[#f57c00] transition-colors">
                    Upgrade
                </button>
            </div>

            {/* hero */}
            <div className="text-center py-6">
                <h2 className="text-xl font-semibold text-gray-700 mb-2">
                    Create reminders to keep work on track
                </h2>
                <p className="text-sm text-gray-400">
                    Notify team members and their managers when they missed their tracking
                    target or worked overtime.
                </p>
            </div>

            {/* reminder builder */}
            <div className="flex items-center justify-center gap-2 flex-wrap mb-4 text-sm text-gray-600">
                <span>If</span>
                <span className="text-[#03a9f4] border-b border-dashed border-[#03a9f4] cursor-pointer">
                    (select team members)
                </span>
                <span>tracks</span>

                {/* condition */}
                <div className="relative">
                    <button
                        onClick={() => setShowConditionDropdown((v) => !v)}
                        className="text-[#03a9f4] border-b border-dashed border-[#03a9f4] cursor-pointer flex items-center gap-0.5"
                    >
                        {condition}
                    </button>
                    {showConditionDropdown && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[100px]">
                            {["Less", "More", "Exactly"].map((o) => (
                                <button
                                    key={o}
                                    className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${condition === o ? "text-blue-600 bg-blue-50" : ""
                                        }`}
                                    onClick={() => {
                                        setCondition(o);
                                        setShowConditionDropdown(false);
                                    }}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <span>than</span>

                {/* metric */}
                <div className="relative">
                    <button
                        onClick={() => setShowMetricDropdown((v) => !v)}
                        className="text-[#03a9f4] border-b border-dashed border-[#03a9f4] cursor-pointer flex items-center gap-0.5"
                    >
                        {metric}
                    </button>
                    {showMetricDropdown && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[180px]">
                            {[
                                "Their work capacity",
                                "A fixed amount",
                                "Their billable target",
                            ].map((o) => (
                                <button
                                    key={o}
                                    className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${metric === o ? "text-blue-600 bg-blue-50" : ""
                                        }`}
                                    onClick={() => {
                                        setMetric(o);
                                        setShowMetricDropdown(false);
                                    }}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <span>on a</span>

                {/* basis */}
                <div className="relative">
                    <button
                        onClick={() => setShowBasisDropdown((v) => !v)}
                        className="text-[#03a9f4] border-b border-dashed border-[#03a9f4] cursor-pointer flex items-center gap-0.5"
                    >
                        {basis}
                    </button>
                    {showBasisDropdown && (
                        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-20 min-w-[120px]">
                            {["Daily", "Weekly", "Monthly"].map((o) => (
                                <button
                                    key={o}
                                    className={`block w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-600 transition-colors ${basis === o ? "text-blue-600 bg-blue-50" : ""
                                        }`}
                                    onClick={() => {
                                        setBasis(o);
                                        setShowBasisDropdown(false);
                                    }}
                                >
                                    {o}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <span>basis, send</span>
                <span className="text-[#03a9f4] border-b border-dashed border-[#03a9f4] cursor-pointer">
                    Them
                </span>
                <span>a reminder</span>

                <button
                    onClick={handleAdd}
                    className="ml-2 px-5 py-2 text-sm text-white bg-[#ff9800] hover:bg-[#f57c00] rounded font-semibold tracking-wide transition-colors"
                >
                    ADD
                </button>
            </div>

            {/* created reminders list */}
            {reminders.length > 0 && (
                <div className="max-w-2xl mx-auto mb-8 space-y-2">
                    {reminders.map((r) => (
                        <div
                            key={r.id}
                            className="flex items-center justify-between bg-white border border-gray-200 rounded px-4 py-3 shadow-sm text-sm"
                        >
                            <span className="text-gray-700">
                                If team members track{" "}
                                <span className="font-semibold text-[#03a9f4]">
                                    {r.condition}
                                </span>{" "}
                                than{" "}
                                <span className="font-semibold text-[#03a9f4]">
                                    {r.metric}
                                </span>{" "}
                                on a{" "}
                                <span className="font-semibold text-[#03a9f4]">
                                    {r.basis}
                                </span>{" "}
                                basis
                            </span>
                            <button
                                onClick={() =>
                                    setReminders((prev) => prev.filter((x) => x.id !== r.id))
                                }
                                className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* preview cards */}
            <div className="flex gap-6 justify-center flex-wrap mt-8">
                {/* Card 1: Who missed their target */}
                <div className="w-[380px] bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                    <div className="bg-[#e3f2fd] px-4 py-2 flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-[#03a9f4] flex items-center justify-center text-white text-[10px] font-bold">
                            C
                        </div>
                        <span className="text-xs font-semibold text-[#03a9f4]">
                            clockify
                        </span>
                    </div>
                    <div className="px-4 py-4">
                        <h3 className="text-base font-semibold text-gray-800 mb-1">
                            Who missed their target
                        </h3>
                        <p className="text-xs text-gray-400 mb-4">
                            Weekly · ACME workspace
                        </p>
                        <div className="grid grid-cols-4 gap-3">
                            {missedTargetUsers.map((u) => (
                                <div key={u.name} className="text-center">
                                    <p className="text-lg font-bold text-gray-700">{u.hours}</p>
                                    <p className="text-[10px] text-gray-400">of {u.target}</p>
                                    <p className="text-[10px] text-gray-500 mt-1 truncate">
                                        {u.name}
                                    </p>
                                </div>
                            ))}
                        </div>
                        <button className="mt-4 px-4 py-1.5 text-xs font-semibold text-white bg-[#03a9f4] rounded hover:bg-[#0288d1] transition-colors">
                            View report
                        </button>
                    </div>
                </div>

                {/* Card 2: You haven't tracked enough time */}
                <div className="w-[320px] bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                    <div className="bg-[#e3f2fd] px-4 py-2 flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-[#03a9f4] flex items-center justify-center text-white text-[10px] font-bold">
                            C
                        </div>
                        <span className="text-xs font-semibold text-[#03a9f4]">
                            clockify
                        </span>
                    </div>
                    <div className="px-4 py-4">
                        <h3 className="text-base font-semibold text-gray-800 mb-1">
                            You haven&apos;t tracked enough time
                        </h3>
                        <p className="text-xs text-gray-400 mb-4">
                            Daily · ACME workspace
                        </p>
                        <div className="space-y-1 mb-4">
                            <p className="text-sm text-gray-600">
                                Tracked: <span className="font-semibold">4.5h</span>
                            </p>
                            <p className="text-xs text-gray-400">Target: 7.5h</p>
                        </div>
                        <button className="px-4 py-1.5 text-xs font-semibold text-white bg-[#03a9f4] rounded hover:bg-[#0288d1] transition-colors">
                            Add time
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Team View (main export with tabs)
   ═══════════════════════════════════════════ */

const TABS: { key: TabKey; label: string }[] = [
    { key: "members", label: "MEMBERS" },
    { key: "groups", label: "GROUPS" },
    { key: "reminders", label: "REMINDERS" },
];

export function TeamView() {
    const [activeTab, setActiveTab] = useState<TabKey>("members");

    return (
        <div className="h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto px-6 py-6">
                {/* header */}
                <h1 className="text-2xl font-semibold text-gray-800 mb-4">Team</h1>

                {/* tabs */}
                <div className="flex border-b border-gray-200 mb-6">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-5 py-2.5 text-sm font-semibold tracking-wide transition-colors ${activeTab === tab.key
                                ? "text-[#03a9f4] border-b-2 border-[#03a9f4] bg-[#e3f2fd]"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* tab content */}
                {activeTab === "members" && <MembersTab />}
                {activeTab === "groups" && <GroupsTab />}
                {activeTab === "reminders" && <RemindersTab />}
            </div>
        </div>
    );
}
