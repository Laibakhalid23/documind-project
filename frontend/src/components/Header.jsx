
import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  Settings,
  LogOut,
  X,
  Trash2,
  CheckCheck,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../features/auth/context/AuthContext";
import { useNotifications } from "../features/notifications/hooks/useNotifications";

function formatNotificationDate(dateString) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const {
    notifications,
    unreadCount,
    isLoading: isNotificationsLoading,
    isError: isNotificationsError,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    isMarkingAsRead,
    isMarkingAllAsRead,
    isDeleting,
  } = useNotifications();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  const isDocumentsPage = location.pathname === "/documents";
  const isWorkspacePage = location.pathname.startsWith("/workspace/");

  const pageTitle = isWorkspacePage
    ? "Document Workspace"
    : isDocumentsPage
      ? "Documents"
      : location.pathname.startsWith("/settings")
        ? "Settings"
        : location.pathname.startsWith("/recent")
          ? "Recent Documents"
          : "Workspace";

  const userName = user?.name || "DocuMind User";
  const userEmail = user?.email || "Your workspace";

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    if (params.has("search")) {
      setSearchQuery(params.get("search") || "");
    } else if (isDocumentsPage) {
      setSearchQuery("");
    }
  }, [location.pathname, location.search, isDocumentsPage]);

  useEffect(() => {
    if (!isDocumentsPage) {
      setIsSearchOpen(false);
    }
  }, [isDocumentsPage]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setIsSearchOpen(false);
      }

      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsSearchOpen(false);
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function toggleSearch() {
    setIsSearchOpen((previous) => !previous);
    setIsNotificationsOpen(false);
    setIsProfileOpen(false);
  }

  function toggleNotifications() {
    setIsNotificationsOpen((previous) => !previous);
    setIsSearchOpen(false);
    setIsProfileOpen(false);
  }

  function toggleProfile() {
    setIsProfileOpen((previous) => !previous);
    setIsSearchOpen(false);
    setIsNotificationsOpen(false);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();

    const query = searchQuery.trim();

    if (query) {
      navigate(`/documents?${new URLSearchParams({ search: query })}`);
    } else {
      navigate("/documents");
    }

    setIsSearchOpen(false);
  }

  function clearSearch() {
    setSearchQuery("");
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function handleNotificationClick(notification) {
    if (!notification.is_read) {
      markAsRead(notification.notification_id);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      {/* Page title */}
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold tracking-tight text-slate-800 sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      {/* Header actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">

        {/* Global document search */}
        {isDocumentsPage && (
          <div ref={searchRef} className="relative flex items-center">
            {isSearchOpen && (
              <div className="absolute right-0 top-12 z-50 w-[min(80vw,320px)] animate-in fade-in slide-in-from-top-1 duration-150 sm:w-80">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg shadow-slate-200/50 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100"
                >
                  <Search size={18} className="shrink-0 text-slate-400" />

                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search your documents..."
                    aria-label="Search documents"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label="Clear search"
                      className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X size={15} />
                    </button>
                  )}

                  <button
                    type="submit"
                    aria-label="Submit document search"
                    className="rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-700"
                  >
                    <Search size={15} />
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              onClick={toggleSearch}
              aria-label={isSearchOpen ? "Close search" : "Open search"}
              aria-expanded={isSearchOpen}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                isSearchOpen
                  ? "bg-indigo-50 text-indigo-600"
                  : "text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
              }`}
            >
              {isSearchOpen ? <X size={20} /> : <Search size={20} />}
            </button>
          </div>
        )}

        {/* Notifications */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={isNotificationsOpen}
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
              isNotificationsOpen
                ? "bg-indigo-50 text-indigo-600"
                : "text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
            }`}
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-12 z-50 w-[min(90vw,380px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

              {/* Dropdown header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Notifications
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
                  </p>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllAsRead()}
                    disabled={isMarkingAllAsRead}
                    className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isMarkingAllAsRead ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <CheckCheck size={14} />
                    )}
                    Mark all read
                  </button>
                )}
              </div>

              {/* Loading state */}
              {isNotificationsLoading && (
                <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-slate-500">
                  <LoaderCircle size={18} className="animate-spin" />
                  Loading notifications...
                </div>
              )}

              {/* Error state */}
              {!isNotificationsLoading && isNotificationsError && (
                <div className="flex flex-col items-center px-5 py-8 text-center">
                  <AlertCircle size={24} className="mb-2 text-red-500" />
                  <p className="text-sm font-medium text-slate-700">
                    Couldn't load notifications
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Please try again in a moment.
                  </p>
                </div>
              )}

              {/* Empty state */}
              {!isNotificationsLoading &&
                !isNotificationsError &&
                notifications.length === 0 && (
                  <div className="flex flex-col items-center px-5 py-10 text-center">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <Bell size={19} />
                    </div>
                    <p className="text-sm font-medium text-slate-700">
                      You're all caught up
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      New notifications will appear here.
                    </p>
                  </div>
                )}

              {/* Notification list */}
              {!isNotificationsLoading &&
                !isNotificationsError &&
                notifications.length > 0 && (
                  <div className="max-h-[380px] divide-y divide-slate-100 overflow-y-auto">
                    {notifications.map((notification) => (
                      <div
                        key={notification.notification_id}
                        className={`group flex gap-3 px-4 py-3 transition hover:bg-slate-50 ${
                          !notification.is_read ? "bg-indigo-50/40" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleNotificationClick(notification)}
                          disabled={isMarkingAsRead || Boolean(notification.is_read)}
                          className="min-w-0 flex-1 text-left disabled:cursor-default"
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                !notification.is_read
                                  ? "bg-indigo-600"
                                  : "bg-transparent"
                              }`}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-800">
                                {notification.title}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                {notification.message}
                              </p>
                              <p className="mt-1.5 text-[11px] text-slate-400">
                                {formatNotificationDate(notification.created_at)}
                              </p>
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteNotification(notification.notification_id)}
                          disabled={isDeleting}
                          aria-label="Delete notification"
                          title="Delete notification"
                          className="h-8 shrink-0 rounded-lg p-2 text-slate-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={toggleProfile}
            aria-label="Open profile menu"
            aria-expanded={isProfileOpen}
            className={`flex items-center gap-2 rounded-full p-1 transition ${
              isProfileOpen ? "bg-indigo-50" : "hover:bg-slate-100"
            }`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 ring-2 ring-white">
              {initials || "U"}
            </span>

            <ChevronDown
              size={15}
              className={`hidden text-slate-400 transition-transform sm:block ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {userName}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {userEmail}
                </p>
              </div>

              <div className="p-2">
                <Link
                  to="/settings"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
                >
                  <Settings size={17} />
                  Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={17} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
