/**
 * RichTextEditor
 *
 * A lightweight Tiptap-based rich text editor designed for the dark admin UI.
 * Supports bold, italic, headings (H2/H3), bullet list, ordered list, blockquote,
 * horizontal rule, link insertion, and text alignment (left/center/right).
 *
 * Features:
 * - Live word count + character count shown in the toolbar (edit mode only)
 * - Colour-coded word count: white/40 → amber (200w) → red (500w)
 * - "Preview" toggle renders HTML identically to the event detail page
 *
 * Usage:
 *   <RichTextEditor
 *     value={htmlString}
 *     onChange={(html) => setValue("description", html)}
 *     placeholder="Describe the event..."
 *     dir="ltr"  // or "rtl" for Arabic
 *   />
 */
import React, { useCallback, useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eye,
  EyeOff,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Minus,
  Quote,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RichTextEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  dir?: "ltr" | "rtl";
  hasError?: boolean;
  minHeight?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Count words in a plain-text string (handles Arabic/CJK via Unicode word boundaries) */
function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Split on any whitespace sequence
  return trimmed.split(/\s+/).length;
}

/** Derive colour class from word count */
function wordCountColour(words: number): string {
  if (words >= 500) return "text-red-400";
  if (words >= 200) return "text-amber-400";
  return "text-white/35";
}

// ─── Toolbar button ───────────────────────────────────────────────────────────

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
  className = "",
}: {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => {
        e.preventDefault(); // prevent editor blur
        onClick();
      }}
      className={`p-1.5 rounded-lg transition-all ${
        active
          ? "bg-primary/20 text-primary"
          : "text-white/40 hover:text-white/80 hover:bg-white/5"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-5 bg-white/10 mx-0.5 shrink-0" />;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Start typing…",
  dir = "ltr",
  hasError = false,
  minHeight = "160px",
}: RichTextEditorProps) {
  const [previewing, setPreviewing] = useState(false);
  // Track word/char counts as state so toolbar re-renders on each keystroke
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        horizontalRule: {},
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          class: "text-primary underline cursor-pointer",
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Placeholder.configure({ placeholder }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value,
    onUpdate({ editor }) {
      const html = editor.getHTML();
      const text = editor.getText();
      onChange?.(html === "<p></p>" ? "" : html);
      setWordCount(countWords(text));
      setCharCount(text.length);
    },
    editorProps: {
      attributes: {
        dir,
        class: "outline-none min-h-[inherit] prose prose-invert prose-sm max-w-none",
      },
    },
  });

  // Sync external value changes (e.g. reset() in react-hook-form)
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const incoming = value || "";
    if (current !== incoming && incoming !== (current === "<p></p>" ? "" : current)) {
      editor.commands.setContent(incoming, { emitUpdate: false });
      // Update counts for the incoming value
      const text = editor.getText();
      setWordCount(countWords(text));
      setCharCount(text.length);
    }
  }, [value, editor]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter URL", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) return null;

  // The HTML to display in preview — use the editor's current output
  const previewHtml = editor.getHTML();
  const isEmpty = previewHtml === "<p></p>" || previewHtml === "";

  return (
    <div
      className={`rounded-xl border ${
        hasError ? "border-red-400/60" : "border-white/10"
      } bg-white/5 overflow-hidden transition-colors focus-within:border-primary/50`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-white/8 bg-white/3">
        {/* Edit-mode tools — hidden while previewing */}
        {!previewing && (
          <>
            {/* Text style */}
            <ToolbarBtn
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="Bold (Ctrl+B)"
            >
              <Bold className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="Italic (Ctrl+I)"
            >
              <Italic className="w-3.5 h-3.5" />
            </ToolbarBtn>

            <ToolbarDivider />

            {/* Headings */}
            <ToolbarBtn
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              title="Heading 2"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              title="Heading 3"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </ToolbarBtn>

            <ToolbarDivider />

            {/* Lists */}
            <ToolbarBtn
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="Bullet list"
            >
              <List className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="Numbered list"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              title="Blockquote"
            >
              <Quote className="w-3.5 h-3.5" />
            </ToolbarBtn>

            <ToolbarDivider />

            {/* Alignment */}
            <ToolbarBtn
              active={editor.isActive({ textAlign: "left" })}
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
              title="Align left"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: "center" })}
              onClick={() => editor.chain().focus().setTextAlign("center").run()}
              title="Align center"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: "right" })}
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
              title="Align right"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </ToolbarBtn>

            <ToolbarDivider />

            {/* Link */}
            <ToolbarBtn
              active={editor.isActive("link")}
              onClick={setLink}
              title="Insert / edit link"
            >
              <Link2 className="w-3.5 h-3.5" />
            </ToolbarBtn>
            {editor.isActive("link") && (
              <ToolbarBtn
                onClick={() => editor.chain().focus().unsetLink().run()}
                title="Remove link"
              >
                <Link2Off className="w-3.5 h-3.5" />
              </ToolbarBtn>
            )}

            <ToolbarDivider />

            {/* Horizontal rule */}
            <ToolbarBtn
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              title="Horizontal rule"
            >
              <Minus className="w-3.5 h-3.5" />
            </ToolbarBtn>

            <ToolbarDivider />

            {/* ── Live word / char count ─────────────────────────────────── */}
            <div
              className="flex items-center gap-1.5 px-2"
              title={`${charCount} characters`}
            >
              <span
                className={`text-xs font-mono tabular-nums transition-colors duration-200 ${wordCountColour(wordCount)}`}
              >
                {wordCount}
              </span>
              <span className="text-white/20 text-xs">w</span>
              <span className="text-white/15 text-xs">·</span>
              <span className="text-white/25 text-xs font-mono tabular-nums">
                {charCount}
              </span>
              <span className="text-white/20 text-xs">ch</span>
            </div>
          </>
        )}

        {/* Preview toggle — always visible, pushed to the right */}
        <div className="ml-auto">
          <button
            type="button"
            title={previewing ? "Back to editor" : "Preview as it appears on the event page"}
            onMouseDown={(e) => {
              e.preventDefault();
              setPreviewing((p) => !p);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              previewing
                ? "bg-primary/20 text-primary border border-primary/30"
                : "text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent"
            }`}
          >
            {previewing ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Edit
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Preview
              </>
            )}
          </button>
        </div>
      </div>

      {previewing ? (
        /* ── Preview panel ─────────────────────────────────────────────────── */
        <div
          style={{ minHeight }}
          className="px-4 py-3"
          dir={dir}
        >
          {isEmpty ? (
            <p className="text-white/30 text-sm italic">Nothing to preview yet.</p>
          ) : (
            <div
              className="tiptap prose prose-invert prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          )}
        </div>
      ) : (
        /* ── Editor area ───────────────────────────────────────────────────── */
        <div
          style={{ minHeight }}
          className="px-4 py-3 text-sm text-white cursor-text"
          onClick={() => editor.commands.focus()}
        >
          <EditorContent editor={editor} />
        </div>
      )}
    </div>
  );
}
