import { createFileRoute } from "@tanstack/react-router";
import { PolicyLayout, H2, P } from "@/components/site/PolicyLayout";

export const Route = createFileRoute("/policies/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Root" },
      { name: "description", content: "Terms governing your use of trulyroot.com." },
    ],
  }),
  component: () => (
    <PolicyLayout title="Terms of Service" updated="June 2026">
      <P>
        By using trulyroot.com you agree to these terms. They are written to be simple — please read
        carefully.
      </P>
      <H2>Orders</H2>
      <P>
        All orders are subject to acceptance and availability. We reserve the right to cancel an
        order if there is an error in pricing or stock.
      </P>
      <H2>Use of the website</H2>
      <P>
        Content on this site — images, copy, design — belongs to Root and may not be used without
        permission.
      </P>
      <H2>Governing law</H2>
      <P>These terms are governed by the laws of India.</P>
    </PolicyLayout>
  ),
});
