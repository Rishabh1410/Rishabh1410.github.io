import { Link } from "@tanstack/react-router";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  dark?: boolean;
}

export function Breadcrumbs({ items, className = "", dark = false }: BreadcrumbsProps) {
  // Construct Schema.org BreadcrumbList JSON-LD
  const baseUrl = "https://trulyroot.com";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.to ? { item: `${baseUrl}${item.to}` } : {}),
    })),
  };

  return (
    <>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Visual Trail */}
      <nav
        aria-label="Breadcrumb"
        className={`flex items-center space-x-2 font-mono text-[9px] tracking-[0.2em] uppercase select-none ${
          dark ? "text-bone/40" : "text-ink/40"
        } ${className}`}
      >
        <Link
          to="/"
          className={`transition-colors duration-300 ${
            dark ? "hover:text-bone text-bone/50" : "hover:text-ink text-ink/50"
          }`}
        >
          Home
        </Link>

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div key={idx} className="flex items-center space-x-2">
              <span className={dark ? "text-bone/20" : "text-ink/20"}>/</span>
              {isLast || !item.to ? (
                <span className={dark ? "text-bone/85 font-medium" : "text-ink/85 font-medium"}>
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.to}
                  className={`transition-colors duration-300 ${
                    dark ? "hover:text-bone text-bone/50" : "hover:text-ink text-ink/50"
                  }`}
                >
                  {item.label}
                </Link>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}
