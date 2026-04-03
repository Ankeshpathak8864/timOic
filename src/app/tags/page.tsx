import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { TagsView } from "@/components/tags-view";

export default function TagsPage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar activePage="tags" />

            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />

                <main className="flex-1 overflow-hidden">
                    <TagsView />
                </main>
            </div>
        </div>
    );
}
