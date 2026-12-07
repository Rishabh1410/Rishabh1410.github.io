import { useState, useEffect } from "react";
import { adminService } from "@/services/adminService";
import { AdminPermissionEntry } from "@/types";
import { ADMIN_EMAIL } from "@/lib/constants";
import { showToast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import {
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Lock,
  Loader2,
  Trash2,
  CheckCircle2,
  Ban,
} from "lucide-react";

/** Strict Manual Admin Allowlist — displays ONLY permanent owner & explicitly granted admin emails. */
export function RolePermissionsManager() {
  const { user: currentUser } = useAuth();
  const [entries, setEntries] = useState<AdminPermissionEntry[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPermissions = async () => {
    setLoading(true);
    setEntries(adminService.getAdminPermissions());
    const fetched = await adminService.fetchAdminPermissions();
    setEntries(fetched);
    setLoading(false);
  };

  useEffect(() => {
    loadPermissions();
  }, []);

  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setSubmitting(true);
    try {
      const { entry, error } = await adminService.addAdminPermission(
        newEmail,
        currentUser?.email || ADMIN_EMAIL,
      );
      if (error || !entry) {
        showToast.error("Could Not Add Email", error || "Unable to grant admin permission.");
        return;
      }
      showToast.success(
        "Admin Permission Granted",
        `${entry.email} can now access /admin automatically via Google Sign-In.`,
      );
      setNewEmail("");
      setEntries(adminService.getAdminPermissions());
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (entry: AdminPermissionEntry) => {
    if (entry.isOwner || entry.email === ADMIN_EMAIL) {
      showToast.error(
        "Protected Account",
        `${ADMIN_EMAIL} is permanent Owner Admin and cannot be revoked.`,
      );
      return;
    }

    const nextRole: "admin" | "revoked" = entry.role === "admin" ? "revoked" : "admin";
    setBusyEmail(entry.email);
    try {
      const { entry: updated, error } = await adminService.setAdminPermissionRole(
        entry.email,
        nextRole,
      );
      if (error || !updated) {
        showToast.error("Permission Update Failed", error || "Could not update permission.");
        return;
      }
      showToast.success(
        nextRole === "admin" ? "Admin Access Enabled" : "Admin Access Revoked",
        `${entry.email} is now marked as ${nextRole}.`,
      );
      setEntries(adminService.getAdminPermissions());
    } finally {
      setBusyEmail(null);
    }
  };

  const handleDeleteEmail = async (entry: AdminPermissionEntry) => {
    if (entry.isOwner || entry.email === ADMIN_EMAIL) {
      showToast.error(
        "Protected Account",
        `${ADMIN_EMAIL} is permanent Owner Admin and cannot be deleted.`,
      );
      return;
    }

    if (!window.confirm(`Remove ${entry.email} completely from the Admin permission list?`)) {
      return;
    }

    setBusyEmail(entry.email);
    try {
      const { ok, error } = await adminService.deleteAdminPermission(entry.email);
      if (!ok) {
        showToast.error("Delete Failed", error || "Could not remove email.");
        return;
      }
      showToast.success("Email Removed", `${entry.email} removed from Admin permissions.`);
      setEntries(adminService.getAdminPermissions());
    } finally {
      setBusyEmail(null);
    }
  };

  const activeAdmins = entries.filter((e) => e.role === "admin").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header banner */}
      <div className="bg-charcoal/40 border border-emerald/30 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl text-bone flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-emerald" />
              Admin Permission Allowlist
            </h2>
            <p className="text-xs text-bone/60">
              Only <span className="font-mono text-emerald">{ADMIN_EMAIL}</span> (Permanent Owner)
              and emails added manually below can access the Admin console. Customer accounts are
              excluded from this list.
            </p>
          </div>
          <div className="text-right">
            <p className="eyebrow text-bone/50 text-[10px]">Authorized Admins</p>
            <p className="font-display text-2xl text-emerald">
              {activeAdmins} / {entries.length}
            </p>
          </div>
        </div>

        {/* Manual Email Add & Grant Form */}
        <form
          onSubmit={handleAddEmail}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-hairline"
        >
          <div className="relative flex-1">
            <UserPlus className="w-4 h-4 text-emerald absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Enter team member Gmail to grant Admin access (e.g. partner@gmail.com)"
              className="w-full pl-9 pr-4 py-2.5 bg-ink border border-hairline text-bone text-xs font-mono placeholder:text-bone/35 focus:border-emerald outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !newEmail.trim()}
            className="px-5 py-2.5 bg-emerald hover:bg-forest disabled:opacity-50 text-bone text-[10px] tracking-widest uppercase font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            Add & Grant Admin
          </button>
        </form>
      </div>

      {/* Authorized Email List Table */}
      <div className="bg-charcoal/40 border border-hairline overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-[10px] tracking-widest uppercase text-bone/50 bg-ink/40">
                <th className="py-3.5 px-6 font-medium">Authorized Gmail / Email</th>
                <th className="py-3.5 px-6 font-medium">Added By</th>
                <th className="py-3.5 px-6 font-medium">Added Date</th>
                <th className="py-3.5 px-6 font-medium">Status</th>
                <th className="py-3.5 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-xs">
              {loading && entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-bone/50">
                    Loading authorized emails...
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isOwner = Boolean(entry.isOwner || entry.email === ADMIN_EMAIL);
                  const isActiveAdmin = entry.role === "admin";
                  const isBusy = busyEmail === entry.email;

                  return (
                    <tr key={entry.email} className="hover:bg-bone/5 transition-colors">
                      <td className="py-4 px-6 font-mono text-bone">
                        <div className="flex items-center gap-2">
                          <span>{entry.email}</span>
                          {isOwner && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] uppercase tracking-widest font-semibold bg-emerald/15 text-emerald border border-emerald/30">
                              <Lock className="w-2.5 h-2.5" /> Owner
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono text-bone/60">
                        {entry.addedBy || ADMIN_EMAIL}
                      </td>
                      <td className="py-4 px-6 font-mono text-bone/55">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] uppercase tracking-widest font-semibold border bg-emerald/20 text-emerald border-emerald/30">
                            <CheckCircle2 className="w-3 h-3" /> Permanent Admin
                          </span>
                        ) : isActiveAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] uppercase tracking-widest font-semibold border bg-emerald/20 text-emerald border-emerald/30">
                            <ShieldCheck className="w-3 h-3" /> Active Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] uppercase tracking-widest font-semibold border bg-red-950/40 text-red-300 border-red-700/40">
                            <Ban className="w-3 h-3" /> Revoked
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-widest text-bone/45 font-mono">
                            <Lock className="w-3 h-3" /> Protected
                          </span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(entry)}
                              className={`px-3 py-1.5 border text-[9px] tracking-widest uppercase transition-colors cursor-pointer disabled:opacity-50 ${
                                isActiveAdmin
                                  ? "border-yellow-700/40 text-yellow-300 hover:bg-yellow-950/30"
                                  : "border-emerald/40 text-emerald hover:bg-emerald/15"
                              }`}
                            >
                              {isActiveAdmin ? "Revoke Access" : "Grant Admin"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteEmail(entry)}
                              title={`Delete ${entry.email} from Admin list`}
                              aria-label={`Delete ${entry.email}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-800/50 text-red-400 hover:bg-red-950/40 text-[9px] tracking-widest uppercase transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Enforcement Summary */}
      <div className="bg-ink/60 border border-hairline p-5 text-[11px] text-bone/65 leading-relaxed space-y-1">
        <p className="font-semibold text-bone uppercase tracking-wider text-[10px]">
          Database-Enforced Security Rules Active
        </p>
        <p>
          • Customers cannot promote themselves to Admin: database <span className="font-mono text-emerald">profiles.role</span> updates from non-admin sessions are blocked by Postgres triggers.
        </p>
        <p>
          • Deleting an email here immediately revokes its <span className="font-mono text-emerald">admin</span> role in Supabase and removes it from future Google Sign-In auto-promotion.
        </p>
      </div>
    </div>
  );
}
