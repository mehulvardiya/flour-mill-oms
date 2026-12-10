import { useEffect, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { omsRequest } from "@/lib/oms-api";
import { Panel, SectionHeading, StatCard, StatusPill } from "@/components/oms/shared";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState("");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [passwordUserId, setPasswordUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    let active = true;
    omsRequest("users?limit=100")
      .then((data) => {
        if (active) setUsers(data.filter((user) => user.role === "USER"));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function createUser(event) {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      const user = await omsRequest("users", {
        method: "POST",
        body: form,
      });
      setUsers((current) => [user, ...current]);
      setForm({ name: "", email: "", password: "" });
    } catch (requestError) {
      setError(requestError.message || "Could not create user.");
    } finally {
      setIsSaving(false);
    }
  }

  async function updateUserStatus(user) {
    const nextIsActive = !user.isActive;
    if (
      user.isActive &&
      !window.confirm(`Deactivate ${user.name}'s account? They will no longer be able to sign in.`)
    ) {
      return;
    }

    setActionError("");
    setNotice("");
    setUpdatingUserId(user.id);
    try {
      const updatedUser = await omsRequest(`users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        body: { isActive: nextIsActive },
      });
      setUsers((current) => current.map((entry) => entry.id === user.id ? updatedUser : entry));
      setNotice(`${user.name}'s account is now ${nextIsActive ? "active" : "inactive"}.`);
    } catch (requestError) {
      setActionError(requestError.message || "Could not update the account status.");
    } finally {
      setUpdatingUserId("");
    }
  }

  async function resetPassword(event, user) {
    event.preventDefault();
    setActionError("");
    setNotice("");
    setUpdatingUserId(user.id);
    try {
      await omsRequest(`users/${encodeURIComponent(user.id)}/password`, {
        method: "PATCH",
        body: { password: newPassword },
      });
      setPasswordUserId("");
      setNewPassword("");
      setNotice(`Password reset for ${user.name}.`);
    } catch (requestError) {
      setActionError(requestError.message || "Could not reset the password.");
    } finally {
      setUpdatingUserId("");
    }
  }

  return (
    <>
      <SectionHeading
        eyebrow="Access management"
        title="Users"
        description="Create normal-user accounts for staff who need to place orders."
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard title="User accounts" value={users.length} note="Accounts in your workspace" icon={Users} />
        <StatCard title="Can place orders" value={users.filter((user) => user.isActive).length} note="Active normal users" icon={UserPlus} tone="blue" />
        <StatCard title="Admin access" value="Admin only" note="Only admins can manage accounts" icon={Users} tone="amber" />
      </div>
      <Panel className="mt-4 p-4 sm:p-5">
        <h2 className="text-[13px] font-bold text-[#303b32]">Create user account</h2>
        <p className="mt-1 text-[11px] text-[#929a93]">Users can sign in to place orders, but cannot manage shops or products.</p>
        <form onSubmit={createUser} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="form-field">
            <span>Full name</span>
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              minLength={2}
              maxLength={120}
              required
            />
          </label>
          <label className="form-field">
            <span>Email / username</span>
            <input
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              maxLength={254}
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          <div className="flex items-end">
            <button type="submit" className="button-primary w-full" disabled={isSaving}>
              <UserPlus size={15} />{isSaving ? "Creating..." : "Create user"}
            </button>
          </div>
        </form>
        <p className="mt-2 text-[10px] text-[#929a93]">Password must be at least 12 characters.</p>
        {error && <p role="alert" className="mt-3 text-xs font-medium text-[#ad3e45]">{error}</p>}
      </Panel>
      <Panel className="mt-4 overflow-hidden">
        <div className="px-4 py-4 sm:px-5">
          <h2 className="text-[13px] font-bold text-[#303b32]">User accounts</h2>
          <p className="mt-1 text-[11px] text-[#929a93]">{users.length} accounts</p>
        </div>
        {isLoading ? (
          <p role="status" className="border-t border-[#edf0ec] px-5 py-8 text-center text-xs text-[#929a93]">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="border-t border-[#edf0ec] px-5 py-8 text-center text-xs text-[#929a93]">No user accounts have been created.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-y border-[#edf0ec] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#969e96]">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Admin actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-[#f0f2ef] last:border-0">
                    <td className="px-5 py-3.5 text-[11px] font-semibold text-[#39443b]">{user.name}</td>
                    <td className="px-4 py-3.5 text-[11px] text-[#657067]">{user.email}</td>
                    <td className="px-4 py-3.5 text-[11px] text-[#657067]">{user.role === "ADMIN" ? "Admin" : "User"}</td>
                    <td className="px-4 py-3.5"><StatusPill status={user.isActive ? "Active" : "Inactive"} /></td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="button-secondary h-9 px-3 text-[11px]"
                          onClick={() => {
                            setActionError("");
                            setNotice("");
                            setPasswordUserId(passwordUserId === user.id ? "" : user.id);
                            setNewPassword("");
                          }}
                          disabled={updatingUserId === user.id}
                        >
                          Reset password
                        </button>
                        <button
                          type="button"
                          className="button-secondary h-9 px-3 text-[11px]"
                          onClick={() => void updateUserStatus(user)}
                          disabled={updatingUserId === user.id}
                          aria-label={`${user.isActive ? "Deactivate" : "Activate"} ${user.name}`}
                        >
                          {updatingUserId === user.id
                            ? "Saving..."
                            : user.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                      {passwordUserId === user.id && (
                        <form onSubmit={(event) => void resetPassword(event, user)} className="mt-3 flex min-w-[250px] flex-wrap items-end gap-2">
                          <label className="form-field min-w-[180px] flex-1">
                            <span>New password</span>
                            <input
                              type="password"
                              autoComplete="new-password"
                              value={newPassword}
                              onChange={(event) => setNewPassword(event.target.value)}
                              minLength={12}
                              maxLength={128}
                              required
                            />
                          </label>
                          <button
                            type="submit"
                            className="button-primary h-10 px-3 text-[11px]"
                            disabled={updatingUserId === user.id}
                          >
                            {updatingUserId === user.id ? "Saving..." : "Save password"}
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {actionError && <p role="alert" className="border-t border-[#edf0ec] px-5 py-3 text-xs font-medium text-[#ad3e45]">{actionError}</p>}
        {notice && <p role="status" className="border-t border-[#edf0ec] px-5 py-3 text-xs font-medium text-[#247347]">{notice}</p>}
      </Panel>
    </>
  );
}
