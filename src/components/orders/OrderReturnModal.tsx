import { useState } from "react";

interface OrderReturnModalProps {
  onSubmit: (reason: string, details: string) => void;
  onCancel: () => void;
}

export function OrderReturnModal({ onSubmit, onCancel }: OrderReturnModalProps) {
  const [returnReason, setReturnReason] = useState("hypersensitivity");
  const [returnDetails, setReturnDetails] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(returnReason, returnDetails);
  };

  return (
    <div
      role="region"
      aria-label="Return Ticket Form"
      className="bg-charcoal/80 border border-amber-500/20 p-6 space-y-6 animate-fade-in"
    >
      <div className="space-y-1">
        <p className="eyebrow text-amber-400">Return Ticket</p>
        <h4 className="font-display text-xl text-bone">Request Formulation Return</h4>
        <p className="text-bone/55 text-xs max-w-lg">
          Because skincare formulations possess active botanical lifecycles, returns are managed by
          our clinical division. Please specify reasons below to secure swift authorization.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
        <label className="block">
          <span className="eyebrow text-bone/55 block mb-2">Reason for Return *</span>
          <select
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            className="w-full bg-ink border border-hairline text-bone text-xs px-3 py-3 focus:outline-none focus:border-amber-400"
          >
            <option value="hypersensitivity" className="bg-charcoal text-bone">
              Allergic hypersensitivity to herbal active extracts
            </option>
            <option value="damaged_dispensation" className="bg-charcoal text-bone">
              Damaged bottle dispensation dropper or glass leakage
            </option>
            <option value="suboptimal_performance" className="bg-charcoal text-bone">
              Botanical consistency or separation is suboptimal
            </option>
            <option value="changed_mind" className="bg-charcoal text-bone">
              Curated another skincare regime instead
            </option>
          </select>
        </label>

        <label className="block">
          <span className="eyebrow text-bone/55 block mb-2">Detailed Comments</span>
          <textarea
            value={returnDetails}
            onChange={(e) => setReturnDetails(e.target.value)}
            placeholder="Tell us what separates this compounding from your routine. Sincere customer care responds in 24 hours."
            className="w-full bg-ink border border-hairline text-bone text-xs px-4 py-3 h-24 focus:outline-none focus:border-amber-400 outline-none resize-none placeholder:text-bone/25"
          />
        </label>

        <div className="flex gap-3">
          <button
            type="submit"
            className="px-6 py-3 bg-amber-500 text-charcoal text-[10px] tracking-widest font-semibold uppercase hover:bg-amber-600 transition-colors"
          >
            Submit Return Ticket
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 border border-hairline text-bone text-[10px] tracking-widest uppercase hover:border-bone transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
