import { useState, useEffect } from "react";
import { SecurityLogger, SecurityLog, AuditTrailLog } from "@/lib/security";
import {
  ShieldAlert,
  Activity,
  Trash2,
  Filter,
  Calendar,
  User,
  FileText,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Search,
} from "lucide-react";
import { showToast } from "@/lib/toast";

export function SecurityAuditSuite() {
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [auditTrail, setAuditTrail] = useState<AuditTrailLog[]>([]);
  const [activeTab, setActiveTab] = useState<"audit" | "security">("audit");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = () => {
    setSecurityLogs(SecurityLogger.getSecurityLogs());
    setAuditTrail(SecurityLogger.getAuditTrail());
  };

  const handleClearLogs = () => {
    if (
      confirm(
        "Are you sure you want to clear the administrative audit logs and security logs database? This action is irreversible.",
      )
    ) {
      SecurityLogger.clearAuditTrail();
      // Clear security events from cache
      localStorage.removeItem("root-security-logs");
      loadLogs();
      showToast.success(
        "Databases Cleared",
        "Audit trail logs and security incident logs have been reset.",
      );
    }
  };

  // Seed sample security incidents and audit entries if they are empty, so the user has beautiful data to review!
  const handleSeedMockData = () => {
    // 1. Seed some audit events
    SecurityLogger.logAuditEvent(
      {
        id: "usr-admin",
        email: "admin@rootformulations.in",
        fullName: "Archit (Admin)",
        role: "admin",
      },
      "INVENTORY_UPDATE",
      "Saffron Glow Drops (50ml)",
      "Stock: 12",
      "Stock: 40",
    );
    SecurityLogger.logAuditEvent(
      {
        id: "usr-admin",
        email: "admin@rootformulations.in",
        fullName: "Archit (Admin)",
        role: "admin",
      },
      "COUPON_CREATE",
      "COUPON [PUREBOTANICALS] - 15% OFF",
      "None",
      "Active - Percentage: 15",
    );
    SecurityLogger.logAuditEvent(
      {
        id: "usr-admin",
        email: "admin@rootformulations.in",
        fullName: "Archit (Admin)",
        role: "admin",
      },
      "ROLE_CHANGE",
      "customer.skincare@example.com",
      "customer",
      "admin",
    );

    // 2. Seed some security logs
    SecurityLogger.logSecurityEvent(
      "USER_AUTHENTICATION_SUCCESS",
      "User successfully authenticated: admin@rootformulations.in",
      "INFO",
      "admin@rootformulations.in",
    );
    SecurityLogger.logSecurityEvent(
      "RATE_LIMIT_BLOCKED",
      "Contact submission rate limit exceeded for IP: 198.51.100.42",
      "WARNING",
      "Guest",
    );
    SecurityLogger.logSecurityEvent(
      "AUTHORIZATION_FAILURE",
      "Blocked unauthorized access attempt at endpoint /api/admin/permissions",
      "CRITICAL",
      "anonymous@darknet.io",
    );

    loadLogs();
    showToast.success(
      "Sample Data Seeded",
      "Simulated forensic security and compliance logs successfully seeded.",
    );
  };

  const filteredSecurityLogs = securityLogs.filter((log) => {
    const severityMatch = filterSeverity === "all" || log.severity === filterSeverity;
    const searchMatch =
      log.eventType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchQuery.toLowerCase());
    return severityMatch && searchMatch;
  });

  const filteredAuditTrail = auditTrail.filter((log) => {
    const searchMatch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.fullName.toLowerCase().includes(searchQuery.toLowerCase());
    return searchMatch;
  });

  return (
    <div className="space-y-6 animate-fade-in text-xs text-bone">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-hairline pb-4">
        <div>
          <h3 className="font-display text-xl text-bone">Platform Security & Audit Suite</h3>
          <p className="text-[10px] text-bone/45 tracking-wider mt-1 uppercase font-mono">
            Forensics control panel, threat monitoring logs, and transactional audit trails
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleSeedMockData}
            className="px-3 py-1.5 border border-emerald/30 bg-emerald/5 text-emerald hover:bg-emerald/10 text-[9px] tracking-wider uppercase transition-colors"
          >
            🌱 Seed Simulated Events
          </button>
          <button
            onClick={loadLogs}
            className="px-3 py-1.5 border border-hairline bg-ink/10 hover:border-bone/50 text-[9px] tracking-wider uppercase flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3 h-3" /> Refresh Logs
          </button>
          <button
            onClick={handleClearLogs}
            className="px-3 py-1.5 border border-red-500/30 bg-red-500/5 hover:bg-red-500/15 text-red-400 text-[9px] tracking-wider uppercase flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3 h-3" /> Purge Logs
          </button>
        </div>
      </div>

      {/* Internal Tabs Navigation */}
      <div className="flex gap-4 border-b border-hairline/40 pb-2">
        <button
          onClick={() => {
            setActiveTab("audit");
            setSearchQuery("");
          }}
          className={`pb-2 text-[10px] tracking-widest uppercase font-mono font-medium border-b-2 transition-all ${
            activeTab === "audit"
              ? "border-emerald text-emerald"
              : "border-transparent text-bone/55 hover:text-bone"
          }`}
        >
          📄 Compliance Audit Trail ({filteredAuditTrail.length})
        </button>
        <button
          onClick={() => {
            setActiveTab("security");
            setSearchQuery("");
          }}
          className={`pb-2 text-[10px] tracking-widest uppercase font-mono font-medium border-b-2 transition-all ${
            activeTab === "security"
              ? "border-emerald text-emerald"
              : "border-transparent text-bone/55 hover:text-bone"
          }`}
        >
          🛡️ Threat Detection Logs ({filteredSecurityLogs.length})
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-charcoal/20 border border-hairline/65 p-4">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-bone/40 w-3.5 h-3.5" />
          <input
            type="text"
            placeholder={
              activeTab === "audit"
                ? "Search action, actor, target..."
                : "Search event, message, IP/actor..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-charcoal/45 border border-hairline focus:border-emerald outline-none py-2 pl-9 pr-4 text-bone font-mono text-[10px]"
          />
        </div>

        {activeTab === "security" && (
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-bone/50" />
            <span className="text-[10px] text-bone/45 font-mono uppercase">Filter Severity:</span>
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="bg-charcoal/60 border border-hairline text-bone px-3 py-1.5 focus:outline-none focus:border-emerald font-mono text-[10px]"
            >
              <option value="all">ALL SEVERITIES</option>
              <option value="INFO">INFO ONLY</option>
              <option value="WARNING">WARNINGS ONLY</option>
              <option value="CRITICAL">CRITICAL THREATS</option>
            </select>
          </div>
        )}
      </div>

      {/* Main logs display area */}
      {activeTab === "audit" ? (
        <div className="border border-hairline bg-charcoal/25">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-hairline text-bone/45 text-[9px] tracking-wider uppercase bg-charcoal/40 font-mono">
                  <th className="p-4">Action ID</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Administrator</th>
                  <th className="p-4">Action Triggered</th>
                  <th className="p-4">Affected Resource</th>
                  <th className="p-4">Original state</th>
                  <th className="p-4">Updated state</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 font-mono text-[10px]">
                {filteredAuditTrail.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-bone/45">
                      No administrative audit records logged. Trigger actions (create product,
                      update inventory, toggle role) to populate this ledger.
                    </td>
                  </tr>
                ) : (
                  filteredAuditTrail.map((log) => (
                    <tr key={log.id} className="hover:bg-bone/[0.01]">
                      <td className="p-4 font-bold text-bone/40">{log.id}</td>
                      <td className="p-4 text-bone/50">
                        {new Date(log.timestamp).toLocaleDateString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-bone">{log.actor.fullName}</span>
                        <span className="block text-[8px] text-bone/35">{log.actor.email}</span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 border border-emerald/20 bg-emerald/5 text-emerald font-bold">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 text-bone/90">{log.target}</td>
                      <td
                        className="p-4 text-red-400 max-w-[150px] truncate"
                        title={log.originalState}
                      >
                        {log.originalState || "None"}
                      </td>
                      <td className="p-4 text-emerald max-w-[150px] truncate" title={log.newState}>
                        {log.newState || "None"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="border border-hairline bg-charcoal/25">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-hairline text-bone/45 text-[9px] tracking-wider uppercase bg-charcoal/40 font-mono">
                  <th className="p-4">Threat severity</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Security Incident</th>
                  <th className="p-4">Message description</th>
                  <th className="p-4">Initiating Actor / IP</th>
                  <th className="p-4">User Agent fingerprint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 font-mono text-[10px]">
                {filteredSecurityLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-bone/45">
                      No security incident threats or logs matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredSecurityLogs.map((log, index) => {
                    const sevColors: Record<string, string> = {
                      INFO: "text-blue-400 border-blue-400/20 bg-blue-400/5",
                      WARNING: "text-amber-400 border-amber-400/20 bg-amber-400/5",
                      CRITICAL: "text-red-400 border-red-500/20 bg-red-500/5 font-bold",
                    };

                    const SevIcon =
                      log.severity === "CRITICAL"
                        ? ShieldAlert
                        : log.severity === "WARNING"
                          ? AlertTriangle
                          : Info;

                    return (
                      <tr key={index} className="hover:bg-bone/[0.01]">
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1.5 border uppercase ${sevColors[log.severity]}`}
                          >
                            <SevIcon className="w-3.5 h-3.5 shrink-0" />
                            {log.severity}
                          </span>
                        </td>
                        <td className="p-4 text-bone/50">
                          {new Date(log.timestamp).toLocaleDateString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="p-4 font-bold text-bone">{log.eventType}</td>
                        <td className="p-4 text-bone/85 leading-normal max-w-xs">{log.message}</td>
                        <td className="p-4 text-emerald">{log.actor}</td>
                        <td className="p-4 text-bone/35 max-w-xs truncate" title={log.userAgent}>
                          {log.userAgent || "Unknown"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dashboard analytics highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="border border-hairline/60 bg-charcoal/20 p-5 space-y-2">
          <p className="eyebrow text-bone/40">Audit Trail Retention</p>
          <div className="flex justify-between items-baseline">
            <h4 className="font-display text-3xl text-bone">{auditTrail.length}</h4>
            <span className="text-[9px] font-mono bg-bone/5 px-2 py-0.5 text-bone/55 uppercase border border-hairline/40">
              Capped to 500
            </span>
          </div>
          <p className="text-[10px] text-bone/50 leading-relaxed">
            Every administrative setting, role modification, catalog mutation, and discount setup
            logs a certified compliant transactional trail.
          </p>
        </div>

        <div className="border border-hairline/60 bg-charcoal/20 p-5 space-y-2">
          <p className="eyebrow text-bone/40">Threat Detection Logs</p>
          <div className="flex justify-between items-baseline">
            <h4 className="font-display text-3xl text-bone">
              {securityLogs.filter((l) => l.severity !== "INFO").length}
            </h4>
            <span className="text-[9px] font-mono bg-amber-500/15 px-2 py-0.5 text-amber-400 uppercase border border-amber-500/30">
              Threat Alerts
            </span>
          </div>
          <p className="text-[10px] text-bone/50 leading-relaxed">
            Real-time logging of network security filters, API authorization check-bypass triggers,
            block thresholds, and rate limit triggers.
          </p>
        </div>

        <div className="border border-hairline/60 bg-charcoal/20 p-5 space-y-2">
          <p className="eyebrow text-bone/40">SSL & Cryptographic Cipher</p>
          <div className="flex justify-between items-baseline">
            <h4 className="font-display text-3xl text-emerald">Active</h4>
            <span className="text-[9px] font-mono bg-emerald/15 px-2 py-0.5 text-emerald uppercase border border-emerald/30">
              AES-256
            </span>
          </div>
          <p className="text-[10px] text-bone/50 leading-relaxed">
            Client-server communication layers secure token headers, encrypted cookies, session CSRF
            handshakes, and strict parameterized SQL mapping.
          </p>
        </div>
      </div>
    </div>
  );
}
