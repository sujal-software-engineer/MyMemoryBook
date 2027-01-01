"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <SerwistProvider swUrl="/serwist/sw.js" reloadOnOnline={false}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </SerwistProvider>
  );
}
