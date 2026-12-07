"use client";

import { Fragment, type ReactNode } from "react";
import {
  isSafeRichTextImageUrl,
  isSafeRichTextLinkUrl,
  parseSafeRichTextNodes,
  type SafeRichTextNode,
} from "@/lib/rich-text";
import { cn } from "@/lib/utils";

interface RichTextContentProps {
  id?: string;
  content: string;
  className?: string;
}

function renderNode(node: SafeRichTextNode, key: string): ReactNode {
  if (node.type === "text") {
    return <Fragment key={key}>{node.text}</Fragment>;
  }

  const children = node.children.map((child, idx) =>
    renderNode(child, `${key}-${idx}`),
  );

  switch (node.tag) {
    case "p":
      return <p key={key}>{children}</p>;
    case "br":
      return <br key={key} />;
    case "strong":
      return <strong key={key}>{children}</strong>;
    case "em":
      return <em key={key}>{children}</em>;
    case "u":
      return <u key={key}>{children}</u>;
    case "s":
      return <s key={key}>{children}</s>;
    case "ul":
      return <ul key={key}>{children}</ul>;
    case "ol":
      return <ol key={key}>{children}</ol>;
    case "li":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "h3":
      return <h3 key={key}>{children}</h3>;
    case "h4":
      return <h4 key={key}>{children}</h4>;
    case "a": {
      const href = node.attrs?.href;
      if (!href || !isSafeRichTextLinkUrl(href)) {
        return <Fragment key={key}>{children}</Fragment>;
      }
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {children}
        </a>
      );
    }
    case "img": {
      const src = node.attrs?.src;
      if (!src || !isSafeRichTextImageUrl(src)) {
        return null;
      }
      const alt = node.attrs?.alt ?? "Ảnh hướng dẫn";
      return (
        // Admin-supplied external http(s) URLs cannot be statically listed in next.config remotePatterns
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      );
    }
  }
}

/**
 * Renders sanitized rich-text descriptions purely as React JSX elements
 * (zero `dangerouslySetInnerHTML`, strict tag & URL allowlist).
 */
export function RichTextContent({
  id,
  content,
  className,
}: RichTextContentProps) {
  const nodes = parseSafeRichTextNodes(content);
  if (nodes.length === 0) return null;

  return (
    <div id={id} className={cn("wave-richtext", className)}>
      {nodes.map((node, index) => renderNode(node, `rt-${index}`))}
    </div>
  );
}

