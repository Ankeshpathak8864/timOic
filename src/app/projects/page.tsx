import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { ProjectsView } from "@/components/projects-view";

export default function ProjectsPage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar activePage="projects" />

            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />

                <main className="flex-1 overflow-hidden">
                    <ProjectsView />
                </main>
            </div>
        </div>
    );
}
