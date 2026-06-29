import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/account/")({
  head: () => ({
    meta: [
      { title: "Account — Root" },
      { name: "description", content: "Your Root account." },
    ],
  }),
  component: Overview,
});

function Overview() {
  return (
    <div className="bg-charcoal p-10 lg:p-14">
      <p className="eyebrow mb-6">Sign in</p>
      <h2 className="font-display text-4xl text-bone mb-8">Welcome to your account.</h2>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-5 max-w-md">
        <label className="block">
          <span className="eyebrow text-bone/55 block mb-2">Email</span>
          <input type="email" className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone" />
        </label>
        <label className="block">
          <span className="eyebrow text-bone/55 block mb-2">Password</span>
          <input type="password" className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone" />
        </label>
        <button disabled className="w-full mt-6 px-8 py-4 text-[11px] tracking-[0.24em] uppercase bg-bone/10 text-bone/40 border border-hairline cursor-not-allowed">
          Sign In — Coming Soon
        </button>
      </form>
    </div>
  );
}
