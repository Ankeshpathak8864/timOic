"use client";

import { useState, useRef, useEffect } from "react";
import { HelpCircle, Bell, MoreHorizontal, Menu, User, Settings, Download, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export function Topbar() {
    const { user, signOut } = useAuth();
    const [profileOpen, setProfileOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);

    // Derive display values from the authenticated user
    const userEmail = user?.email ?? "user@example.com";
    const userName = userEmail.split("@")[0];
    const initials = userName
        .split(/[._-]/)
        .map((part: string) => part[0]?.toUpperCase() ?? "")
        .slice(0, 2)
        .join("")
        || "U";

    // Close on outside click
    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setProfileOpen(false);
            }
        }
        if (profileOpen) document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [profileOpen]);

    const handleLogout = async () => {
        setProfileOpen(false);
        await signOut();
    };

    return (
        <header className="h-14 border-b bg-white flex items-center justify-between px-4">
            <div className="flex items-center space-x-4">
                <div className="flex items-center w-60">
                    <Menu className="w-5 h-5 text-gray-500 mr-4 cursor-pointer" />
                    <div className="flex items-center text-blue-500 font-bold text-xl tracking-tight">
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="w-6 h-6 mr-1"
                        >
                            <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 16H11V14H13V16ZM14.17 10.74L13.5 11.42C12.87 12.06 12.5 12.5 12.5 13.5H11.5V13.25C11.5 12.15 11.87 11.7 12.5 11.08L13.34 10.23C13.68 9.89 13.88 9.45 13.88 9C13.88 7.9 12.98 7 11.88 7C10.78 7 9.88 7.9 9.88 9H8.88C8.88 7.34 10.22 6 11.88 6C13.54 6 14.88 7.34 14.88 9C14.88 9.68 14.61 10.3 14.17 10.74Z" />
                        </svg>
                        Clockify
                    </div>
                </div>

                <div className="flex items-center space-x-3 text-sm">
                    <span className="font-medium text-gray-700">lugality</span>
                    <MoreHorizontal className="w-4 h-4 text-gray-400 cursor-pointer" />
                    <Button variant="default" className="h-6 px-3 bg-[#03a9f4] hover:bg-sky-500 text-xs font-semibold rounded-sm tracking-widest text-white shadow-none uppercase">
                        Upgrade
                    </Button>
                </div>
            </div>

            <div className="flex items-center space-x-4 text-gray-500">
                <HelpCircle className="w-5 h-5 cursor-pointer hover:text-gray-700" />
                <Bell className="w-5 h-5 cursor-pointer hover:text-gray-700" />

                {/* Avatar + Profile Dropdown */}
                <div className="relative" ref={profileRef}>
                    <Avatar
                        className="w-8 h-8 rounded-full bg-purple-600 cursor-pointer"
                        onClick={() => setProfileOpen(!profileOpen)}
                    >
                        <AvatarFallback className="bg-purple-600 text-white font-medium text-xs">{initials}</AvatarFallback>
                    </Avatar>

                    {profileOpen && (
                        <div className="absolute right-0 top-full mt-2 w-[280px] bg-white rounded-lg shadow-xl border border-gray-200 z-[9999] overflow-hidden">
                            {/* User info header */}
                            <div className="flex flex-col items-center px-6 pt-6 pb-4">
                                <div className="w-16 h-16 rounded-full bg-purple-600 flex items-center justify-center text-white text-2xl font-bold mb-3">
                                    {initials}
                                </div>
                                <div className="text-lg font-semibold text-gray-800">{userName}</div>
                                <div className="text-sm text-gray-500 mt-0.5">{userEmail}</div>
                                <button className="mt-4 w-full border border-gray-300 rounded-full px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                                    Manage CAKE.com account
                                </button>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-gray-200" />

                            {/* Menu items */}
                            <div className="py-2">
                                <button
                                    onClick={() => { setProfileOpen(false); window.location.href = "/profile"; }}
                                    className="flex items-center gap-3 w-full px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <User className="w-5 h-5 text-gray-400" />
                                    My profile
                                </button>
                                <button
                                    onClick={() => { setProfileOpen(false); window.location.href = "/preferences"; }}
                                    className="flex items-center gap-3 w-full px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <Settings className="w-5 h-5 text-gray-400" />
                                    Preferences
                                </button>
                                <button
                                    onClick={() => { setProfileOpen(false); }}
                                    className="flex items-center gap-3 w-full px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                >
                                    <Download className="w-5 h-5 text-gray-400" />
                                    Download apps
                                </button>
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 w-full px-5 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                >
                                    <LogOut className="w-5 h-5 text-red-400" />
                                    Log out
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
