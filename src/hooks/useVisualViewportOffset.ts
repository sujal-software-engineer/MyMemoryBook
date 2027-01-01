"use client";

import { useEffect, useState } from "react";

export function useVisualViewportOffset(): number {
  const [offsetPx, setOffsetPx] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const updateOffset = () => {
      const hiddenBottom = Math.max(
        0,
        window.innerHeight - (vv.height + vv.offsetTop)
      );
      setOffsetPx(hiddenBottom > 24 ? Math.round(hiddenBottom) : 0);
    };

    updateOffset();
    vv.addEventListener("resize", updateOffset);
    vv.addEventListener("scroll", updateOffset);
    return () => {
      vv.removeEventListener("resize", updateOffset);
      vv.removeEventListener("scroll", updateOffset);
    };
  }, []);

  return offsetPx;
}
