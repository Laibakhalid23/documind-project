
import { NavLink } from "react-router-dom";
import {
  FileText,
  Settings,
  Brain,
  X,
} from "lucide-react";

function Sidebar({ isOpen, onClose }) {
  const navItems = [
    {
      name: "Documents",
      path: "/documents",
      icon: FileText,
    },
    {
      name: "Settings",
      path: "/settings",
      icon: Settings,
    },
  ];

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50
        flex h-screen w-64 shrink-0 flex-col
        border-r border-slate-200 bg-white p-5
        transition-transform duration-300 ease-in-out
        lg:sticky lg:top-0 lg:translate-x-0
        ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }
      `}
      aria-label="Main navigation"
    >
      {/* Brand */}
      <div className="mb-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-600 p-2">
            <Brain size={22} className="text-white" />
          </div>

          <span className="text-xl font-bold text-slate-900">
            DocuMind
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-200 pt-4">
        <p className="text-xs text-slate-400">
          Document & Research Intelligence
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
