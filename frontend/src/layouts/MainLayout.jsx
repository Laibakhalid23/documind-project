
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  function closeSidebar() {
    setIsSidebarOpen(false);
  }

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50">

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
      />

      {/* Main Content */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">

        {/* Mobile Menu Button */}
        <div className="border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation"
            aria-expanded={isSidebarOpen}
            className="flex items-center gap-2 rounded-lg p-2 text-slate-700 transition hover:bg-slate-100"
          >
            <Menu size={21} />
            <span className="text-sm font-medium">
              Menu
            </span>
          </button>
        </div>

        <Header />

        <main className="min-w-0 flex-1 overflow-y-auto px-4 pb-6 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
