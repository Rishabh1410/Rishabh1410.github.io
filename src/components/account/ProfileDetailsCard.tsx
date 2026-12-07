import { useEffect, useState } from "react";
import { UserProfile } from "@/types";
import { supabase, isConfigured } from "@/lib/supabase";
import { STATES } from "@/lib/constants";
import { showToast } from "@/lib/toast";
import { MapPin, Plus, Trash2, Check, Loader2, Save } from "lucide-react";

interface AddressRow {
  id: string;
  address_line1: string;
  city: string;
  state: string;
  postal_code: string;
  phone?: string;
  is_default?: boolean;
}

interface ProfileDetailsCardProps {
  user: UserProfile;
}

export function ProfileDetailsCard({ user }: ProfileDetailsCardProps) {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [loadingAddr, setLoadingAddr] = useState(true);
  const [addingAddr, setAddingAddr] = useState(false);

  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [postalCode, setPostalCode] = useState("");
  const [addrPhone, setAddrPhone] = useState(user?.phone || "");

  const loadAddresses = async () => {
    if (!user?.id) return;
    setLoadingAddr(true);
    try {
      if (isConfigured && /^[0-9a-f-]{36}$/i.test(user.id)) {
        const { data, error } = await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user.id)
          .is("deleted_at", null)
          .order("is_default", { ascending: false });
        if (!error && Array.isArray(data)) {
          setAddresses(data as AddressRow[]);
          return;
        }
      }
      const raw = localStorage.getItem(`root-saved-addresses-${user.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Array<{
          id: string;
          address: string;
          city: string;
          state: string;
          postalCode: string;
          phone?: string;
        }>;
        setAddresses(
          parsed.map((a, i) => ({
            id: a.id,
            address_line1: a.address,
            city: a.city,
            state: a.state,
            postal_code: a.postalCode,
            phone: a.phone,
            is_default: i === 0,
          })),
        );
      }
    } catch {
      // Ignore parse error cleanly
    } finally {
      setLoadingAddr(false);
    }
  };

  useEffect(() => {
    setFullName(user?.fullName || "");
    setPhone(user?.phone || "");
    setAddrPhone(user?.phone || "");
    loadAddresses();
  }, [user?.id, user?.fullName, user?.phone]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingProfile(true);
    try {
      if (isConfigured && /^[0-9a-f-]{36}$/i.test(user.id)) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: fullName.trim(),
            phone: phone.trim(),
          })
          .eq("id", user.id);
        if (error) {
          showToast.error("Update Failed", error.message);
          return;
        }
      }
      const storedRaw = localStorage.getItem("root_user_profile");
      if (storedRaw) {
        const stored = JSON.parse(storedRaw) as UserProfile;
        localStorage.setItem(
          "root_user_profile",
          JSON.stringify({ ...stored, fullName: fullName.trim(), phone: phone.trim() }),
        );
      }
      showToast.success("Profile Saved", "Your account details are synced in Supabase.");
    } catch {
      showToast.error("Update Failed", "Unable to save profile details.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !line1.trim() || !city.trim() || !postalCode.trim()) {
      showToast.error("Missing Address Fields", "Please fill street, city, and PIN code.");
      return;
    }

    setAddingAddr(true);
    try {
      if (isConfigured && /^[0-9a-f-]{36}$/i.test(user.id)) {
        const { error } = await supabase.from("addresses").insert({
          user_id: user.id,
          address_line1: line1.trim(),
          city: city.trim(),
          state: stateName,
          postal_code: postalCode.trim(),
          phone: addrPhone.trim() || phone.trim(),
          is_default: addresses.length === 0,
        });
        if (error) {
          showToast.error("Save Failed", error.message);
          return;
        }
        await loadAddresses();
      } else {
        const newRow: AddressRow = {
          id: `addr-${Date.now()}`,
          address_line1: line1.trim(),
          city: city.trim(),
          state: stateName,
          postal_code: postalCode.trim(),
          phone: addrPhone.trim() || phone.trim(),
          is_default: addresses.length === 0,
        };
        setAddresses((prev) => [newRow, ...prev]);
      }
      setLine1("");
      setCity("");
      setPostalCode("");
      showToast.success("Address Saved", "Saved for one-click checkout.");
    } finally {
      setAddingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!id) return;
    if (isConfigured && /^[0-9a-f-]{36}$/i.test(id)) {
      await supabase
        .from("addresses")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast.success("Address Removed", "Deleted from your saved delivery addresses.");
  };

  return (
    <div className="space-y-8 border-t border-hairline pt-8">
      {/* Personal Contact Details */}
      <form onSubmit={handleSaveProfile} className="space-y-4">
        <p className="eyebrow text-bone/60">Personal & Contact Details (Synced to Supabase)</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-bone/50 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone text-xs focus:border-emerald focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-bone/50 mb-1.5">
              Mobile / WhatsApp Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full px-3.5 py-2.5 bg-ink border border-hairline text-bone text-xs font-mono focus:border-emerald focus:outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald hover:bg-forest disabled:opacity-50 text-bone text-[10px] tracking-widest uppercase font-semibold transition-colors"
        >
          {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Profile
        </button>
      </form>

      {/* Saved Addresses */}
      <div className="space-y-4 border-t border-hairline pt-8">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald" />
          <p className="eyebrow text-bone/60">Saved Delivery Addresses</p>
        </div>

        {loadingAddr ? (
          <p className="text-xs text-bone/45">Loading saved addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="text-xs text-bone/45">No saved delivery addresses yet. Add one below:</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="border border-hairline bg-ink/40 p-4 flex justify-between items-start gap-3 text-xs"
              >
                <div className="space-y-1">
                  {addr.is_default && (
                    <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-wider text-emerald font-semibold">
                      <Check className="w-3 h-3" /> Default
                    </span>
                  )}
                  <p className="text-bone font-medium">{addr.address_line1}</p>
                  <p className="text-bone/65">
                    {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                  {addr.phone && <p className="text-bone/45 font-mono">{addr.phone}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="text-bone/35 hover:text-red-400 transition-colors p-1"
                  aria-label="Remove address"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddAddress} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <input
            type="text"
            placeholder="Street / House No."
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className="sm:col-span-2 px-3 py-2 bg-ink border border-hairline text-bone text-xs focus:border-emerald focus:outline-none"
          />
          <input
            type="text"
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="px-3 py-2 bg-ink border border-hairline text-bone text-xs focus:border-emerald focus:outline-none"
          />
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="px-3 py-2 bg-ink border border-hairline text-bone text-xs focus:border-emerald focus:outline-none"
          >
            {STATES.map((s) => (
              <option key={s.code} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="PIN Code"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            className="px-3 py-2 bg-ink border border-hairline text-bone text-xs font-mono focus:border-emerald focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingAddr}
            className="sm:col-span-2 lg:col-span-5 inline-flex items-center justify-center gap-1.5 py-2.5 border border-emerald/40 bg-emerald/10 hover:bg-emerald/20 text-emerald text-[10px] tracking-widest uppercase font-semibold transition-colors"
          >
            {addingAddr ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Add Saved Address
          </button>
        </form>
      </div>
    </div>
  );
}
