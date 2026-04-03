"use client";

import { useState, useCallback } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { TimeTrackerInput, TimeEntry } from "@/components/time-tracker-input";
import { TimeEntryList } from "@/components/time-entry-list";

export default function Home() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [projects, setProjects] = useState<string[]>(["demo", "project-1"]);

  const handleAddEntry = useCallback((entry: TimeEntry) => {
    setEntries((prev) => [entry, ...prev]);
  }, []);

  const handleCreateProject = useCallback((name: string) => {
    setProjects((prev) => (prev.includes(name) ? prev : [...prev, name]));
  }, []);

  const handlePlayEntry = useCallback((entry: TimeEntry) => {
    // re-start timer with same project (placeholder — just logs for now)
    console.log("Replay entry:", entry);
  }, []);

  return (
    <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
      <Sidebar activePage="tracker" />

      <div className="flex flex-col flex-1 h-full overflow-hidden">
        <Topbar />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto">
            <TimeTrackerInput
              onAddEntry={handleAddEntry}
              projects={projects}
              onCreateProject={handleCreateProject}
            />
            <TimeEntryList entries={entries} onPlayEntry={handlePlayEntry} />
          </div>
        </main>
      </div>
    </div>
  );
}
