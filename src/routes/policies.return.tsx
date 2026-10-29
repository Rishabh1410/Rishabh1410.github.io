import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/return")({
  head: () => ({
    meta: [
      { title: "Return Policy — Root" },
      {
        name: "description",
        content: "Root's return policy for unopened products within 7 days of delivery.",
      },
    ],
  }),
  component: () => (
    <PolicyLayout title="Return Policy" updated="June 2026">
      <P>
        We accept returns of unopened products within seven days of delivery. We are unable to
        accept opened or used products for hygiene reasons.
      </P>
      <H2>How to return</H2>
      <P>
        Write to hello@trulyroot.com with your order number and reason. We will arrange a pickup or
        share a return address.
      </P>
      <H2>Conditions</H2>
      <P>
        Products must be in their original, sealed packaging. Refunds are processed within 7 working
        days of receiving the return.
      </P>
    </PolicyLayout>
  ),
});
