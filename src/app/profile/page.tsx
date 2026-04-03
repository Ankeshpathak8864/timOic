import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export default function ProfilePage() {
    return (
        <div className="flex h-screen w-full bg-[#f2f6f8] overflow-hidden font-sans text-gray-800">
            <Sidebar />
            <div className="flex flex-col flex-1 h-full overflow-hidden">
                <Topbar />
                <main className="flex-1 overflow-y-auto">
                    <div className="px-8 pt-6 pb-8">
                        <h1 className="text-2xl font-normal text-gray-600 mb-6">My profile</h1>

                        <div className="bg-white rounded-lg border border-gray-200 p-8">
                            <h2 className="text-lg font-bold text-gray-800 mb-1">Personal info</h2>
                            <p className="text-sm text-gray-400 mb-6">
                                Your log-in credentials and the name that is displayed in reports.
                            </p>

                            {/* Avatar */}
                            <div className="w-16 h-16 rounded-lg bg-purple-600 flex items-center justify-center text-white text-2xl font-bold mb-8">
                                AN
                            </div>

                            {/* Name */}
                            <div className="mb-5">
                                <label className="block text-sm text-gray-400 mb-1">Name</label>
                                <div className="text-base font-medium text-gray-800">johndoe42</div>
                            </div>

                            {/* Email */}
                            <div className="mb-6">
                                <label className="block text-sm text-gray-400 mb-1">Email</label>
                                <div className="text-base font-medium text-gray-800">johndoe42@gmail.com</div>
                            </div>

                            {/* Manage button */}
                            <button className="px-5 py-2.5 text-sm font-medium text-white bg-[#1a1a2e] rounded-full hover:bg-[#2a2a3e] transition-colors">
                                Manage CAKE.com account
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
