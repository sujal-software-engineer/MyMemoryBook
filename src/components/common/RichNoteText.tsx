import type { CSSProperties, ReactNode } from "react";
import { type InlineSegment, parseRichLines } from "@/lib/rich-text";

interface RichNoteTextProps {
  text: string;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}

function renderSegments(segments: InlineSegment[]): ReactNode[] {
  return segments.map((seg, idx) => {
    switch (seg.kind) {
      case "bold":
        return (
          <strong key={idx} className="font-semibold">
            {seg.text}
          </strong>
        );
      case "italic":
        return (
          <em key={idx} className="italic">
            {seg.text}
          </em>
        );
      case "underline":
        return (
          <span
            key={idx}
            className="underline decoration-[1.5px] underline-offset-[3px]"
          >
            {seg.text}
          </span>
        );
      case "strike":
        return (
          <span key={idx} className="line-through opacity-75">
            {seg.text}
          </span>
        );
      case "code":
        return (
          <code
            key={idx}
            className="rounded bg-current/10 px-1 py-0.5 font-mono text-[0.88em]"
          >
            {seg.text}
          </code>
        );
      case "highlight":
        return (
          <mark
            key={idx}
            className="rounded bg-[var(--room-accent,#FF7A93)]/25 px-1 text-inherit"
          >
            {seg.text}
          </mark>
        );
      default:
        return seg.text;
    }
  });
}

export function RichNoteText({
  text,
  compact = false,
  className = "",
  style,
}: RichNoteTextProps) {
  const blocks = parseRichLines(text);

  if (compact) {
    const visibleBlocks = blocks
      .filter(
        (b): b is Exclude<(typeof blocks)[number], { kind: "blank" | "divider" }> =>
          b.kind !== "blank" && b.kind !== "divider"
      )
      .slice(0, 4);

    return (
      <div style={style} className={`line-clamp-4 space-y-0.5 ${className}`}>
        {visibleBlocks.map((block, idx) => {
          const indentRem = Math.min(2.5, block.indent * 0.9);
          return (
            <div
              key={idx}
              style={
                indentRem > 0
                  ? { paddingLeft: `${indentRem}rem` }
                  : undefined
              }
              className="flex items-start gap-1.5"
            >
              {block.kind === "bullet" ? (
                <span aria-hidden="true" className="opacity-75">
                  •
                </span>
              ) : block.kind === "numbered" ? (
                <span className="tabular-nums opacity-75">{block.marker}</span>
              ) : block.kind === "todo" ? (
                <span aria-hidden="true" className="opacity-75">
                  {block.checked ? "☑" : "☐"}
                </span>
              ) : block.kind === "quote" ? (
                <span aria-hidden="true" className="opacity-65">
                  │
                </span>
              ) : null}
              <span
                className={
                  block.kind === "todo" && block.checked
                    ? "line-through opacity-70"
                    : block.kind === "quote"
                      ? "italic opacity-90"
                      : undefined
                }
              >
                {renderSegments(block.segments)}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={style} className={className}>
      {blocks.map((block, idx) => {
        if (block.kind === "blank") {
          return <div key={idx} aria-hidden="true" className="h-[1.45em]" />;
        }

        const indentStyle =
          block.indent > 0
            ? { paddingLeft: `${block.indent * 1.35}rem` }
            : undefined;

        if (block.kind === "divider") {
          return (
            <div key={idx} style={indentStyle} className="py-2">
              <hr className="border-t border-current/20" />
            </div>
          );
        }

        if (block.kind === "bullet") {
          return (
            <div
              key={idx}
              style={indentStyle}
              className="flex items-start gap-2.5"
            >
              <span aria-hidden="true" className="select-none opacity-75">
                •
              </span>
              <span className="min-w-0 flex-1 break-words">
                {renderSegments(block.segments)}
              </span>
            </div>
          );
        }

        if (block.kind === "numbered") {
          return (
            <div
              key={idx}
              style={indentStyle}
              className="flex items-start gap-2"
            >
              <span className="min-w-[1.25rem] select-none tabular-nums opacity-75">
                {block.marker}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {renderSegments(block.segments)}
              </span>
            </div>
          );
        }

        if (block.kind === "todo") {
          return (
            <div
              key={idx}
              style={indentStyle}
              className="flex items-start gap-2"
            >
              <span
                aria-hidden="true"
                className="mt-[0.18em] select-none text-[0.95em] opacity-80"
              >
                {block.checked ? "☑" : "☐"}
              </span>
              <span
                className={`min-w-0 flex-1 break-words ${
                  block.checked ? "line-through opacity-65" : ""
                }`}
              >
                {renderSegments(block.segments)}
              </span>
            </div>
          );
        }

        if (block.kind === "quote") {
          return (
            <blockquote
              key={idx}
              style={indentStyle}
              className="my-1 border-l-2 border-current/35 pl-3 italic opacity-90"
            >
              {renderSegments(block.segments)}
            </blockquote>
          );
        }

        return (
          <p key={idx} style={indentStyle} className="break-words">
            {renderSegments(block.segments)}
          </p>
        );
      })}
    </div>
  );
}
