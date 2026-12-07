import { useState, useEffect, useMemo } from "react";
import { ContactMessage } from "@/types";
import { adminService } from "@/services/adminService";
import {
  MessageSquare,
  Search,
  Filter,
  Send,
  CheckCircle,
  Clock,
  Mail,
  User,
  CornerDownRight,
  CheckCheck,
  AlertCircle,
} from "lucide-react";
import { showToast } from "@/lib/toast";

export function ContactMessagesManager() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "replied">("all");

  // Selection
  const [selectedMsg, setSelectedMsg] = useState<ContactMessage | null>(null);

  // Compose reply
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const loadMessages = async () => {
    setLoading(true);
    const list = await adminService.fetchContactMessages();
    setMessages(list);
    setLoading(false);
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.email.toLowerCase().includes(search.toLowerCase()) ||
        (m.subject || "").toLowerCase().includes(search.toLowerCase()) ||
        m.message.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "unread" && !m.isRead) ||
        (filter === "replied" && !!m.replyText);

      return matchesSearch && matchesFilter;
    });
  }, [messages, search, filter]);

  const handleSelectMessage = (m: ContactMessage) => {
    setSelectedMsg(m);
    setReplyBody("");

    // Auto mark as read if not already read
    if (!m.isRead) {
      adminService.markMessageAsRead(m.id);
      // Update local state without full reload
      setMessages((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, isRead: true } : item)),
      );
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMsg || !replyBody.trim()) return;

    setSendingReply(true);

    setTimeout(() => {
      const updated = adminService.replyToMessage(selectedMsg.id, replyBody.trim());
      if (updated) {
        showToast.success(
          "Reply Dispatched",
          `Response securely routed to ${selectedMsg.name} (${selectedMsg.email}).`,
        );
        setSelectedMsg(updated);
        setReplyBody("");
        loadMessages();
      } else {
        showToast.error("Reply Failed", "Could not record email response parameters.");
      }
      setSendingReply(false);
    }, 600);
  };

  return (
    <div className="space-y-6 animate-fade-in text-xs text-bone">
      {/* Header and Counters */}
      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="font-display text-xl text-bone">Customer Inquiries & Mailbox</h3>
          <p className="text-[10px] text-bone/45 tracking-wider mt-1 uppercase font-mono">
            Review and respond to submissions from the storefront contact form
          </p>
        </div>
        <div className="flex gap-4 font-mono text-[10px] text-bone/55">
          <p>
            Unread:{" "}
            <span className="text-amber-500 font-bold">
              {messages.filter((m) => !m.isRead).length}
            </span>
          </p>
          <p>
            Total: <span className="text-bone font-bold">{messages.length}</span>
          </p>
        </div>
      </div>

      {/* Main Mailbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Message logs list */}
        <div className="lg:col-span-5 space-y-4">
          {/* Filters */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-bone/45 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search mail logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-charcoal/40 border border-hairline focus:border-emerald outline-none py-2 pl-8 pr-3 text-bone font-mono"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as "all" | "unread" | "replied")}
              className="bg-charcoal border border-hairline text-bone text-xs px-2.5 py-1.5 outline-none focus:border-emerald uppercase tracking-wider font-mono text-[10px]"
            >
              <option value="all">ALL ITEMS</option>
              <option value="unread">UNREAD</option>
              <option value="replied">ANSWERED</option>
            </select>
          </div>

          {/* List container */}
          <div className="border border-hairline divide-y divide-hairline bg-charcoal/25 max-h-[500px] overflow-y-auto">
            {filteredMessages.length === 0 ? (
              <p className="p-8 text-center text-bone/45">No inquiries match filter conditions.</p>
            ) : (
              filteredMessages.map((msg) => {
                const isSelected = selectedMsg?.id === msg.id;
                return (
                  <div
                    key={msg.id}
                    onClick={() => handleSelectMessage(msg)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? "bg-bone/5 border-l-2 border-emerald" : "hover:bg-bone/[0.02]"
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <p className="font-semibold text-bone flex items-center gap-1">
                        {!msg.isRead && (
                          <span className="h-2 w-2 rounded-full bg-emerald inline-block"></span>
                        )}
                        {msg.name}
                      </p>
                      <span className="text-[9px] font-mono text-bone/35">
                        {new Date(msg.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <p className="font-medium text-bone/85 mt-1 line-clamp-1">
                      {msg.subject || "No Subject"}
                    </p>
                    <p className="text-bone/55 line-clamp-2 mt-1 text-[11px] leading-relaxed">
                      {msg.message}
                    </p>
                    <div className="flex gap-2 mt-2">
                      {msg.replyText ? (
                        <span className="text-[8px] bg-emerald/10 text-emerald px-1.5 py-0.5 border border-emerald/20 font-bold uppercase tracking-wider">
                          Answered
                        </span>
                      ) : (
                        <span className="text-[8px] bg-amber-500/10 text-amber-500 px-1.5 py-0.5 border border-amber-500/20 font-bold uppercase tracking-wider">
                          Awaiting Reply
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Message Detail & Email composer */}
        <div className="lg:col-span-7">
          {selectedMsg ? (
            <div className="border border-hairline bg-charcoal/30 p-6 md:p-8 space-y-6 animate-fade-in">
              {/* Message Header */}
              <div className="border-b border-hairline pb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-2 border border-hairline bg-bone/5">
                      <User className="w-4 h-4 text-bone/60" />
                    </span>
                    <div>
                      <h4 className="font-display text-base text-bone">{selectedMsg.name}</h4>
                      <p className="text-[10px] text-bone/45 font-mono">{selectedMsg.email}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-bone/35 font-mono uppercase tracking-wider">
                    {new Date(selectedMsg.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-bone/45 block tracking-wider uppercase font-mono">
                    SUBJECT OF NOTE
                  </span>
                  <p className="font-semibold text-bone text-sm mt-0.5">
                    {selectedMsg.subject || "No Subject Parameters Provided"}
                  </p>
                </div>
              </div>

              {/* Message Body */}
              <div className="space-y-2">
                <span className="text-[9px] text-bone/45 block tracking-wider uppercase font-mono">
                  CUSTOMER MESSAGE LOG
                </span>
                <div className="bg-bone/[0.02] border border-hairline/60 p-4 font-serif text-sm text-bone/90 leading-relaxed italic">
                  “ {selectedMsg.message} ”
                </div>
              </div>

              {/* Previous Replies if they exist */}
              {selectedMsg.replyText && (
                <div className="border-t border-hairline pt-4 space-y-2">
                  <span className="text-[9px] text-emerald block tracking-wider uppercase font-mono flex items-center gap-1.5">
                    <CornerDownRight className="w-3.5 h-3.5" /> ADMINISTRATOR REPLY DISPATCHED
                  </span>
                  <div className="bg-emerald/[0.02] border border-emerald/20 p-4 text-[11px] text-bone/85 leading-relaxed space-y-2">
                    <p>{selectedMsg.replyText}</p>
                    <p className="text-[9px] text-emerald/75 font-mono uppercase flex items-center gap-1">
                      <CheckCheck className="w-3 h-3" /> Transmitted at{" "}
                      {new Date(selectedMsg.repliedAt || "").toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              )}

              {/* Reply Composer Form */}
              {!selectedMsg.replyText && (
                <form
                  onSubmit={handleSendReply}
                  className="border-t border-hairline pt-6 space-y-4"
                >
                  <label className="block">
                    <span className="text-[9px] text-emerald block tracking-wider uppercase font-mono mb-2 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-emerald" /> Compose Response Email
                    </span>
                    <textarea
                      required
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Hi, thank you for writing to Root skincare. To answer your query..."
                      rows={5}
                      className="w-full bg-charcoal/50 border border-hairline focus:border-emerald outline-none p-4 text-xs text-bone font-mono"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="flex items-center gap-2 px-5 py-3 bg-emerald hover:bg-forest text-bone text-[9px] tracking-widest uppercase transition-colors font-bold"
                  >
                    {sendingReply ? (
                      <>Transmitting...</>
                    ) : (
                      <>
                        <Send className="w-3 h-3" /> Dispatch Email Response
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="border border-hairline border-dashed bg-charcoal/10 h-[300px] flex flex-col items-center justify-center text-center p-6 text-bone/40">
              <MessageSquare className="w-8 h-8 mb-2 text-bone/20" />
              <p className="font-display text-sm">Select an inquiry to view details</p>
              <p className="text-[10px] max-w-xs mt-1">
                Click on any mail logs in the ledger list to read user notes and compile responses.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
