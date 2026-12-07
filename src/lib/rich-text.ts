export type SafeRichTextTag =
  | "p"
  | "br"
  | "strong"
  | "em"
  | "u"
  | "s"
  | "ul"
  | "ol"
  | "li"
  | "blockquote"
  | "h3"
  | "h4"
  | "a"
  | "img";

export interface SafeRichTextElementNode {
  type: "element";
  tag: SafeRichTextTag;
  attrs?: {
    href?: string;
    src?: string;
    alt?: string;
  };
  children: SafeRichTextNode[];
}

export interface SafeRichTextTextNode {
  type: "text";
  text: string;
}

export type SafeRichTextNode = SafeRichTextElementNode | SafeRichTextTextNode;

const TAG_NORMALIZATION_MAP: Record<string, SafeRichTextTag> = {
  p: "p",
  div: "p",
  br: "br",
  strong: "strong",
  b: "strong",
  em: "em",
  i: "em",
  u: "u",
  s: "s",
  strike: "s",
  del: "s",
  ul: "ul",
  ol: "ol",
  li: "li",
  blockquote: "blockquote",
  h1: "h3",
  h2: "h3",
  h3: "h3",
  h4: "h4",
  h5: "h4",
  h6: "h4",
  a: "a",
  img: "img",
};

const VOID_TAGS = new Set(["br", "img", "hr", "input", "meta", "link"]);

const FORBIDDEN_CONTENT_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "noscript",
  "template",
]);

const MAX_ALT_LENGTH = 200;

const HTML_ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const codePoint = Number.parseInt(entity.slice(2), 16);
        if (
          Number.isFinite(codePoint) &&
          codePoint > 0 &&
          codePoint <= 0x10ffff
        ) {
          return String.fromCodePoint(codePoint);
        }
        return match;
      }
      if (entity.startsWith("#")) {
        const codePoint = Number.parseInt(entity.slice(1), 10);
        if (
          Number.isFinite(codePoint) &&
          codePoint > 0 &&
          codePoint <= 0x10ffff
        ) {
          return String.fromCodePoint(codePoint);
        }
        return match;
      }
      const mapped = HTML_ENTITY_MAP[entity.toLowerCase()];
      return mapped !== undefined ? mapped : match;
    },
  );
}

function escapeHtmlText(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlAttr(input: string): string {
  return escapeHtmlText(input).replace(/"/g, "&quot;");
}

function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

/**
 * Allows strictly `http://`, `https://`, or `mailto:` links.
 * Blocks `javascript:`, `data:`, `vbscript:`, etc.
 */
export function isSafeRichTextLinkUrl(raw: string): boolean {
  const cleaned = stripControlChars(raw);
  if (!cleaned) return false;

  try {
    const parsed = new URL(cleaned);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

/**
 * Allows strictly `http://`, `https://`, or safe local `/images/...` static paths.
 * Blocks `data:` base64 payloads, `javascript:`, protocol-relative `//`, and path traversal `..`.
 */
export function isSafeRichTextImageUrl(raw: string): boolean {
  const cleaned = stripControlChars(raw);
  if (!cleaned) return false;

  if (cleaned.startsWith("/images/")) {
    return (
      !cleaned.startsWith("//") &&
      !cleaned.includes("..") &&
      !/\s/.test(cleaned)
    );
  }

  try {
    const parsed = new URL(cleaned);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function hasRichTextMarkup(value: string): boolean {
  return /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?>/.test(value);
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const name = match[1]?.toLowerCase();
    if (!name) continue;
    const rawValue = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[name] = decodeHtmlEntities(rawValue);
  }

  return attrs;
}

interface StackEntry {
  rawTag: string;
  node: SafeRichTextElementNode | null;
}

/**
 * Parses arbitrary HTML into a strictly allowlisted AST tree.
 * Safe to run on both server (Zod validation) and client (JSX rendering without dangerouslySetInnerHTML).
 */
export function parseSafeRichTextNodes(input: string): SafeRichTextNode[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  // Preserve legacy plain-text descriptions (including literals like "Pace < 5:30")
  if (!hasRichTextMarkup(trimmed)) {
    const lines = trimmed.split(/\r?\n/);
    const children: SafeRichTextNode[] = [];
    lines.forEach((line, index) => {
      if (index > 0) {
        children.push({ type: "element", tag: "br", children: [] });
      }
      if (line.length > 0) {
        children.push({ type: "text", text: line });
      }
    });
    return [{ type: "element", tag: "p", children }];
  }

  const rootChildren: SafeRichTextNode[] = [];
  const stack: StackEntry[] = [];
  let skipTagStack: string[] = [];

  const getCurrentChildren = (): SafeRichTextNode[] => {
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      const entry = stack[i];
      if (entry?.node) {
        return entry.node.children;
      }
    }
    return rootChildren;
  };

  // Matches HTML comments, opening/closing tags (only when starting with letter or `/`).
  // Standalone `<` like "5 < 10" stays untouched as literal text.
  const tokenRegex =
    /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)(\s[^<>]*?)?\s*(\/?)>/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(trimmed)) !== null) {
    if (match.index > lastIndex && skipTagStack.length === 0) {
      const rawText = trimmed.slice(lastIndex, match.index);
      const decoded = decodeHtmlEntities(rawText);
      if (decoded.length > 0) {
        getCurrentChildren().push({ type: "text", text: decoded });
      }
    }
    lastIndex = tokenRegex.lastIndex;

    const fullMatch = match[0];
    if (fullMatch.startsWith("<!--")) {
      continue;
    }

    const closingTag = match[1]?.toLowerCase();
    const openingTag = match[2]?.toLowerCase();
    const rawAttrs = match[3] ?? "";
    const selfClosing = match[4] === "/";

    if (closingTag) {
      if (skipTagStack.length > 0) {
        const idx = skipTagStack.lastIndexOf(closingTag);
        if (idx !== -1) {
          skipTagStack = skipTagStack.slice(0, idx);
        }
        continue;
      }

      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i]?.rawTag === closingTag) {
          stack.splice(i);
          break;
        }
      }
      continue;
    }

    if (!openingTag) continue;

    if (skipTagStack.length > 0) {
      if (!selfClosing && !VOID_TAGS.has(openingTag)) {
        if (FORBIDDEN_CONTENT_TAGS.has(openingTag)) {
          skipTagStack.push(openingTag);
        }
      }
      continue;
    }

    if (FORBIDDEN_CONTENT_TAGS.has(openingTag)) {
      if (!selfClosing && !VOID_TAGS.has(openingTag)) {
        skipTagStack.push(openingTag);
      }
      continue;
    }

    const normalizedTag = TAG_NORMALIZATION_MAP[openingTag];
    if (!normalizedTag) {
      if (!selfClosing && !VOID_TAGS.has(openingTag)) {
        stack.push({ rawTag: openingTag, node: null });
      }
      continue;
    }

    const attrs = parseAttributes(rawAttrs);

    if (normalizedTag === "img") {
      const src = stripControlChars(attrs.src ?? "");
      if (!isSafeRichTextImageUrl(src)) {
        continue;
      }
      const alt = (attrs.alt ?? "").trim().slice(0, MAX_ALT_LENGTH);
      getCurrentChildren().push({
        type: "element",
        tag: "img",
        attrs: { src, ...(alt ? { alt } : {}) },
        children: [],
      });
      continue;
    }

    if (normalizedTag === "br") {
      getCurrentChildren().push({
        type: "element",
        tag: "br",
        children: [],
      });
      continue;
    }

    if (normalizedTag === "a") {
      const href = stripControlChars(attrs.href ?? "");
      if (!isSafeRichTextLinkUrl(href)) {
        // Invalid link protocol -> unwrap children as plain text without anchor
        if (!selfClosing) {
          stack.push({ rawTag: openingTag, node: null });
        }
        continue;
      }

      const elementNode: SafeRichTextElementNode = {
        type: "element",
        tag: "a",
        attrs: { href },
        children: [],
      };
      getCurrentChildren().push(elementNode);
      if (!selfClosing) {
        stack.push({ rawTag: openingTag, node: elementNode });
      }
      continue;
    }

    const elementNode: SafeRichTextElementNode = {
      type: "element",
      tag: normalizedTag,
      children: [],
    };
    getCurrentChildren().push(elementNode);
    if (!selfClosing && !VOID_TAGS.has(openingTag)) {
      stack.push({ rawTag: openingTag, node: elementNode });
    }
  }

  if (lastIndex < trimmed.length && skipTagStack.length === 0) {
    const remaining = decodeHtmlEntities(trimmed.slice(lastIndex));
    if (remaining.length > 0) {
      getCurrentChildren().push({ type: "text", text: remaining });
    }
  }

  return rootChildren;
}

function hasMeaningfulContent(nodes: SafeRichTextNode[]): boolean {
  for (const node of nodes) {
    if (node.type === "text" && node.text.trim().length > 0) {
      return true;
    }
    if (node.type === "element") {
      if (node.tag === "img") {
        return true;
      }
      if (hasMeaningfulContent(node.children)) {
        return true;
      }
    }
  }
  return false;
}

function serializeNodes(nodes: SafeRichTextNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text") {
        return escapeHtmlText(node.text);
      }

      if (node.tag === "br") {
        return "<br>";
      }

      if (node.tag === "img") {
        const src = node.attrs?.src;
        if (!src) return "";
        const altAttr = node.attrs?.alt
          ? ` alt="${escapeHtmlAttr(node.attrs.alt)}"`
          : "";
        return `<img src="${escapeHtmlAttr(src)}"${altAttr}>`;
      }

      const inner = serializeNodes(node.children);

      if (node.tag === "a") {
        const href = node.attrs?.href;
        if (!href) return inner;
        return `<a href="${escapeHtmlAttr(href)}" target="_blank" rel="noopener noreferrer nofollow">${inner}</a>`;
      }

      return `<${node.tag}>${inner}</${node.tag}>`;
    })
    .join("");
}

/**
 * Sanitizes rich-text HTML using a strict tag & URL allowlist.
 * Returns empty string `""` if no visible text or valid images remain.
 */
export function sanitizeRichTextHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const nodes = parseSafeRichTextNodes(trimmed);
  if (!hasMeaningfulContent(nodes)) {
    return "";
  }

  return serializeNodes(nodes).trim();
}

/**
 * Prepares a stored description string (either legacy plain text or sanitized HTML)
 * for initialization inside Tiptap without losing line breaks.
 */
export function toEditorInitialHtml(raw: string | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  return sanitizeRichTextHtml(value);
}

const BLOCK_TEXT_TAGS = new Set<SafeRichTextTag>([
  "p",
  "li",
  "blockquote",
  "h3",
  "h4",
  "br",
]);

/**
 * Extracts a clean plain-text preview from a rich-text description
 * (used in Form Builder field cards and when converting textarea -> other types).
 */
export function extractPlainTextFromRichText(raw: string | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return "";

  if (!hasRichTextMarkup(value)) {
    return value;
  }

  const nodes = parseSafeRichTextNodes(value);
  let hasImage = false;
  const parts: string[] = [];

  const visit = (list: SafeRichTextNode[]) => {
    for (const node of list) {
      if (node.type === "text") {
        parts.push(node.text);
      } else if (node.tag === "img") {
        hasImage = true;
      } else {
        if (BLOCK_TEXT_TAGS.has(node.tag) && parts.length > 0) {
          parts.push(" ");
        }
        visit(node.children);
        if (BLOCK_TEXT_TAGS.has(node.tag)) {
          parts.push(" ");
        }
      }
    }
  };

  visit(nodes);

  const normalizedText = parts.join("").replace(/\s+/g, " ").trim();
  if (normalizedText && hasImage) {
    return `${normalizedText} [Hình ảnh]`;
  }
  if (normalizedText) {
    return normalizedText;
  }
  return hasImage ? "[Hình ảnh hướng dẫn]" : "";
}
