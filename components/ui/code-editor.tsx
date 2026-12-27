"use client";

import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { highlightSelectionMatches, search, searchKeymap } from "@codemirror/search";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as placeholderText,
} from "@codemirror/view";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";
import { useEffect, useRef } from "react";

import { shell, tokens, yaml } from "./code-languages";

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: "shell" | "yaml";
  label: string;
  placeholder?: string;
  errorLine?: number;
}

const highlight = HighlightStyle.define([
  { tag: [tokens.command, tokens.key], color: "#60a5fa" },
  { tag: tokens.shellVar, color: "#c4a5ff" },
  { tag: tokens.string, color: "#86efac" },
  { tag: tokens.number, color: "#fdba74" },
  { tag: tokens.comment, color: "#7c7c84" },
]);

const theme = EditorView.theme(
  {
    "&": { height: "100%", backgroundColor: "#0a0a0c", color: "#f4f4f5", fontSize: "13px" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "24px" },
    ".cm-content": { padding: "10px 0", caretColor: "#f4f4f5" },
    ".cm-line": { padding: "0 16px" },
    ".cm-gutters": { backgroundColor: "#101012", color: "#6b6b73", border: "none", borderRight: "1px solid var(--border-subtle)" },
    ".cm-lineNumbers .cm-gutterElement": { minWidth: "44px", padding: "0 12px 0 8px" },
    ".cm-activeLine": { backgroundColor: "rgba(255,255,255,0.035)" },
    ".cm-activeLineGutter": { backgroundColor: "rgba(255,255,255,0.05)", color: "#a1a1aa" },
    ".cm-cursor": { borderLeftColor: "#f4f4f5" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "rgba(96,165,250,0.25)" },
    ".cm-errorLine": { backgroundColor: "rgba(248,113,113,0.14)" },
    ".cm-placeholder": { color: "#6b6b73" },
    ".cm-panels": { backgroundColor: "#141416", color: "#f4f4f5", borderColor: "var(--border)" },
    ".cm-searchMatch": { backgroundColor: "rgba(251,191,36,0.25)" },
    ".cm-textfield": { backgroundColor: "#0d0d0e", border: "1px solid var(--border)", borderRadius: "6px" },
    ".cm-button": { backgroundImage: "none", backgroundColor: "#19191b", border: "1px solid var(--border)", borderRadius: "6px" },
  },
  { dark: true },
);

const setErrorLine = StateEffect.define<number | undefined>();

const errorLines = StateField.define<DecorationSet>({
  create: () => Decoration.none,

  update(current, transaction) {
    let next = current.map(transaction.changes);

    for (const effect of transaction.effects) {
      if (!effect.is(setErrorLine)) {
        continue;
      }

      const line = effect.value;
      const valid = line !== undefined && line >= 1 && line <= transaction.state.doc.lines;

      next = valid ? Decoration.set([Decoration.line({ class: "cm-errorLine" }).range(transaction.state.doc.line(line).from)]) : Decoration.none;
    }

    return next;
  },

  provide: (field) => EditorView.decorations.from(field),
});

function nestedNewline(view: EditorView) {
  const { from, to } = view.state.selection.main;
  const before = view.state.doc.lineAt(from).text.slice(0, from - view.state.doc.lineAt(from).from);
  const indent = /^\s*/.exec(before)![0] + (/:\s*$/.test(before) ? "  " : "");

  view.dispatch({ changes: { from, to, insert: `\n${indent}` }, selection: { anchor: from + indent.length + 1 }, scrollIntoView: true });

  return true;
}

export default function CodeEditor({ value, onChange, language, label, placeholder, errorLine }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useRef(onChange);

  change.current = onChange;

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          history(),
          drawSelection(),
          search({ top: true }),
          highlightSelectionMatches(),
          indentationMarkers({ colors: { dark: "#222226", activeDark: "#35353a" } }),
          indentUnit.of("  "),
          language === "yaml" ? [yaml, keymap.of([{ key: "Enter", run: nestedNewline }])] : shell,
          keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
          syntaxHighlighting(highlight),
          theme,
          errorLines,
          placeholder ? placeholderText(placeholder) : [],
          EditorView.contentAttributes.of({ "aria-label": label }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              change.current(update.state.doc.toString());
            }
          }),
        ],
      }),
    });

    view.current = editor;

    return () => editor.destroy();
  }, [language, label, placeholder]);

  useEffect(() => {
    const editor = view.current;

    if (editor && value !== editor.state.doc.toString()) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: setErrorLine.of(errorLine) });
  }, [errorLine, value]);

  return <div ref={host} className="h-full min-h-0 min-w-0" />;
}
