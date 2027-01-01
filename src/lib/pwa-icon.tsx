const PRISM_FILAMENTS = [
  { color: "#7FD1FF", d: "M60 60 C55 48, 47 40, 36 35", tip: [36, 35] },
  { color: "#F2C200", d: "M60 60 C57 46, 52 36, 46 28", tip: [46, 28] },
  { color: "#FF7A93", d: "M60 60 C60 45, 60 34, 60 24", tip: [60, 24] },
  { color: "#FFB347", d: "M60 60 C63 46, 68 36, 74 28", tip: [74, 28] },
  { color: "#E4572E", d: "M60 60 C65 48, 73 40, 84 35", tip: [84, 35] },
] as const;

function fourPointStarPath(cx: number, cy: number, r: number): string {
  const inner = r * 0.28;
  return `M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z M ${cx - inner} ${cy} L ${cx + inner} ${cy}`;
}

export function renderBookIcon(px: number, maskable: boolean) {
  const emblemPx = Math.round(px * (maskable ? 0.74 : 0.84));

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at 50% 42%, #34193B 0%, #1C1925 46%, #121118 100%)",
        borderRadius: maskable ? "0px" : `${Math.round(px * 0.22)}px`,
      }}
    >
      <svg
        viewBox="0 0 120 120"
        width={emblemPx}
        height={emblemPx}
        fill="none"
      >
        <defs>
          <linearGradient
            id="pwa-cover"
            x1="15"
            y1="44"
            x2="105"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4A1D45" />
            <stop offset="50%" stopColor="#2A2038" />
            <stop offset="100%" stopColor="#162E47" />
          </linearGradient>
          <linearGradient
            id="pwa-page-l"
            x1="20"
            y1="48"
            x2="60"
            y2="92"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFF7F8" />
            <stop offset="100%" stopColor="#E6DCE6" />
          </linearGradient>
          <linearGradient
            id="pwa-page-r"
            x1="60"
            y1="48"
            x2="100"
            y2="92"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F6EFF5" />
            <stop offset="100%" stopColor="#DCE7F5" />
          </linearGradient>
          <linearGradient
            id="pwa-clasp"
            x1="52"
            y1="66"
            x2="68"
            y2="84"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFB2C1" />
            <stop offset="52%" stopColor="#FF7A93" />
            <stop offset="100%" stopColor="#FFB347" />
          </linearGradient>
        </defs>

        {/* Five slender mood light-filaments with luminous pearl tips */}
        {PRISM_FILAMENTS.map((item) => (
          <g key={item.color}>
            <path
              d={item.d}
              stroke={item.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity="0.92"
            />
            <circle cx={item.tip[0]} cy={item.tip[1]} r="2.2" fill={item.color} />
          </g>
        ))}

        {/* Hardcover sculpted base forming the outer "M" frame */}
        <path
          d="M15 53 C15 49, 19 46, 23 48 L55 60 C58 61, 62 61, 65 60 L97 48 C101 46, 105 49, 105 53 L105 91 C105 95, 101 97, 97 96 L64 86 C61 85, 59 85, 56 86 L23 96 C19 97, 15 95, 15 91 Z"
          fill="url(#pwa-cover)"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.6"
        />

        {/* Left & right open pages with double leaf curve */}
        <path
          d="M21 52 C29 48, 46 51, 58 63 L58 84 C46 78, 31 79, 21 87 Z"
          fill="url(#pwa-page-l)"
        />
        <path
          d="M99 52 C91 48, 74 51, 62 63 L62 84 C74 78, 89 79, 99 87 Z"
          fill="url(#pwa-page-r)"
        />

        {/* Subtle ruled letter ink hints */}
        <path
          d="M28 61 C36 59, 45 61, 52 66 M28 69 C36 67, 45 69, 52 73 M92 61 C84 59, 75 61, 68 66 M92 69 C84 67, 75 69, 68 73"
          stroke="#3A1430"
          strokeOpacity="0.20"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Center spine bookmark seam */}
        <line
          x1="60"
          y1="61"
          x2="60"
          y2="87"
          stroke="#3A1430"
          strokeOpacity="0.42"
          strokeWidth="1.8"
        />

        {/* Rose-gold diamond clasp jewel */}
        <path
          d="M60 67 L67.4 75 L60 83 L52.6 75 Z"
          fill="url(#pwa-clasp)"
          stroke="#17161C"
          strokeWidth="1.6"
        />
        <circle cx="60" cy="75" r="2.1" fill="#FFF7F8" />

        {/* Delicate 4-point concave diamond stars */}
        <path
          d={fourPointStarPath(30, 24, 3.6)}
          fill="#EDEBF2"
          fillOpacity="0.88"
        />
        <path
          d={fourPointStarPath(60, 14, 4.4)}
          fill="#FFF7F8"
          fillOpacity="0.94"
        />
        <path
          d={fourPointStarPath(90, 24, 3.6)}
          fill="#EDEBF2"
          fillOpacity="0.88"
        />
      </svg>
    </div>
  );
}
