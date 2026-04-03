import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { TeamReportsView } from "@/components/team-reports-view";

export default function AssignmentsPage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar activePage="reports" />
            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />
                <main className="flex-1 overflow-hidden">
                    <TeamReportsView initialTab="assignments" />
                </main>
            </div>
        </div>
    );
}
