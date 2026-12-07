import { useState, useEffect } from "react";
import { Coupon, SaleConfig } from "@/types";
import { adminService } from "@/services/adminService";
import { Tag, Plus, Trash2, Edit3, CheckCircle, XCircle, Megaphone } from "lucide-react";
import { showToast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { SecurityLogger } from "@/lib/security";

export function CouponManager() {
  const { user } = useAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  // Storewide Sale Banner state
  const [saleConfig, setSaleConfig] = useState<SaleConfig>(() => adminService.getSaleConfig());

  // Form View State
  const [isEditing, setIsEditing] = useState(false);
  const [formCode, setFormCode] = useState("");
  const [formType, setFormType] = useState<"percentage" | "flat">("percentage");
  const [formValue, setFormValue] = useState(15);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formMaxUses, setFormMaxUses] = useState<number | "">("");
  const [formMinOrder, setFormMinOrder] = useState<number | "">("");
  const [formExpires, setFormExpires] = useState("");

  const loadCoupons = async () => {
    setLoading(true);
    const list = await adminService.fetchCoupons();
    setCoupons(list);
    setSaleConfig(adminService.getSaleConfig());
    setLoading(false);
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleSaveSaleBanner = (e: React.FormEvent) => {
    e.preventDefault();
    adminService.saveSaleConfig(saleConfig);
    showToast.success(
      "Sale Banner Updated",
      saleConfig.enabled
        ? "Storewide sale banner is now live across the storefront."
        : "Storewide sale banner has been hidden.",
    );
  };

  const handleOpenCreate = () => {
    setFormCode("");
    setFormType("percentage");
    setFormValue(15);
    setFormIsActive(true);
    setFormMaxUses("");
    setFormMinOrder("");
    setFormExpires("");
    setIsEditing(true);
  };

  const handleOpenEdit = (coupon: Coupon) => {
    setFormCode(coupon.code);
    setFormType(coupon.type);
    setFormValue(coupon.value);
    setFormIsActive(coupon.isActive);
    setFormMaxUses(coupon.maxUses || "");
    setFormMinOrder(coupon.minOrderAmount || "");
    setFormExpires(coupon.expiresAt ? coupon.expiresAt.split("T")[0] : "");
    setIsEditing(true);
  };

  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode) {
      showToast.error("Form Validation", "Coupon code is required.");
      return;
    }

    const uppercaseCode = formCode.trim().toUpperCase();

    // Validations
    if (formType === "percentage" && (formValue <= 0 || formValue > 100)) {
      showToast.error("Form Validation", "Percentage discount must be between 1 and 100.");
      return;
    }
    if (formType === "flat" && formValue <= 0) {
      showToast.error("Form Validation", "Flat-rate deduction must be greater than zero.");
      return;
    }

    const currentUses =
      coupons.find((c) => c.code.toUpperCase() === uppercaseCode)?.usageCount || 0;

    const newCoupon: Coupon = {
      code: uppercaseCode,
      type: formType,
      value: Number(formValue),
      isActive: formIsActive,
      usageCount: currentUses,
      maxUses: formMaxUses ? Number(formMaxUses) : undefined,
      minOrderAmount: formMinOrder ? Number(formMinOrder) : undefined,
      expiresAt: formExpires ? new Date(formExpires).toISOString() : undefined,
    };

    adminService.saveCoupon(newCoupon);

    // Compliance Audit Logging
    if (user) {
      const isNew = !coupons.some((c) => c.code.toUpperCase() === uppercaseCode);
      SecurityLogger.logAuditEvent(
        { id: user.id, email: user.email, fullName: user.fullName || "Admin", role: "admin" },
        isNew ? "COUPON_CREATE" : "COUPON_UPDATE",
        `Coupon [${uppercaseCode}] - Value: ${formType === "percentage" ? `${formValue}%` : `₹${formValue}`}`,
        isNew ? "None" : "Exists",
        JSON.stringify(newCoupon),
      );
    }

    showToast.success(
      "Coupon Saved",
      `Discount code ${uppercaseCode} has been written successfully.`,
    );
    setIsEditing(false);
    loadCoupons();
  };

  const handleDeleteCoupon = (code: string) => {
    if (confirm(`Are you sure you want to permanently delete coupon ${code}?`)) {
      adminService.deleteCoupon(code);

      // Compliance Audit Logging
      if (user) {
        SecurityLogger.logAuditEvent(
          { id: user.id, email: user.email, fullName: user.fullName || "Admin", role: "admin" },
          "COUPON_DELETE",
          `Coupon [${code}]`,
          "Active Coupon Parameters",
          "Deleted",
        );
      }

      showToast.success("Coupon Deleted", `Discount code ${code} was removed from database.`);
      loadCoupons();
    }
  };

  const handleToggleActive = (coupon: Coupon) => {
    const updated: Coupon = {
      ...coupon,
      isActive: !coupon.isActive,
    };
    adminService.saveCoupon(updated);

    // Compliance Audit Logging
    if (user) {
      SecurityLogger.logAuditEvent(
        { id: user.id, email: user.email, fullName: user.fullName || "Admin", role: "admin" },
        "COUPON_TOGGLE_ACTIVE",
        `Coupon [${coupon.code}]`,
        coupon.isActive ? "Active" : "Inactive",
        updated.isActive ? "Active" : "Inactive",
      );
    }

    showToast.info(
      `Coupon ${updated.isActive ? "Activated" : "Deactivated"}`,
      `Code ${coupon.code} is now ${updated.isActive ? "redeemable" : "suspended"}.`,
    );
    loadCoupons();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="font-display text-xl text-bone">Platform Coupons & Discounts</h3>
          <p className="text-[10px] text-bone/45 tracking-wider mt-1 uppercase font-mono">
            Manage seasonal promotional discount parameters
          </p>
        </div>
        {!isEditing && (
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 bg-emerald border border-emerald hover:bg-forest text-bone text-[10px] tracking-widest uppercase transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Create New Code
          </button>
        )}
      </div>

      {isEditing ? (
        <form
          onSubmit={handleSaveCoupon}
          className="border border-hairline bg-charcoal/40 p-6 md:p-8 space-y-6 max-w-xl animate-fade-in"
        >
          <p className="eyebrow text-emerald mb-4 flex items-center gap-1.5">
            <Tag className="w-4 h-4" /> Save Discount Parameters
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">Discount Code Name</span>
              <input
                type="text"
                required
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="E.G. HARVEST25"
                className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-bone tracking-wider uppercase font-mono"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">Settlement Type</span>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as "percentage" | "flat")}
                className="w-full bg-charcoal border border-hairline text-bone text-xs px-2.5 py-2.5 outline-none focus:border-emerald"
              >
                <option value="percentage">Percentage Off (%)</option>
                <option value="flat">Flat Price Off (₹)</option>
              </select>
            </label>

            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">
                Discount Value {formType === "percentage" ? "(%)" : "(INR)"}
              </span>
              <input
                type="number"
                required
                min={1}
                value={formValue}
                onChange={(e) => setFormValue(Number(e.target.value))}
                className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-bone font-mono"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">
                Minimum Order Amount (Optional)
              </span>
              <input
                type="number"
                placeholder="No Minimum Limit"
                value={formMinOrder}
                onChange={(e) =>
                  setFormMinOrder(e.target.value !== "" ? Number(e.target.value) : "")
                }
                className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-bone font-mono"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">
                Maximum Redemptions (Optional)
              </span>
              <input
                type="number"
                placeholder="Unlimited Redemptions"
                value={formMaxUses}
                onChange={(e) =>
                  setFormMaxUses(e.target.value !== "" ? Number(e.target.value) : "")
                }
                className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-bone font-mono"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-bone/55 block mb-2">Expiration Date (Optional)</span>
              <input
                type="date"
                value={formExpires}
                onChange={(e) => setFormExpires(e.target.value)}
                className="w-full bg-charcoal border border-hairline text-bone text-xs px-2.5 py-2 outline-none focus:border-emerald font-mono"
              />
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              id="formIsActive"
              checked={formIsActive}
              onChange={(e) => setFormIsActive(e.target.checked)}
              className="h-4 w-4 bg-transparent border-hairline text-emerald focus:ring-0 rounded-none cursor-pointer"
            />
            <label
              htmlFor="formIsActive"
              className="text-xs text-bone/85 select-none cursor-pointer font-medium tracking-wider uppercase"
            >
              Discount active & ready for checkout redemptions
            </label>
          </div>

          <div className="flex gap-3 border-t border-hairline pt-6">
            <button
              type="submit"
              className="px-6 py-3 bg-emerald hover:bg-forest text-bone text-[10px] tracking-widest uppercase transition-colors font-bold"
            >
              Save Configuration
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-6 py-3 border border-hairline hover:border-bone/45 text-bone/70 hover:text-bone text-[10px] tracking-widest uppercase transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="border border-hairline bg-charcoal/20">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-hairline text-bone/45 text-[10px] tracking-wider uppercase bg-charcoal/45">
                  <th className="p-4">Coupon code</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Value</th>
                  <th className="p-4">Redeemed</th>
                  <th className="p-4">Limits</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {coupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-bone/45">
                      No coupon codes exist in database.
                    </td>
                  </tr>
                ) : (
                  coupons.map((coupon) => (
                    <tr key={coupon.code} className="hover:bg-bone/[0.01]">
                      <td className="p-4 font-mono font-bold text-bone flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-bone/45" />
                        {coupon.code}
                      </td>
                      <td className="p-4 font-mono text-[11px] text-bone/75">
                        {coupon.type === "percentage" ? "PERCENTAGE OFF" : "FLAT INR OFF"}
                      </td>
                      <td className="p-4 font-mono font-semibold text-emerald">
                        {coupon.type === "percentage"
                          ? `${coupon.value}%`
                          : `₹${coupon.value.toLocaleString("en-IN")}`}
                      </td>
                      <td className="p-4 font-mono text-bone/75 text-[11px]">
                        {coupon.usageCount} times
                      </td>
                      <td className="p-4 text-bone/65 text-[11px] space-y-0.5">
                        {coupon.minOrderAmount ? <p>Min Order: ₹{coupon.minOrderAmount}</p> : null}
                        {coupon.maxUses ? (
                          <p>
                            Max Uses: {coupon.usageCount}/{coupon.maxUses}
                          </p>
                        ) : null}
                        {coupon.expiresAt ? (
                          <p>Expires: {new Date(coupon.expiresAt).toLocaleDateString()}</p>
                        ) : null}
                        {!coupon.minOrderAmount && !coupon.maxUses && !coupon.expiresAt ? (
                          <span className="text-bone/40 font-mono text-[10px]">
                            No parameters set
                          </span>
                        ) : null}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleActive(coupon)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[9px] font-bold tracking-wider uppercase rounded-none transition-colors ${
                            coupon.isActive
                              ? "bg-emerald/10 border-emerald/30 text-emerald hover:bg-emerald/20"
                              : "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
                          }`}
                        >
                          {coupon.isActive ? (
                            <>
                              <CheckCircle className="w-3 h-3" /> Active
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" /> Inactive
                            </>
                          )}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => handleOpenEdit(coupon)}
                            className="p-1.5 border border-hairline hover:border-bone/50 text-bone/70 hover:text-bone transition-colors"
                            title="Edit Parameters"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCoupon(coupon.code)}
                            className="p-1.5 border border-hairline hover:border-red-500/40 text-bone/70 hover:text-red-400 transition-colors"
                            title="Delete Coupon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Storewide Sale Announcement Banner Controls */}
      <form
        onSubmit={handleSaveSaleBanner}
        className="border border-hairline bg-charcoal/30 p-6 md:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <h4 className="font-display text-lg text-bone flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald" />
              Storewide Sale Announcement Banner
            </h4>
            <p className="text-[10px] text-bone/45 tracking-wider uppercase font-mono mt-1">
              Show or hide a top sale banner across the entire storefront
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saleConfig.enabled}
              onChange={(e) => setSaleConfig({ ...saleConfig, enabled: e.target.checked })}
              className="h-4 w-4 accent-emerald"
            />
            <span className="text-[10px] uppercase tracking-widest font-bold text-bone">
              {saleConfig.enabled ? "Sale Banner Live" : "Banner Hidden"}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <label className="block md:col-span-2">
            <span className="eyebrow text-bone/55 block mb-1.5">Announcement Message</span>
            <input
              type="text"
              value={saleConfig.bannerText}
              onChange={(e) => setSaleConfig({ ...saleConfig, bannerText: e.target.value })}
              placeholder="SEASONAL BOTANICAL EDIT · USE CODE ROOT20 FOR 20% OFF"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-xs text-bone"
            />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-1.5">CTA Button Label</span>
            <input
              type="text"
              value={saleConfig.ctaText || ""}
              onChange={(e) => setSaleConfig({ ...saleConfig, ctaText: e.target.value })}
              placeholder="Shop Sale"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-2 text-xs text-bone"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald hover:bg-forest text-bone text-[10px] tracking-widest uppercase font-bold transition-colors"
          >
            Save Sale Banner
          </button>
        </div>
      </form>
    </div>
  );
}
