import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";
import { useContactSettings } from "@/hooks/useContactSettings";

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
  component: ReturnPolicyPage,
});

function ReturnPolicyPage() {
  const settings = useContactSettings();
  return (
    <PolicyLayout title="Return Policy" updated="June 2026">
      <P>
        We accept returns of unopened products within seven days of delivery. We are unable to
        accept opened or used products for hygiene reasons.
      </P>
      <H2>How to return</H2>
      <P>
        Write to {settings.email} with your order number and reason. We will arrange a pickup or
        share a return address.
      </P>
      <H2>Conditions</H2>
      <P>
        Products must be in their original, sealed packaging. Refunds are processed within 7 working
        days of receiving the return.
      </P>
    </PolicyLayout>
  );
}
