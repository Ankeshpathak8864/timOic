import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { CalendarView } from "@/components/calendar-view";

export default function CalendarPage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar activePage="calendar" />

            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />

                <main className="flex-1 overflow-hidden">
                    <CalendarView />
                </main>
            </div>
        </div>
    );
}
