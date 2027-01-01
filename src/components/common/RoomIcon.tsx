import type { CategoryKey } from "@/types/memory";

interface RoomIconProps {
  category: CategoryKey;
  className?: string;
}

/**
 * Tailored 24x24 emblem for each mood room:
 * - tech: Startup launch rocket + AI spark node (AI/ML, Silicon Valley ventures)
 * - gym: Flexed energetic bicep + power bolt (arms, chest, strength & momentum)
 * - love: Intertwined bonded hearts (partner, love & relationship)
 * - circle: Trio united under a warm heart crest (parents, family & best friends)
 * - wander: Soaring paper plane with subtle trail (things happened & stories to share)
 */
export function RoomIcon({ category, className = "h-5 w-5" }: RoomIconProps) {
  switch (category) {
    case "tech":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          {/* Startup launch rocket body */}
          <path
            d="M14.5 3.8c3-.4 5.2-.1 5.7.4.5.5.8 2.7.4 5.7-.6 3.7-3.2 6.5-6.2 8.2l-3.9-3.9c1.7-3 4.5-5.6 8-6.2"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path d="M14.5 3.8c3-.4 5.2-.1 5.7.4.5.5.8 2.7.4 5.7-.6 3.7-3.2 6.5-6.2 8.2l-3.9-3.9c1.7-3 4.5-5.6 4-10.4Z" />
          {/* Fins & thrust spark */}
          <path d="M11 8.5 7.4 9.2 5.6 12.1l3.6.7" />
          <path d="M15.5 13l-.7 3.6-2.9 1.8-.7-3.6" />
          <path d="M5.2 18.8l2.2-2.2" />
          <path d="M3.5 16.5l1.6-1.6" />
          {/* AI / ML star spark */}
          <path
            d="M5.5 3.5v2.8M4.1 4.9h2.8"
            strokeWidth="1.7"
          />
          <circle cx="15.8" cy="8.2" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );

    case "gym":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          {/* Flexed bicep & forearm silhouette */}
          <path
            d="M5.2 18.5c-1.1-1.3-1.5-3.4-.9-5.8.7-2.8 2.7-5 5-5.9.9-.4 1.9-.1 2.2.7.4 1-.4 2-1.4 2.4-.7.3-1.1.9-1.1 1.7 0 .5.3.9.8 1 1.3-.9 3.1-1.1 4.6-.3 1.7.9 2.7 2.8 2.2 4.7-.6 2.1-2.5 3.3-5.2 3.3H8.4c-1.4 0-2.5-.7-3.2-1.8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M8.5 15.2c1.1-.8 2.5-.9 3.6-.3" />
          {/* Energetic pulse bolt */}
          <path
            d="M17.8 3.2 15.4 6.8h2.5l-1.9 3.5"
            strokeWidth="1.75"
          />
        </svg>
      );

    case "love":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          {/* Primary warm heart */}
          <path
            d="M10.2 19.2S3.4 14.9 3.4 9.7A4.1 4.1 0 0 1 7.5 5.6c1.4 0 2.5.7 3.1 1.7.6-1 1.7-1.7 3.1-1.7a4.1 4.1 0 0 1 4.1 4.1c0 .9-.2 1.7-.6 2.5"
            fill="currentColor"
            fillOpacity="0.16"
          />
          {/* Intertwined partner heart */}
          <path
            d="M14.7 20.4s-4.6-2.9-4.6-6.3a2.7 2.7 0 0 1 2.7-2.7c.9 0 1.6.4 2 1.1.4-.7 1.1-1.1 2-1.1a2.7 2.7 0 0 1 2.7 2.7c0 3.4-4.8 6.3-4.8 6.3Z"
            fill="currentColor"
            fillOpacity="0.26"
          />
        </svg>
      );

    case "circle":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          {/* Warm bond heart crest */}
          <path
            d="M12 6.8s-2.1-1.3-2.1-2.8a1.3 1.3 0 0 1 1.3-1.3c.4 0 .6.2.8.5.2-.3.4-.5.8-.5a1.3 1.3 0 0 1 1.3 1.3c0 1.5-2.1 2.8-2.1 2.8Z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          {/* Center anchor person */}
          <circle cx="12" cy="10.4" r="2.1" fill="currentColor" fillOpacity="0.18" />
          <path d="M8.4 20.2c.3-2.8 1.6-4.4 3.6-4.4s3.3 1.6 3.6 4.4" />
          {/* Left & right family / best friends */}
          <circle cx="5.8" cy="12" r="1.7" />
          <path d="M2.8 20c.2-2.2 1.2-3.5 2.9-3.5.9 0 1.6.4 2.1 1" />
          <circle cx="18.2" cy="12" r="1.7" />
          <path d="M21.2 20c-.2-2.2-1.2-3.5-2.9-3.5-.9 0-1.6.4-2.1 1" />
        </svg>
      );

    case "wander":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={className}
        >
          {/* Gliding paper plane for shared thoughts & moments */}
          <path
            d="M20.6 4.2 3.6 10.9l5.8 2.6 2.7 5.9 8.5-15.2Z"
            fill="currentColor"
            fillOpacity="0.15"
          />
          <path d="M20.6 4.2 9.4 13.5" />
          {/* Gentle breeze / story trail */}
          <path d="M3.5 16.8c1.1-.4 2.1-.6 3-.6" strokeOpacity="0.7" />
          <path d="M5.2 19.6c1-.3 1.9-.4 2.7-.4" strokeOpacity="0.5" />
        </svg>
      );
  }
}
