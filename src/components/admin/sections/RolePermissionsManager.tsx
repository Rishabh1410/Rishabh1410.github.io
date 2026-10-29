import { useState, useEffect, useMemo } from "react";
import { UserProfile } from "@/types";
import { adminService } from "@/services/adminService";
import { useAuth } from "@/hooks/useAuth";
import { Shield, User, Search, Check, X, Key, ShieldAlert, UserPlus, Lock } from "lucide-react";
import { showToast } from "@/lib/toast";
import { SecurityLogger } from "@/lib/security";

export function RolePermissionsManager() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Search filter
  const [search, setSearch] = useState("");

  const loadUsers = () => {
    setLoading(true);
    setUsers(adminService.getUsers());
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const emailMatch = u.email.toLowerCase().includes(search.toLowerCase());
      const nameMatch = (u.fullName || "").toLowerCase().includes(search.toLowerCase());
      return emailMatch || nameMatch;
    });
  }, [users, search]);

  const handleToggleRole = (user: UserProfile) => {
    if (user.id === "usr-admin" || user.email === currentUser?.email) {
      showToast.error(
        "Security Restriction",
        "You cannot demote yourself or the root administrator account.",
      );
      return;
    }

    const nextRole = user.role === "admin" ? "customer" : "admin";
    const updated = adminService.updateUserRole(user.id, nextRole);
    if (updated) {
      // Compliance Audit Trail & Security Alerts
      if (currentUser) {
        SecurityLogger.logAuditEvent(
          {
            id: currentUser.id,
            email: currentUser.email,
            fullName: currentUser.fullName || "Admin",
            role: "admin",
          },
          "ROLE_CHANGE",
          `User [${user.email}]`,
          user.role,
          nextRole,
        );
        SecurityLogger.logSecurityEvent(
          "ROLE_PRIVILEGE_MODIFIED",
          `Administrator ${currentUser.email} updated role of ${user.email} from ${(user.role || "customer").toUpperCase()} to ${nextRole.toUpperCase()}`,
          "WARNING",
        );
      }

      showToast.success(
        "Privileges Modified",
        `User ${user.email} role has been updated to ${nextRole.toUpperCase()}.`,
      );
      loadUsers();
    } else {
      showToast.error("Operation Failed", "Could not synchronize role settings.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs text-bone">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="font-display text-xl text-bone">
            Administrative Role & Permissions Ledger
          </h3>
          <p className="text-[10px] text-bone/45 tracking-wider mt-1 uppercase font-mono">
            Control platform role-based access control (RBAC) and credentials
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Users list */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-bone/40 w-3.5 h-3.5" />
            <input
              type="text"
              placeholder="Filter platform accounts by name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-charcoal/40 border border-hairline focus:border-emerald outline-none py-2.5 pl-10 pr-4 text-bone font-mono"
            />
          </div>

          <div className="border border-hairline bg-charcoal/20">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-hairline text-bone/45 text-[9px] tracking-wider uppercase bg-charcoal/45">
                    <th className="p-4">Customer identity</th>
                    <th className="p-4 text-center">Admin access</th>
                    <th className="p-4 text-right">Commit role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-bone/45">
                        No user credentials found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isRoot = u.id === "usr-admin";
                      const isCurrent = u.email === currentUser?.email;
                      return (
                        <tr key={u.id} className="hover:bg-bone/[0.01]">
                          <td className="p-4">
                            <p className="font-semibold text-bone flex items-center gap-1.5">
                              {u.fullName || "Unspecified Profile"}
                              {isCurrent && (
                                <span className="text-[8px] bg-emerald/10 border border-emerald/25 text-emerald px-1 font-sans uppercase font-bold">
                                  Current Session
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-bone/45 font-mono">{u.email}</p>
                          </td>
                          <td className="p-4 text-center">
                            {u.role === "admin" ? (
                              <span className="inline-flex items-center gap-1 text-emerald font-mono text-[10px] font-bold">
                                <Shield className="w-3.5 h-3.5" /> AUTHORIZED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-bone/35 font-mono text-[10px]">
                                <User className="w-3.5 h-3.5" /> CUSTOMER
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            {isRoot ? (
                              <span className="text-[9px] tracking-wider text-bone/40 uppercase font-mono pr-2 flex items-center justify-end gap-1 select-none">
                                <Lock className="w-3 h-3" /> Root Owner
                              </span>
                            ) : (
                              <button
                                onClick={() => handleToggleRole(u)}
                                className={`px-3 py-1.5 border text-[9px] tracking-wider uppercase transition-colors ${
                                  u.role === "admin"
                                    ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
                                    : "bg-emerald/10 border-emerald/30 text-emerald hover:bg-emerald/20"
                                }`}
                              >
                                {u.role === "admin" ? "Revoke Admin" : "Grant Admin"}
                              </button>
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
        </div>

        {/* Right Side: Permission Matrix */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-hairline bg-charcoal/30 p-6 space-y-6">
            <h4 className="font-display text-base text-bone border-b border-hairline pb-3 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-emerald" /> Role Privilege Matrix
            </h4>

            {/* Admin matrix */}
            <div className="space-y-3">
              <p className="font-semibold text-bone flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald"></span>
                Administrative Tier Roles (Admin)
              </p>
              <ul className="space-y-2 text-[11px] text-bone/70 list-inside pl-3">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald shrink-0" /> Full inventory database
                  write access
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald shrink-0" /> Order status settlement
                  and tracking updates
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald shrink-0" /> Manage coupons &
                  promotional campaigns
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald shrink-0" /> Reply to contact inquiries
                  & mark mail read
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald shrink-0" /> Edit testimonials,
                  Instagram tiles & Featured Reel
                </li>
              </ul>
            </div>

            {/* Customer matrix */}
            <div className="space-y-3 border-t border-hairline pt-4">
              <p className="font-semibold text-bone/55 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-bone/35"></span>
                Standard Customer Tier Roles (Customer)
              </p>
              <ul className="space-y-2 text-[11px] text-bone/50 list-inside pl-3">
                <li className="flex items-center gap-2">
                  <X className="w-3.5 h-3.5 text-red-500/60 shrink-0" /> No database write access
                  (Read Only catalogs)
                </li>
                <li className="flex items-center gap-2">
                  <X className="w-3.5 h-3.5 text-red-500/60 shrink-0" /> Can only view own personal
                  orders
                </li>
                <li className="flex items-center gap-2">
                  <X className="w-3.5 h-3.5 text-red-500/60 shrink-0" /> Coupons applied
                  automatically only on cart totals
                </li>
                <li className="flex items-center gap-2">
                  <X className="w-3.5 h-3.5 text-red-500/60 shrink-0" /> Restricted from viewing
                  contact submissions or subscriber list
                </li>
              </ul>
            </div>
          </div>

          <div className="border border-emerald/20 bg-emerald/[0.02] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-emerald" />
              <p className="eyebrow text-emerald">Critical Security Directive</p>
            </div>
            <p className="text-[11px] text-bone/60 leading-relaxed">
              Toggling user status affects active sessions instantly. Demotions clear token
              clearance logs immediately on next server asset handshake. Make sure granted entities
              are trusted skincare collaborators.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
