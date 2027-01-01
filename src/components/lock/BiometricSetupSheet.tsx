"use client";

import { Fingerprint } from "lucide-react";
import { Drawer } from "vaul";

interface BiometricSetupSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRegistering: boolean;
  onEnable: () => void;
  onSkip: () => void;
}

export function BiometricSetupSheet({
  open,
  onOpenChange,
  isRegistering,
  onEnable,
  onSkip,
}: BiometricSetupSheetProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          onSkip();
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px]" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[430px] rounded-t-3xl border-t border-white/12 bg-[#1E1C25] px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#EDEBF2] outline-none">
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/25" />

          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FF7A93]/35 bg-[#3A1430]">
              <Fingerprint
                className="h-7 w-7 text-[#FF7A93]"
                strokeWidth={1.75}
              />
            </div>

            <Drawer.Title className="mt-4 text-lg font-medium tracking-tight">
              Fingerprint lock chalu karein?
            </Drawer.Title>

            <Drawer.Description className="mt-1.5 max-w-[300px] text-xs leading-relaxed text-[#B6B1C3]">
              Agli baar app kholte hi phone ke fingerprint se unlock hoga. Aapka
              PIN hamesha backup ke liye kaam karega.
            </Drawer.Description>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={isRegistering}
              onClick={onEnable}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#EDEBF2] text-sm font-semibold text-[#17161C] transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <Fingerprint className="h-4.5 w-4.5" strokeWidth={1.9} />
              <span>
                {isRegistering ? "Fingerprint check ho raha hai..." : "Set up fingerprint"}
              </span>
            </button>

            <button
              type="button"
              disabled={isRegistering}
              onClick={onSkip}
              className="flex h-11 w-full items-center justify-center rounded-2xl border border-white/10 bg-transparent text-xs font-medium text-[#B6B1C3] transition-colors active:bg-white/5 disabled:opacity-50"
            >
              Abhi nahi
            </button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
