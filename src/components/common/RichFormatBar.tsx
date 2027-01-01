"use client";

import type { RefObject } from "react";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { CategoryKey } from "@/types/memory";

interface RichFormatBarProps {
  category: CategoryKey;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
}

type FormatAction =
  | { kind: "wrap"; prefix: string; suffix: string; placeholder: string }
  | { kind: "prefix"; prefix: string }
  | { kind: "tab" }
  | { kind: "divider" };

const TOOLBAR_ITEMS: Array<{
  label: string;
  title: string;
  className?: string;
  action: FormatAction;
}> = [
  {
    label: "B",
    title: "Bold (**text**)",
    className: "font-bold",
    action: { kind: "wrap", prefix: "**", suffix: "**", placeholder: "bold" },
  },
  {
    label: "I",
    title: "Italic (*text*)",
    className: "italic font-serif",
    action: { kind: "wrap", prefix: "*", suffix: "*", placeholder: "italic" },
  },
  {
    label: "U",
    title: "Underline (__text__)",
    className: "underline underline-offset-2",
    action: {
      kind: "wrap",
      prefix: "__",
      suffix: "__",
      placeholder: "underline",
    },
  },
  {
    label: "S",
    title: "Strikethrough (~text~)",
    className: "line-through",
    action: { kind: "wrap", prefix: "~", suffix: "~", placeholder: "strike" },
  },
  {
    label: "• List",
    title: "Bullet list (- )",
    action: { kind: "prefix", prefix: "- " },
  },
  {
    label: "1. List",
    title: "Numbered list (1. )",
    action: { kind: "prefix", prefix: "1. " },
  },
  {
    label: "☑ Task",
    title: "Checklist (- [ ] )",
    action: { kind: "prefix", prefix: "- [ ] " },
  },
  {
    label: "Tab ⇥",
    title: "Indent tab",
    action: { kind: "tab" },
  },
  {
    label: "`Code`",
    title: "Inline code (`code`)",
    className: "font-mono text-[11px]",
    action: { kind: "wrap", prefix: "`", suffix: "`", placeholder: "code" },
  },
  {
    label: "Hi",
    title: "Highlight (==text==)",
    action: {
      kind: "wrap",
      prefix: "==",
      suffix: "==",
      placeholder: "highlight",
    },
  },
  {
    label: "—",
    title: "Line divider (---)",
    action: { kind: "divider" },
  },
];

export function RichFormatBar({
  category,
  textareaRef,
  value,
  onChange,
}: RichFormatBarProps) {
  const theme = ROOM_SURFACE_THEMES[category];

  const handleAction = (action: FormatAction) => {
    const el = textareaRef.current;

    if (action.kind === "wrap") {
      const start = el?.selectionStart ?? value.length;
      const end = el?.selectionEnd ?? start;
      const selected = value.slice(start, end);
      const inner = selected || action.placeholder;
      const next = `${value.slice(0, start)}${action.prefix}${inner}${action.suffix}${value.slice(end)}`;
      onChange(next);

      window.requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        if (selected) {
          const cursor =
            start + action.prefix.length + inner.length + action.suffix.length;
          el.setSelectionRange(cursor, cursor);
        } else {
          el.setSelectionRange(
            start + action.prefix.length,
            start + action.prefix.length + inner.length
          );
        }
      });
      return;
    }

    if (action.kind === "prefix") {
      const start = el?.selectionStart ?? value.length;
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const lineEndRaw = value.indexOf("\n", start);
      const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;
      const line = value.slice(lineStart, lineEnd);

      let nextLine: string;
      let delta: number;
      if (line.startsWith(action.prefix)) {
        nextLine = line.slice(action.prefix.length);
        delta = -action.prefix.length;
      } else {
        nextLine = `${action.prefix}${line}`;
        delta = action.prefix.length;
      }

      const next = `${value.slice(0, lineStart)}${nextLine}${value.slice(lineEnd)}`;
      onChange(next);

      window.requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        const nextCursor = Math.max(lineStart, start + delta);
        el.setSelectionRange(nextCursor, nextCursor);
      });
      return;
    }

    if (action.kind === "tab") {
      const start = el?.selectionStart ?? value.length;
      const end = el?.selectionEnd ?? start;
      const next = `${value.slice(0, start)}\t${value.slice(end)}`;
      onChange(next);

      window.requestAnimationFrame(() => {
        if (!el) return;
        el.focus();
        el.setSelectionRange(start + 1, start + 1);
      });
      return;
    }

    const start = el?.selectionStart ?? value.length;
    const needsLeadingNl = start > 0 && value[start - 1] !== "\n";
    const snippet = `${needsLeadingNl ? "\n" : ""}---\n`;
    const next = `${value.slice(0, start)}${snippet}${value.slice(start)}`;
    onChange(next);

    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      style={{
        backgroundColor: theme.mediaCardBg,
        borderColor: theme.mediaCardBorder,
      }}
      className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto rounded-xl border px-2 py-1.5"
    >
      {TOOLBAR_ITEMS.map((item) => (
        <button
          key={item.title}
          type="button"
          title={item.title}
          aria-label={item.title}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => handleAction(item.action)}
          style={{ color: theme.mediaPrimaryInk }}
          className={`h-7 shrink-0 rounded-lg px-2 text-xs transition-colors hover:bg-current/10 active:scale-95 ${
            item.className ?? "font-medium"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
