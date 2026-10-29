import { products } from "@/data/products";

// Base Schema.org component
interface StructuredDataProps {
  data: Record<string, unknown>;
}

export function StructuredData({ data }: StructuredDataProps) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}

// 1. Organization Schema
export function OrganizationSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://trulyroot.com/#organization",
    name: "Root Truly Natural",
    url: "https://trulyroot.com",
    logo: {
      "@type": "ImageObject",
      "@id": "https://trulyroot.com/#logo",
      url: "https://trulyroot.com/assets/root-logo.png",
      caption: "Root Truly Natural Logo",
    },
    sameAs: ["https://instagram.com/trulyroot", "https://twitter.com/trulyroot"],
    description:
      "Root crafts pure, gentle and honest natural skincare in small batches — Glow Drops, Glow Face Pack and Herbal Shampoo.",
    contactPoint: {
      "@type": "ContactPoint",
      email: "contact@trulyroot.com",
      contactType: "customer support",
    },
  };
  return <StructuredData data={data} />;
}

// 2. WebSite Schema
export function WebSiteSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://trulyroot.com/#website",
    url: "https://trulyroot.com",
    name: "Root Truly Natural",
    description: "Handcrafted truly natural skincare made in small batches. Pure. Gentle. Honest.",
    publisher: {
      "@id": "https://trulyroot.com/#organization",
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://trulyroot.com/search?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  };
  return <StructuredData data={data} />;
}

// 3. LocalBusiness Schema
export function LocalBusinessSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": "https://trulyroot.com/#localbusiness",
    name: "Root Truly Natural Studio",
    image: "https://trulyroot.com/assets/root-collection.jpg",
    url: "https://trulyroot.com",
    telephone: "+91-9999999999",
    email: "contact@trulyroot.com",
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Saffron Fields, Dal Lake Path",
      addressLocality: "Srinagar",
      addressRegion: "Jammu & Kashmir",
      postalCode: "190001",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 34.0837,
      longitude: 74.7973,
    },
  };
  return <StructuredData data={data} />;
}

// 4. Product Schema
interface ProductSchemaProps {
  productSlug: string;
}

export function ProductSchema({ productSlug }: ProductSchemaProps) {
  const prod = products.find((p) => p.slug === productSlug);
  if (!prod) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: prod.name,
    image: prod.image,
    description: prod.short,
    sku: `ROOT-${prod.slug.toUpperCase()}`,
    mpn: `ROOT-${prod.slug.toUpperCase()}-MPN`,
    brand: {
      "@type": "Brand",
      name: "Root Truly Natural",
    },
    offers: {
      "@type": "Offer",
      url: `https://trulyroot.com/product/${prod.slug}`,
      priceCurrency: "INR",
      price: prod.price,
      priceValidUntil: "2030-12-31",
      itemCondition: "https://schema.org/NewCondition",
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: "Root Truly Natural",
      },
    },
  };

  return <StructuredData data={data} />;
}

// 5. Blog Schema
export function BlogSchema() {
  const posts = [
    {
      slug: "the-clay-from-rajasthan",
      title: "The Clay from Rajasthan",
      excerpt: "Where multani mitti comes from, and why it matters.",
      date: "2025-05-15",
    },
    {
      slug: "what-cold-pressed-means",
      title: "What ‘Cold-Pressed’ Really Means",
      excerpt: "A look at our pressing room — and why heat is the enemy.",
      date: "2025-04-10",
    },
    {
      slug: "monsoon-skin",
      title: "Monsoon Skin",
      excerpt: "The four ingredients we lean on when the rain arrives.",
      date: "2025-03-20",
    },
  ];

  const data = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "The Root Journal",
    description: "Notes from the Root studio — ingredients, rituals, and seasonal care.",
    publisher: {
      "@type": "Organization",
      name: "Root Truly Natural",
      logo: {
        "@type": "ImageObject",
        url: "https://trulyroot.com/assets/root-logo.png",
      },
    },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      author: {
        "@type": "Organization",
        name: "Root Truly Natural",
      },
      url: `https://trulyroot.com/journal`,
    })),
  };

  return <StructuredData data={data} />;
}

// 6. FAQPage Schema
export function FAQPageSchema() {
  const faqs = [
    {
      q: "Are your products 100% natural?",
      a: "Yes. Every oil is cold-pressed, every clay is stone-ground, and every botanical is sun-dried. We do not use mineral oils, synthetic fragrances, sulphates, parabens, or chemical fillers of any kind.",
    },
    {
      q: "What is the shelf life of the Glow Drops?",
      a: "Our products contain active bio-botanicals without artificial preservatives. The Sincere Glow Drops have a shelf life of 6 months after opening. Always store away from direct sunlight.",
    },
    {
      q: "Can I use the Glow Face Pack daily?",
      a: "Because our clay is mineral-dense and powerful, we suggest keeping it as a slow, weekly ritual (1-2 times a week). This lets your skin absorb the minerals without stripping natural hydration.",
    },
  ];

  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return <StructuredData data={data} />;
}
