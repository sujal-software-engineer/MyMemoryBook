"use client";

import { Plus, Send } from "lucide-react";
import { useState } from "react";
import { RichNoteText } from "@/components/common/RichNoteText";
import { formatLongLetterDate } from "@/lib/date-utils";
import { handleRichTextareaKeyDown } from "@/lib/rich-text";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { CategoryKey, FollowUpItem } from "@/types/memory";

interface FollowUpThreadProps {
  category: CategoryKey;
  entryId: string;
  followUps: FollowUpItem[];
  onAddFollowUp: (entryId: string, text: string) => void;
}

export function FollowUpThread({
  category,
  entryId,
  followUps,
  onAddFollowUp,
}: FollowUpThreadProps) {
  const theme = ROOM_SURFACE_THEMES[category];
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const submit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddFollowUp(entryId, trimmed);
    setDraft("");
    setAdding(false);
  };

  return (
    <section
      style={{ borderColor: theme.mediaCardBorder }}
      className="mt-7 border-t pt-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2
            style={{
              fontFamily: "var(--room-display)",
              color: theme.mediaPrimaryInk,
            }}
            className="text-lg font-semibold"
          >
            Baad mein...
          </h2>
          <p style={{ color: theme.mediaMutedInk }} className="text-[11px]">
            Aaj main iske baare mein kya sochta hoon
          </p>
        </div>

        {!adding ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            style={{
              backgroundColor: theme.playBtnBg,
              color: theme.playBtnInk,
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add note</span>
          </button>
        ) : null}
      </div>

      {followUps.length > 0 ? (
        <div className="mt-3 space-y-2.5">
          {followUps.map((fu) => (
            <div
              key={fu.id}
              style={{
                backgroundColor: theme.mediaCardBg,
                borderColor: theme.mediaCardBorder,
                color: theme.mediaPrimaryInk,
              }}
              className="rounded-xl border p-3"
            >
              <p
                style={{ color: theme.mediaMutedInk }}
                className="text-[11px] font-medium"
              >
                {formatLongLetterDate(fu.entryDate)}
              </p>
              <RichNoteText
                text={fu.text}
                style={{ fontFamily: "var(--room-body)" }}
                className="mt-1 text-[14.5px] leading-relaxed"
              />
            </div>
          ))}
        </div>
      ) : null}

      {adding ? (
        <div
          style={{
            backgroundColor: theme.mediaCardBg,
            borderColor: theme.mediaCardBorder,
            color: theme.mediaPrimaryInk,
          }}
          className="mt-3 space-y-2 rounded-xl border p-3"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => handleRichTextareaKeyDown(e, draft, setDraft)}
            rows={3}
            placeholder="Aaj peeche mud ke dekhte hue kya lagta hai?"
            style={{
              fontFamily: "var(--room-body)",
              color: theme.mediaPrimaryInk,
            }}
            className="w-full resize-none bg-transparent text-sm leading-relaxed placeholder:opacity-50 focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setDraft("");
              }}
              style={{ color: theme.mediaMutedInk }}
              className="h-9 rounded-lg px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submit}
              style={{
                backgroundColor: theme.playBtnBg,
                color: theme.playBtnInk,
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Save note</span>
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
