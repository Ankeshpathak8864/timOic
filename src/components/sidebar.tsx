"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  LayoutDashboard,
  PieChart,
  Briefcase,
  Users,
  User,
  Tags,
  ChevronDown,
  ChevronRight,
  ListTodo,
  MoreHorizontal,
} from "lucide-react";

const mainLinks = [
  { name: "TIMESHEET", icon: <ListTodo className="w-5 h-5 mr-3" />, href: "/timesheet", key: "timesheet" },
  { name: "TIME TRACKER", icon: <Clock className="w-5 h-5 mr-3" />, href: "/", key: "tracker" },
  { name: "CALENDAR", icon: <Calendar className="w-5 h-5 mr-3" />, href: "/calendar", key: "calendar" },
];

const manageLinks = [
  { name: "PROJECTS", icon: <Briefcase className="w-5 h-5 mr-3" />, href: "/projects", key: "projects" },
  { name: "TEAM", icon: <Users className="w-5 h-5 mr-3" />, href: "/team", key: "team" },
  { name: "CLIENTS", icon: <User className="w-5 h-5 mr-3" />, href: "/clients", key: "clients" },
  { name: "TAGS", icon: <Tags className="w-5 h-5 mr-3" />, href: "/tags", key: "tags" },
];

const reportSubMenu = [
  {
    heading: "TIME",
    items: [
      { name: "Summary", href: "/reports/summary" },
      { name: "Detailed", href: "/reports/detailed" },
      { name: "Weekly", href: "/reports/weekly" },
      { name: "Shared", href: "/reports/shared" },
    ],
  },
  {
    heading: "TEAM",
    items: [
      { name: "Attendance", href: "/reports/attendance" },
      { name: "Assignments", href: "/reports/assignments" },
    ],
  },
  {
    heading: "EXPENSE",
    items: [
      { name: "Detailed", href: "/reports/expense-detailed" },
    ],
  },
];

interface SidebarProps {
  activePage?: string;
}

export function Sidebar({ activePage = "tracker" }: SidebarProps) {
  const isDashboardActive = activePage === "dashboard";
  const isReportsActive = activePage === "reports";

  const [reportsHover, setReportsHover] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const reportsRef = useRef<HTMLLIElement>(null);
  const hideTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showMenu = useCallback(() => {
    if (hideTimeout.current) clearTimeout(hideTimeout.current);
    if (reportsRef.current) {
      const rect = reportsRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.top, left: rect.right });
    }
    setReportsHover(true);
  }, []);

  const hideMenu = useCallback(() => {
    hideTimeout.current = setTimeout(() => setReportsHover(false), 150);
  }, []);

  const keepMenu = useCallback(() => {
    if (hideTimeout.current) clearTimeout(hideTimeout.current);
  }, []);

  return (
    <aside className="w-64 h-screen bg-white border-r flex flex-col pt-4 overflow-y-auto">
      <div className="flex-1">
        <ul className="mb-6">
          {mainLinks.map((link) => {
            const isActive = link.key === activePage;
            return (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className={`flex items-center px-4 py-3 text-sm font-medium ${isActive
                    ? "bg-[#e4ebfa] text-blue-600 border-l-4 border-blue-600"
                    : "text-gray-600 hover:bg-gray-100 border-l-4 border-transparent"
                    }`}
                >
                  <div className={isActive ? "text-blue-600" : "text-gray-400"}>
                    {link.icon}
                  </div>
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mb-6">
          <p className="px-4 text-xs font-semibold text-gray-400 mb-2 tracking-wider">ANALYZE</p>
          <ul>
            {/* Dashboard */}
            <li>
              <Link
                href="/dashboard"
                className={`flex items-center px-4 py-3 text-sm font-medium ${isDashboardActive
                  ? "bg-[#e4ebfa] text-blue-600 border-l-4 border-blue-600"
                  : "text-gray-600 hover:bg-gray-100 border-l-4 border-transparent"
                  }`}
              >
                <div className={isDashboardActive ? "text-blue-600" : "text-gray-400"}>
                  <LayoutDashboard className="w-5 h-5 mr-3" />
                </div>
                DASHBOARD
              </Link>
            </li>

            {/* Reports with hover submenu */}
            <li
              ref={reportsRef}
              onMouseEnter={showMenu}
              onMouseLeave={hideMenu}
            >
              <Link
                href="/reports"
                className={`flex items-center justify-between px-4 py-3 text-sm font-medium ${isReportsActive
                  ? "bg-[#e4ebfa] text-blue-600 border-l-4 border-blue-600"
                  : "text-gray-600 hover:bg-gray-100 border-l-4 border-transparent"
                  }`}
              >
                <div className="flex items-center">
                  <div className={isReportsActive ? "text-blue-600" : "text-gray-400"}>
                    <PieChart className="w-5 h-5 mr-3" />
                  </div>
                  REPORTS
                </div>
                <div className="flex items-center gap-1">
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                  <MoreHorizontal className="w-4 h-4 text-gray-400" />
                </div>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="px-4 text-xs font-semibold text-gray-400 mb-2 tracking-wider">MANAGE</p>
          <ul>
            {manageLinks.map((link) => {
              const isActive = link.key === activePage;
              return (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className={`flex items-center px-4 py-3 text-sm font-medium ${isActive
                      ? "bg-[#e4ebfa] text-blue-600 border-l-4 border-blue-600"
                      : "text-gray-600 hover:bg-gray-100 border-l-4 border-transparent"
                      }`}
                  >
                    <div className={isActive ? "text-blue-600" : "text-gray-400"}>{link.icon}</div>
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <button className="flex items-center w-full px-4 py-3 mt-2 text-sm font-medium text-gray-500 hover:bg-gray-100">
          <ChevronDown className="w-4 h-4 mr-3" />
          SHOW MORE
        </button>
      </div>

      {/* Fixed-position Reports flyout (outside sidebar overflow) */}
      {reportsHover && (
        <div
          className="fixed z-[9999] bg-white border border-gray-200 rounded-lg shadow-xl w-[180px] py-2"
          style={{ top: menuPos.top, left: menuPos.left }}
          onMouseEnter={keepMenu}
          onMouseLeave={hideMenu}
        >
          {reportSubMenu.map((section, si) => (
            <div key={si}>
              <div className="px-4 pt-3 pb-1 text-[11px] font-semibold text-gray-400 tracking-wider uppercase">
                {section.heading}
              </div>
              {section.items.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
