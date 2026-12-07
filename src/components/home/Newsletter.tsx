import { useState } from "react";
import { Reveal } from "@/components/site/Reveal";
import { adminService } from "@/services/adminService";
import { useHomepageCopy } from "@/hooks/useCmsData";
import { showToast } from "@/lib/toast";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const copy = useHomepageCopy();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    adminService.saveNewsletterSubscriber(email.trim(), "footer");
    showToast.success(
      "Subscribed cleanly",
      "Thank you. Your address is registered for occasional skincare notes.",
    );
    setEmail("");
  };

  return (
    <section className="bg-ink py-28 lg:py-40">
      <div className="mx-auto max-w-2xl px-6 text-center">
        <Reveal>
          <p className="eyebrow mb-6">{copy.newsletterEyebrow}</p>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="font-display text-5xl md:text-6xl text-bone leading-[1.04]">
            {copy.newsletterTitleLine1}
            <br />
            <em className="text-emerald not-italic">{copy.newsletterTitleAccent}</em>
          </h2>
        </Reveal>
        <Reveal delay={200}>
          <form
            onSubmit={handleSubmit}
            className="mt-12 flex flex-col sm:flex-row gap-2 border-b border-hairline pb-2"
          >
            <input
              type="email"
              required
              aria-label={copy.newsletterPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={copy.newsletterPlaceholder}
              className="flex-1 bg-transparent text-bone placeholder:text-bone/40 outline-none py-3 px-2 font-mono text-sm"
            />
            <button
              type="submit"
              className="text-bone text-[11px] tracking-[0.24em] uppercase px-6 hover:text-emerald transition-colors font-medium"
            >
              {copy.newsletterButton}
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
