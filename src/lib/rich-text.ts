import type { KeyboardEvent } from "react";

export type InlineSegment =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "italic"; text: string }
  | { kind: "underline"; text: string }
  | { kind: "strike"; text: string }
  | { kind: "code"; text: string }
  | { kind: "highlight"; text: string };

export type RichBlockLine =
  | { kind: "blank" }
  | { kind: "divider"; indent: number }
  | { kind: "bullet"; indent: number; segments: InlineSegment[] }
  | {
      kind: "numbered";
      indent: number;
      marker: string;
      segments: InlineSegment[];
    }
  | { kind: "todo"; indent: number; checked: boolean; segments: InlineSegment[] }
  | { kind: "quote"; indent: number; segments: InlineSegment[] }
  | { kind: "paragraph"; indent: number; segments: InlineSegment[] };

const INLINE_TOKEN_RE =
  /(\*\*[^\n*]+?\*\*|__[^\n_]+?__|~~[^\n~]+?~~|~[^\n~]+?~|`[^\n`]+?`|==[^\n=]+?==|\*[^\n*]+?\*|_[^\n_]+?_)/g;

export function parseInlineSegments(input: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(INLINE_TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ kind: "text", text: input.slice(lastIndex, idx) });
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      segments.push({ kind: "bold", text: token.slice(2, -2) });
    } else if (token.startsWith("__") && token.endsWith("__")) {
      segments.push({ kind: "underline", text: token.slice(2, -2) });
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      segments.push({ kind: "strike", text: token.slice(2, -2) });
    } else if (token.startsWith("~") && token.endsWith("~")) {
      segments.push({ kind: "strike", text: token.slice(1, -1) });
    } else if (token.startsWith("`") && token.endsWith("`")) {
      segments.push({ kind: "code", text: token.slice(1, -1) });
    } else if (token.startsWith("==") && token.endsWith("==")) {
      segments.push({ kind: "highlight", text: token.slice(2, -2) });
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      segments.push({ kind: "italic", text: token.slice(1, -1) });
    } else {
      segments.push({ kind: "text", text: token });
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: "text", text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ kind: "text", text: "" }];
}

function measureLeadingIndent(rawLine: string): {
  indent: number;
  content: string;
} {
  let i = 0;
  let spaces = 0;
  let tabs = 0;

  while (i < rawLine.length) {
    const ch = rawLine[i];
    if (ch === "\t") {
      tabs += 1;
      i += 1;
    } else if (ch === " ") {
      spaces += 1;
      i += 1;
    } else {
      break;
    }
  }

  const indent = Math.min(6, tabs + Math.floor(spaces / 2));
  return {
    indent,
    content: rawLine.slice(i),
  };
}

export function parseRichLines(text: string): RichBlockLine[] {
  const normalized = text.replace(/\r\n?/g, "\n");
  const rawLines = normalized.split("\n");

  return rawLines.map((rawLine) => {
    if (rawLine.trim().length === 0) {
      return { kind: "blank" };
    }

    const { indent, content } = measureLeadingIndent(rawLine);

    if (/^(?:-{3,}|\*{3,})$/.test(content.trim())) {
      return { kind: "divider", indent };
    }

    const todoMatch = content.match(/^-\s*\[([ xX])\]\s+(.*)$/);
    if (todoMatch) {
      return {
        kind: "todo",
        indent,
        checked: todoMatch[1]?.toLowerCase() === "x",
        segments: parseInlineSegments(todoMatch[2] ?? ""),
      };
    }

    const bulletMatch = content.match(/^(?:[-*•])\s+(.*)$/);
    if (bulletMatch) {
      return {
        kind: "bullet",
        indent,
        segments: parseInlineSegments(bulletMatch[1] ?? ""),
      };
    }

    const numMatch = content.match(/^(\d+[.)])\s+(.*)$/);
    if (numMatch) {
      return {
        kind: "numbered",
        indent,
        marker: numMatch[1] ?? "1.",
        segments: parseInlineSegments(numMatch[2] ?? ""),
      };
    }

    const quoteMatch = content.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      return {
        kind: "quote",
        indent,
        segments: parseInlineSegments(quoteMatch[1] ?? ""),
      };
    }

    return {
      kind: "paragraph",
      indent,
      segments: parseInlineSegments(content),
    };
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderSegmentsHtml(segments: InlineSegment[]): string {
  return segments
    .map((seg) => {
      const safe = escapeHtml(seg.text);
      switch (seg.kind) {
        case "bold":
          return `<strong>${safe}</strong>`;
        case "italic":
          return `<em>${safe}</em>`;
        case "underline":
          return `<u>${safe}</u>`;
        case "strike":
          return `<del>${safe}</del>`;
        case "code":
          return `<code>${safe}</code>`;
        case "highlight":
          return `<mark>${safe}</mark>`;
        default:
          return safe;
      }
    })
    .join("");
}

/**
 * Converts a memory note into self-contained escaped HTML (used in ZIP export).
 */
export function renderRichTextToSafeHtml(text: string): string {
  const blocks = parseRichLines(text);
  return blocks
    .map((block) => {
      if (block.kind === "blank") {
        return `<div class="note-gap"></div>`;
      }
      const indentPx = block.indent * 22;
      const styleAttr = indentPx > 0 ? ` style="padding-left:${indentPx}px"` : "";

      if (block.kind === "divider") {
        return `<hr class="note-hr" />`;
      }
      if (block.kind === "bullet") {
        return `<div class="note-row"${styleAttr}><span class="note-bullet">•</span><span>${renderSegmentsHtml(block.segments)}</span></div>`;
      }
      if (block.kind === "numbered") {
        return `<div class="note-row"${styleAttr}><span class="note-num">${escapeHtml(block.marker)}</span><span>${renderSegmentsHtml(block.segments)}</span></div>`;
      }
      if (block.kind === "todo") {
        const mark = block.checked ? "☑" : "☐";
        return `<div class="note-row"${styleAttr}><span class="note-num">${mark}</span><span${block.checked ? ' style="text-decoration:line-through;opacity:0.7"' : ""}>${renderSegmentsHtml(block.segments)}</span></div>`;
      }
      if (block.kind === "quote") {
        return `<blockquote class="note-quote"${styleAttr}>${renderSegmentsHtml(block.segments)}</blockquote>`;
      }
      return `<p class="note-p"${styleAttr}>${renderSegmentsHtml(block.segments)}</p>`;
    })
    .join("\n");
}

/**
 * Keyboard enhancements for all room textareas:
 * - Tab / Shift+Tab indents or outdents without losing focus
 * - Enter auto-continues bullets, numbered lists, and checklists
 */
export function handleRichTextareaKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  onChange: (next: string) => void
): void {
  const el = event.currentTarget;
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? start;

  if (event.key === "Tab") {
    event.preventDefault();

    if (event.shiftKey) {
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const lineSlice = value.slice(lineStart);
      if (lineSlice.startsWith("\t")) {
        const next = value.slice(0, lineStart) + value.slice(lineStart + 1);
        onChange(next);
        window.requestAnimationFrame(() => {
          el.setSelectionRange(Math.max(lineStart, start - 1), Math.max(lineStart, end - 1));
        });
      }
      return;
    }

    const next = `${value.slice(0, start)}\t${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.setSelectionRange(start + 1, start + 1);
    });
    return;
  }

  if (event.key === "Enter" && !event.shiftKey && start === end) {
    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const beforeCursorOnLine = value.slice(lineStart, start);

    const todoMatch = beforeCursorOnLine.match(/^([\t ]*)-\s*\[[ xX]\]\s+(.*)$/);
    if (todoMatch) {
      event.preventDefault();
      if (!(todoMatch[2] ?? "").trim()) {
        const next = value.slice(0, lineStart) + value.slice(start);
        onChange(next);
        window.requestAnimationFrame(() => el.setSelectionRange(lineStart, lineStart));
        return;
      }
      const insert = `\n${todoMatch[1] ?? ""}- [ ] `;
      const next = `${value.slice(0, start)}${insert}${value.slice(start)}`;
      onChange(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + insert.length, start + insert.length);
      });
      return;
    }

    const bulletMatch = beforeCursorOnLine.match(/^([\t ]*)([-*•])\s+(.*)$/);
    if (bulletMatch) {
      event.preventDefault();
      if (!(bulletMatch[3] ?? "").trim()) {
        const next = value.slice(0, lineStart) + value.slice(start);
        onChange(next);
        window.requestAnimationFrame(() => el.setSelectionRange(lineStart, lineStart));
        return;
      }
      const insert = `\n${bulletMatch[1] ?? ""}${bulletMatch[2] ?? "-"} `;
      const next = `${value.slice(0, start)}${insert}${value.slice(start)}`;
      onChange(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + insert.length, start + insert.length);
      });
      return;
    }

    const numMatch = beforeCursorOnLine.match(/^([\t ]*)(\d+)([.)])\s+(.*)$/);
    if (numMatch) {
      event.preventDefault();
      if (!(numMatch[4] ?? "").trim()) {
        const next = value.slice(0, lineStart) + value.slice(start);
        onChange(next);
        window.requestAnimationFrame(() => el.setSelectionRange(lineStart, lineStart));
        return;
      }
      const nextNum = Number.parseInt(numMatch[2] ?? "1", 10) + 1;
      const insert = `\n${numMatch[1] ?? ""}${nextNum}${numMatch[3] ?? "."} `;
      const next = `${value.slice(0, start)}${insert}${value.slice(start)}`;
      onChange(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + insert.length, start + insert.length);
      });
    }
  }
}
