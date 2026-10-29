import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/refund")({
  head: () => ({
    meta: [
      { title: "Refund Policy — Root" },
      { name: "description", content: "How Root processes refunds." },
    ],
  }),
  component: () => (
    <PolicyLayout title="Refund Policy" updated="June 2026">
      <P>
        Approved refunds are issued to the original payment method within 7 working days. Shipping
        fees are non-refundable unless the return is due to a fault on our part.
      </P>
      <H2>Damaged or incorrect items</H2>
      <P>
        Email us within 48 hours of delivery with a photo and your order number. We will replace the
        item or refund in full.
      </P>
    </PolicyLayout>
  ),
});
