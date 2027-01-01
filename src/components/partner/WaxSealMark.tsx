interface WaxSealMarkProps {
  className?: string;
}

export function WaxSealMark({ className = "h-8 w-8" }: WaxSealMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M24 3.5c3.4 0 5.4 2.3 8.4 1.7 3-.6 5.9.9 7.2 3.7 1.3 2.8 4 3.8 4.4 6.9.4 3.1-1.2 5.6.2 8.4 1.3 2.8.1 6-2.4 7.7-2.5 1.7-3.1 4.6-6.1 5.5-3 .9-5.8-.3-8.7.6-2.9.9-6.1-.4-8-2.8-1.9-2.4-4.9-2.4-6.4-5.2-1.5-2.8-.6-5.7-1.9-8.5-1.3-2.8-.3-6 2-7.8 2.3-1.8 2.6-4.7 5.6-5.7 3-.9 5.9.4 8.7-.5 1-.3 2-.5 3-.5z"
        fill="#FF7A93"
      />
      <circle
        cx="24"
        cy="24"
        r="13.5"
        stroke="#3A1430"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <path
        d="M24 30.2c-.4-.3-6.2-4.4-6.2-8.4 0-2.1 1.6-3.7 3.5-3.7 1.2 0 2.2.6 2.7 1.6.5-1 1.5-1.6 2.7-1.6 1.9 0 3.5 1.6 3.5 3.7 0 4-5.8 8.1-6.2 8.4z"
        fill="#3A1430"
        fillOpacity="0.74"
      />
    </svg>
  );
}
