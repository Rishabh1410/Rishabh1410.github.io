import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/shelf-life")({
  head: () => ({
    meta: [
      { title: "Shelf Life — Root" },
      { name: "description", content: "How long each Root product lasts, opened and unopened." },
    ],
  }),
  component: () => (
    <PolicyLayout title="Shelf Life" updated="June 2026">
      <P>
        Because we make in small batches and skip synthetic preservatives, our shelf life is honest
        — and short.
      </P>
      <H2>Glow Drops</H2>
      <P>6 months from opening. 12 months unopened.</P>
      <H2>Glow Face Pack</H2>
      <P>9 months. Keep dry and sealed.</P>
      <H2>Herbal Shampoo</H2>
      <P>6 months from opening. 12 months unopened.</P>
    </PolicyLayout>
  ),
});
