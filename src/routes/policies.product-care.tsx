import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/product-care")({
  head: () => ({
    meta: [
      { title: "Product Care — Root" },
      { name: "description", content: "How to store and care for your Root products." },
    ],
  }),
  component: () => (
    <PolicyLayout title="Product Care" updated="June 2026">
      <P>
        Our products are made without synthetic preservatives. A few small habits help them stay
        fresh.
      </P>
      <H2>Store cool, store dark</H2>
      <P>
        Keep all products away from direct sunlight, and away from steam — a closed cabinet is
        ideal.
      </P>
      <H2>Use clean hands</H2>
      <P>
        Dry, clean fingertips help preserve freshness. For the Glow Face Pack, scoop with a dry
        spoon.
      </P>
      <H2>Seal between uses</H2>
      <P>Close the dropper and cap firmly after each use to protect the formula.</P>
    </PolicyLayout>
  ),
});
