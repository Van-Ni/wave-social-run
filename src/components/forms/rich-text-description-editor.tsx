"use client";

import { useEffect, useRef, useState } from "react";
import TiptapImage from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_FIELD_DESCRIPTION_LENGTH } from "@/lib/form-schema";
import {
  isSafeRichTextImageUrl,
  isSafeRichTextLinkUrl,
  sanitizeRichTextHtml,
  toEditorInitialHtml,
} from "@/lib/rich-text";
import { cn } from "@/lib/utils";

interface RichTextDescriptionEditorProps {
  id: string;
  value: string;
  placeholder?: string;
  onChange: (nextHtml: string) => void;
}

type ActivePopover = "link" | "image" | null;

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => {
        // Keep editor selection intact when clicking toolbar buttons
        event.preventDefault();
      }}
      onClick={onClick}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-md text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
        active
          ? "bg-primary/12 text-primary ring-1 ring-primary/25"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Tiptap WYSIWYG rich-text editor for form field descriptions.
 * Supports bold, italic, underline, strike, heading, lists, quote, links, and
 * image insertion via validated http(s) / `/images/...` URLs (no file upload / base64).
 */
export function RichTextDescriptionEditor({
  id,
  value,
  placeholder = "Nhập hướng dẫn chi tiết, định dạng chữ, chèn liên kết hoặc link ảnh minh họa...",
  onChange,
}: RichTextDescriptionEditorProps) {
  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);

  const initialHtml = toEditorInitialHtml(value);
  const lastEmittedRef = useRef<string>(initialHtml);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            target: "_blank",
            rel: "noopener noreferrer nofollow",
          },
          validate: (href) => isSafeRichTextLinkUrl(href),
        },
      }),
      TiptapImage.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          loading: "lazy",
        },
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Mô tả hướng dẫn chi tiết",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const sanitized = sanitizeRichTextHtml(currentEditor.getHTML());
      lastEmittedRef.current = sanitized;
      onChange(sanitized);
    },
  });

  const editorState = useEditorState({
    editor,
    selector: (ctx) => {
      const ed = ctx.editor;
      if (!ed) {
        return {
          isBold: false,
          isItalic: false,
          isUnderline: false,
          isStrike: false,
          isHeading: false,
          isBulletList: false,
          isOrderedList: false,
          isBlockquote: false,
          isLink: false,
          canUndo: false,
          canRedo: false,
          isEmpty: true,
        };
      }
      return {
        isBold: ed.isActive("bold"),
        isItalic: ed.isActive("italic"),
        isUnderline: ed.isActive("underline"),
        isStrike: ed.isActive("strike"),
        isHeading: ed.isActive("heading", { level: 3 }),
        isBulletList: ed.isActive("bulletList"),
        isOrderedList: ed.isActive("orderedList"),
        isBlockquote: ed.isActive("blockquote"),
        isLink: ed.isActive("link"),
        canUndo: ed.can().undo(),
        canRedo: ed.can().redo(),
        isEmpty: ed.isEmpty,
      };
    },
  });

  // Sync external updates (e.g. clicking "Hoàn tác" in FormBuilder) without interrupting typing
  useEffect(() => {
    if (!editor) return;
    const normalizedIncoming = toEditorInitialHtml(value);
    if (normalizedIncoming === lastEmittedRef.current) return;

    const currentSanitized = sanitizeRichTextHtml(editor.getHTML());
    if (normalizedIncoming === currentSanitized) {
      lastEmittedRef.current = normalizedIncoming;
      return;
    }

    lastEmittedRef.current = normalizedIncoming;
    editor.commands.setContent(normalizedIncoming, { emitUpdate: false });
  }, [editor, value]);

  function openLinkPopover() {
    if (!editor) return;
    if (activePopover === "link") {
      setActivePopover(null);
      return;
    }
    const existingHref =
      typeof editor.getAttributes("link").href === "string"
        ? (editor.getAttributes("link").href as string)
        : "";
    setLinkUrl(existingHref);
    setLinkError(null);
    setActivePopover("link");
  }

  function openImagePopover() {
    if (activePopover === "image") {
      setActivePopover(null);
      return;
    }
    setImageUrl("");
    setImageAlt("");
    setImageError(null);
    setActivePopover("image");
  }

  function handleApplyLink() {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setActivePopover(null);
      setLinkError(null);
      return;
    }

    const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
    const normalizedUrl = hasExplicitScheme ? trimmed : `https://${trimmed}`;

    if (!isSafeRichTextLinkUrl(normalizedUrl)) {
      setLinkError("Vui lòng nhập đường dẫn bắt đầu bằng http://, https:// hoặc mailto:.");
      return;
    }

    const { empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: trimmed,
          marks: [{ type: "link", attrs: { href: normalizedUrl } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalizedUrl })
        .run();
    }

    setActivePopover(null);
    setLinkUrl("");
    setLinkError(null);
  }

  function handleRemoveLink() {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setActivePopover(null);
    setLinkUrl("");
    setLinkError(null);
  }

  function handleInsertImage() {
    if (!editor) return;
    const trimmedUrl = imageUrl.trim();
    if (!isSafeRichTextImageUrl(trimmedUrl)) {
      setImageError(
        "Link ảnh phải bắt đầu bằng https://, http:// hoặc /images/... (không hỗ trợ ảnh base64).",
      );
      return;
    }

    editor
      .chain()
      .focus()
      .setImage({
        src: trimmedUrl,
        alt: imageAlt.trim().slice(0, 200) || "Ảnh hướng dẫn",
      })
      .run();

    setActivePopover(null);
    setImageUrl("");
    setImageAlt("");
    setImageError(null);
  }

  const sanitizedLength = sanitizeRichTextHtml(value).length;
  const isOverLimit = sanitizedLength > MAX_FIELD_DESCRIPTION_LENGTH;
  const isEmpty =
    (editorState?.isEmpty ?? true) && !value.includes("<img");

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-background transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25",
        isOverLimit ? "border-destructive" : "border-input",
      )}
    >
      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Thanh công cụ định dạng mô tả"
        className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/35 px-2 py-1.5"
      >
        <ToolbarButton
          label="In đậm (Ctrl+B)"
          active={Boolean(editorState?.isBold)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="In nghiêng (Ctrl+I)"
          active={Boolean(editorState?.isItalic)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Gạch chân (Ctrl+U)"
          active={Boolean(editorState?.isUnderline)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Gạch ngang"
          active={Boolean(editorState?.isStrike)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />

        <ToolbarButton
          label="Tiêu đề nhỏ"
          active={Boolean(editorState?.isHeading)}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Danh sách chấm đầu dòng"
          active={Boolean(editorState?.isBulletList)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Danh sách đánh số"
          active={Boolean(editorState?.isOrderedList)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Trích dẫn / Lưu ý"
          active={Boolean(editorState?.isBlockquote)}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />

        <ToolbarButton
          label="Chèn / sửa liên kết"
          active={Boolean(editorState?.isLink) || activePopover === "link"}
          disabled={!editor}
          onClick={openLinkPopover}
        >
          <Link2 className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Chèn ảnh bằng link URL"
          active={activePopover === "image"}
          disabled={!editor}
          onClick={openImagePopover}
        >
          <ImagePlus className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />

        <ToolbarButton
          label="Xóa định dạng"
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Hoàn tác (Ctrl+Z)"
          disabled={!editorState?.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="size-3.5" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Làm lại (Ctrl+Y)"
          disabled={!editorState?.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="size-3.5" aria-hidden="true" />
        </ToolbarButton>
      </div>

      {/* Inline Link Input Drawer */}
      {activePopover === "link" ? (
        <div className="space-y-2 border-b border-border bg-[var(--wave-tide-soft)]/50 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-foreground">
              Chèn đường dẫn liên kết
            </p>
            <button
              type="button"
              aria-label="Đóng khung chèn link"
              onClick={() => setActivePopover(null)}
              className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value);
                if (linkError) setLinkError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleApplyLink();
                } else if (event.key === "Escape") {
                  setActivePopover(null);
                }
              }}
              placeholder="https://example.com/thong-tin-buoi-chay"
              className="h-8 bg-background text-xs"
              autoFocus
            />
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={handleApplyLink}
              >
                Áp dụng
              </Button>
              {editorState?.isLink ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 px-2 text-xs"
                  onClick={handleRemoveLink}
                  title="Gỡ liên kết"
                >
                  <Unlink className="size-3.5" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </div>
          {linkError ? (
            <p className="text-[11px] font-medium text-destructive">
              {linkError}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Inline Image URL Drawer */}
      {activePopover === "image" ? (
        <div className="space-y-2 border-b border-border bg-[var(--wave-tide-soft)]/50 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-foreground">
              Chèn hình ảnh từ URL (http / https)
            </p>
            <button
              type="button"
              aria-label="Đóng khung chèn ảnh"
              onClick={() => setActivePopover(null)}
              className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            <Input
              type="url"
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value);
                if (imageError) setImageError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleInsertImage();
                } else if (event.key === "Escape") {
                  setActivePopover(null);
                }
              }}
              placeholder="https://.../ban-do-cung-duong.jpg hoặc /images/..."
              className="h-8 bg-background text-xs"
              autoFocus
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="text"
                value={imageAlt}
                maxLength={200}
                onChange={(event) => setImageAlt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleInsertImage();
                  } else if (event.key === "Escape") {
                    setActivePopover(null);
                  }
                }}
                placeholder="Mô tả ảnh tùy chọn (VD: Bản đồ cung đường 5KM)"
                className="h-8 bg-background text-xs"
              />
              <Button
                type="button"
                size="sm"
                className="h-8 shrink-0 px-3 text-xs"
                onClick={handleInsertImage}
              >
                Chèn ảnh
              </Button>
            </div>
          </div>
          {imageError ? (
            <p className="text-[11px] font-medium text-destructive">
              {imageError}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Editable Rich-Text Canvas */}
      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            editor?.commands.focus();
          }
        }}
        className="relative cursor-text px-3 py-2.5 text-xs text-foreground"
      >
        {isEmpty ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2.5 right-3 select-none text-xs leading-relaxed text-muted-foreground/75"
          >
            {placeholder}
          </span>
        ) : null}
        <EditorContent editor={editor} className="wave-richtext" />
      </div>

      {/* Footer Info & Character Counter */}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span>Hỗ trợ in đậm, nghiêng, danh sách, link &amp; link ảnh.</span>
        <span
          className={cn(
            "font-mono-tabular shrink-0",
            isOverLimit && "font-semibold text-destructive",
          )}
        >
          {sanitizedLength}/{MAX_FIELD_DESCRIPTION_LENGTH}
        </span>
      </div>
    </div>
  );
}
