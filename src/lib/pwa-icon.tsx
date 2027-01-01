const MOOD_BANDS = [
  "#7FD1FF",
  "#F2C200",
  "#FF7A93",
  "#FFB347",
  "#E4572E",
] as const;

export function renderBookIcon(px: number, maskable: boolean) {
  const scale = px / 512;
  const bookW = Math.round((maskable ? 250 : 300) * scale);
  const bookH = Math.round((maskable ? 300 : 360) * scale);
  const spineW = Math.round((maskable ? 34 : 40) * scale);
  const radius = Math.round((maskable ? 28 : 34) * scale);
  const bandW = Math.round((maskable ? 124 : 150) * scale);
  const bandH = Math.round((maskable ? 18 : 22) * scale);
  const bandGap = Math.round((maskable ? 16 : 20) * scale);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#17161C",
        borderRadius: maskable ? "0px" : `${Math.round(96 * scale)}px`,
      }}
    >
      <div
        style={{
          width: `${bookW}px`,
          height: `${bookH}px`,
          display: "flex",
          flexDirection: "row",
          alignItems: "stretch",
          backgroundColor: "#24212D",
          borderRadius: `${radius}px`,
          border: `${Math.max(2, Math.round(4 * scale))}px solid rgba(237, 235, 242, 0.16)`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${spineW}px`,
            height: "100%",
            display: "flex",
            backgroundColor: "#3A1430",
            borderRight: `${Math.max(1, Math.round(3 * scale))}px solid rgba(255, 122, 147, 0.35)`,
          }}
        />
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {MOOD_BANDS.map((color, idx) => (
            <div
              key={color}
              style={{
                width: `${bandW}px`,
                height: `${bandH}px`,
                backgroundColor: color,
                borderRadius: "999px",
                marginBottom:
                  idx < MOOD_BANDS.length - 1 ? `${bandGap}px` : "0px",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
