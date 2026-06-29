import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/site/Button";
import { useState } from "react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Root" },
      { name: "description", content: "Talk to us — email, Instagram, phone, or the contact form below." },
      { property: "og:title", content: "Contact Root" },
      { property: "og:description", content: "We read every message." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="pt-32 pb-32">
      <section className="mx-auto max-w-[1500px] px-6 lg:px-12">
        <Reveal><p className="eyebrow mb-6">Contact</p></Reveal>
        <Reveal delay={100}>
          <h1 className="font-display text-6xl md:text-7xl lg:text-9xl text-bone leading-[0.98] max-w-5xl">
            We would love to hear from you.
          </h1>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[1500px] px-6 lg:px-12 mt-20 grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-10">
          <Reveal>
            <div>
              <p className="eyebrow mb-3">Write to us</p>
              <a href="mailto:hello@trulyroot.com" className="font-display text-3xl text-bone link-underline inline-block">hello@trulyroot.com</a>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <div>
              <p className="eyebrow mb-3">Speak to us</p>
              <a href="tel:+910000000000" className="font-display text-3xl text-bone link-underline inline-block">+91 00000 00000</a>
            </div>
          </Reveal>
          <Reveal delay={160}>
            <div>
              <p className="eyebrow mb-3">Follow</p>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="font-display text-3xl text-bone link-underline inline-block">@trulyroot</a>
            </div>
          </Reveal>
          <Reveal delay={240}>
            <div>
              <p className="eyebrow mb-3">Visit the studio</p>
              <p className="text-bone/70 leading-[1.8]">By appointment only.<br />Mumbai, India</p>
            </div>
          </Reveal>
        </div>

        <Reveal as="div" className="lg:col-span-7" delay={120}>
          <form
            onSubmit={(e) => { e.preventDefault(); setSent(true); }}
            className="bg-charcoal p-10 lg:p-14"
          >
            <p className="eyebrow mb-8">Send a note</p>
            <div className="space-y-6">
              <Field label="Your name" required />
              <Field label="Email" type="email" required />
              <Field label="Subject" />
              <Field label="Message" textarea />
            </div>
            <div className="mt-10">
              <Button variant="filled" type="submit" className="w-full">
                {sent ? "Sent — thank you" : "Send Message"}
              </Button>
            </div>
          </form>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[1500px] px-6 lg:px-12 mt-32">
        <Reveal>
          <div className="relative aspect-[21/9] bg-charcoal overflow-hidden flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 200 100" preserveAspectRatio="none">
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(233,228,216,0.15)" strokeWidth="0.2" />
                </pattern>
              </defs>
              <rect width="200" height="100" fill="url(#grid)" />
              <circle cx="100" cy="50" r="2" fill="#1F6B47" />
              <circle cx="100" cy="50" r="6" fill="none" stroke="#1F6B47" strokeOpacity="0.4" />
              <circle cx="100" cy="50" r="12" fill="none" stroke="#1F6B47" strokeOpacity="0.2" />
            </svg>
            <div className="relative text-center">
              <p className="font-display text-3xl text-bone">The Root Studio</p>
              <p className="eyebrow mt-2">Mumbai · India</p>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

function Field({ label, type = "text", required, textarea }: { label: string; type?: string; required?: boolean; textarea?: boolean }) {
  return (
    <label className="block">
      <span className="eyebrow text-bone/55 block mb-2">{label}{required && " *"}</span>
      {textarea ? (
        <textarea required={required} rows={5} className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone resize-none transition-colors" />
      ) : (
        <input type={type} required={required} className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors" />
      )}
    </label>
  );
}
