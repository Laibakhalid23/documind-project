
import { useState } from "react";

import {
  User,
  ShieldCheck,
  Mail,
  CalendarDays,
  Save,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../../auth/context/AuthContext";

import {
  changeUserPassword,
} from "../../../services/api/authService";

function SettingsPage() {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [profileMessage, setProfileMessage] = useState(null);
  const [passwordMessage, setPasswordMessage] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const formattedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Not available";

  function getErrorMessage(error) {
    return error?.message || "Something went wrong. Please try again.";
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();

    setProfileMessage(null);

    const normalizedName = name.trim();

    if (normalizedName.length < 2) {
      setProfileMessage({
        type: "error",
        text: "Name must contain at least 2 characters.",
      });
      return;
    }

    try {
      setProfileLoading(true);

      await updateProfile({ name: normalizedName });

      setProfileMessage({
        type: "success",
        text: "Your profile has been updated successfully.",
      });
    } catch (error) {
      setProfileMessage({
        type: "error",
        text: getErrorMessage(error),
      });
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();

    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordMessage({
        type: "error",
        text: "New password must contain at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    try {
      setPasswordLoading(true);

      const result = await changeUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordMessage({
        type: "success",
        text: result.message || "Password changed successfully.",
      });
    } catch (error) {
      setPasswordMessage({
        type: "error",
        text: getErrorMessage(error),
      });
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 pb-10">
      {/* Page introduction */}
      <div>
        <p className="mt-2 text-sm text-slate-500">
          Manage your account information and security preferences.
        </p>
      </div>

      {/* Account information */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <User size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-800">
              Profile Information
            </h2>
            <p className="text-sm text-slate-500">
              Manage your personal account details.
            </p>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-7 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">
              {user?.name
                ?.split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0].toUpperCase())
                .join("") || "U"}
            </div>

            <div>
              <h3 className="font-semibold text-slate-800">
                {user?.name || "DocuMind User"}
              </h3>
              <p className="text-sm text-slate-500">
                DocuMind Account
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Full name
              </label>

              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={100}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <Mail size={17} className="shrink-0 text-slate-400" />

                <span className="min-w-0 flex-1 truncate text-sm text-slate-600">
                  {user?.email || "Not available"}
                </span>

                <span className="text-xs font-medium text-slate-400">
                  Read only
                </span>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Account created
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <CalendarDays size={17} className="text-slate-400" />

                <span className="text-sm text-slate-600">
                  {formattedDate}
                </span>
              </div>
            </div>

            {profileMessage && (
              <Message
                type={profileMessage.type}
                text={profileMessage.text}
              />
            )}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={profileLoading || name.trim() === user?.name}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {profileLoading ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {profileLoading ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Password and security */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-800">
              Security
            </h2>
            <p className="text-sm text-slate-500">
              Keep your account secure by updating your password.
            </p>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-6 flex items-start gap-3 rounded-xl bg-indigo-50 p-4">
            <LockKeyhole
              size={19}
              className="mt-0.5 shrink-0 text-indigo-600"
            />

            <p className="text-sm leading-6 text-indigo-800">
              Choose a strong password with at least 8 characters.
              You will need your current password to make this change.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="current-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Current password
              </label>

              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                New password
              </label>

              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter new password"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Confirm new password
              </label>

              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Confirm your new password"
              />
            </div>

            {passwordMessage && (
              <Message
                type={passwordMessage.type}
                text={passwordMessage.text}
              />
            )}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={passwordLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {passwordLoading ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <LockKeyhole size={17} />
                )}
                {passwordLoading ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function Message({ type, text }) {
  const isSuccess = type === "success";

  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-xl p-3 text-sm ${
        isSuccess
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
      )}

      <span>{text}</span>
    </div>
  );
}

export default SettingsPage;
