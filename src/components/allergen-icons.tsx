import type { AllergenId } from "@/lib/allergens";

type IconProps = { className?: string };

export function AllergenIcon({ id, className = "size-7" }: { id: AllergenId } & IconProps) {
  const stroke = "currentColor";
  const common = { fill: "none", viewBox: "0 0 24 24", strokeWidth: 1.5, stroke: stroke, className, "aria-hidden": true as const };

  switch (id) {
    case "gluten":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m0 12v3M4.5 7.5 12 3l7.5 4.5M4.5 16.5 12 21l7.5-4.5M3 12h3m12 0h3M7.5 7.5 7.5 16.5M16.5 7.5 16.5 16.5" />
        </svg>
      );
    case "crustaceans":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 12c-2 3-5 3-7 1s-2.5-4-.5-6 5-2 7.5 0M12 12c2 3 5 3 7 1s2.5-4 .5-6-5-2-7.5 0M12 12v4m-2 4h4" />
        </svg>
      );
    case "eggs":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="13" rx="5" ry="7" />
          <path strokeLinecap="round" d="M12 6v2" />
        </svg>
      );
    case "fish":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12c2-3 5-4 8-3l3-2v10l-3-2c-3 1-6 0-8-3zM9 12h.01" />
        </svg>
      );
    case "peanuts":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-2 0-3.5 2-3.5 4.5S10 18 12 18s3.5-2 3.5-5.5S14 8 12 8z" />
          <path strokeLinecap="round" d="M10 10c.5 1.5 2 2.5 3.5 2" />
        </svg>
      );
    case "soybeans":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10c2-2 5-2 7 0M8 14c2 2 5 2 7 0M12 6v12" />
          <circle cx="9" cy="12" r="1" fill={stroke} />
          <circle cx="15" cy="12" r="1" fill={stroke} />
        </svg>
      );
    case "milk":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5h6l1 3v11a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8l1-3zM9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
        </svg>
      );
    case "tree_nuts":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4c-2 2-4 5-4 8a4 4 0 1 0 8 0c0-3-2-6-4-8zM12 12v6" />
        </svg>
      );
    case "celery":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v4M10 7h4l-1 14h-2L10 7zM9 11h6" />
        </svg>
      );
    case "mustard":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 8h8v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8zM8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path strokeLinecap="round" d="M10 12h4" />
        </svg>
      );
    case "sesame":
      return (
        <svg {...common}>
          <circle cx="9" cy="10" r="1.5" fill={stroke} />
          <circle cx="15" cy="10" r="1.5" fill={stroke} />
          <circle cx="12" cy="14" r="1.5" fill={stroke} />
          <circle cx="10" cy="17" r="1" fill={stroke} />
          <circle cx="14" cy="17" r="1" fill={stroke} />
        </svg>
      );
    case "sulphites":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v2m0 12v2M8 8l-2-2m10 10-2-2M8 16l-2 2m10-10 2-2M6 12H4m16 0h-2" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "lupin":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5c-2 3-2 7 0 10M9 8c1 2 1 6 0 8m6-8c-1 2-1 6 0 8" />
          <circle cx="12" cy="18" r="1.5" fill={stroke} />
        </svg>
      );
    case "molluscs":
      return (
        <svg {...common}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12c2-4 6-6 10-4 2 1 3.5 3.5 4 6M5 12c0 3 2.5 6 6 6h2c3.5 0 6-3 6-6" />
        </svg>
      );
  }
}
