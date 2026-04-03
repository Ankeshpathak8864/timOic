import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { Timesheet } from "@/components/timesheet";

import { useRouter } from "next/navigation";

export default function TimesheetPage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar activePage="timesheet" />

            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />

                <main className="flex-1 overflow-y-auto">
                    {/* Timesheet component now includes TimeTrackerInput internally */}
                    <Timesheet />
                </main>
            </div>
        </div>
    );
}
