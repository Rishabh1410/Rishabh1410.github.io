import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/disclaimer")({
  head: () => ({
    meta: [
      { title: "Disclaimer — Root" },
      { name: "description", content: "Important information about Root products." },
    ],
  }),
  component: () => (
    <PolicyLayout title="Disclaimer" updated="June 2026">
      <P>
        The information on this website is provided for general purposes and is not intended as
        medical advice. Please patch test before first use, and discontinue use if irritation
        occurs.
      </P>
      <P>
        Natural products may vary slightly in colour and fragrance between batches — this is
        expected, and a sign that nothing synthetic is masking the difference.
      </P>
      <P>
        For specific skin concerns or conditions, please consult a qualified medical professional.
      </P>
    </PolicyLayout>
  ),
});
