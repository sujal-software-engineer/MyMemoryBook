import { ImageResponse } from "next/og";
import { renderBookIcon } from "@/lib/pwa-icon";

export const dynamic = "force-static";

const VARIANTS = ["192", "512", "maskable"] as const;

export function generateStaticParams() {
  return VARIANTS.map((variant) => ({ variant }));
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ variant: string }> }
) {
  const { variant } = await context.params;
  const px = variant === "192" ? 192 : 512;
  const maskable = variant === "maskable";

  return new ImageResponse(renderBookIcon(px, maskable), {
    width: px,
    height: px,
  });
}
