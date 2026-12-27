import { StreamLanguage, type StringStream } from "@codemirror/language";
import { Tag } from "@lezer/highlight";

export const tokens = {
  command: Tag.define(),
  key: Tag.define(),
  shellVar: Tag.define(),
  string: Tag.define(),
  number: Tag.define(),
  comment: Tag.define(),
};

const VARIABLE = /^(\$\{[^}]*\}|\$\([^)]*\)|\$[A-Za-z_]\w*|\$[0-9@#?*]|%[A-Za-z_]\w*%)/;

function quoted(stream: StringStream, state: { quote: string }) {
  if (state.quote === '"' && stream.match(VARIABLE)) {
    return "shellVar";
  }

  while (!stream.eol()) {
    const next = stream.next();

    if (next === "\\") {
      stream.next();
    } else if (next === state.quote) {
      state.quote = "";
      break;
    } else if (state.quote === '"' && (stream.peek() === "$" || stream.peek() === "%")) {
      break;
    }
  }

  return "string";
}

export const shell = StreamLanguage.define<{ command: boolean; quote: string }>({
  startState: () => ({ command: true, quote: "" }),

  token(stream, state) {
    if (stream.sol() && !state.quote) {
      state.command = true;
    }

    if (state.quote) {
      return quoted(stream, state);
    }

    if (stream.eatSpace()) {
      return null;
    }

    if (stream.peek() === "#" && (stream.column() === 0 || /\s/.test(stream.string[stream.pos - 1]))) {
      stream.skipToEnd();
      return "comment";
    }

    if (stream.peek() === '"' || stream.peek() === "'") {
      state.quote = stream.next()!;
      state.command = false;
      return quoted(stream, state);
    }

    if (stream.match(VARIABLE)) {
      state.command = false;
      return "shellVar";
    }

    if (stream.match(/^(&&|\|\||[|;&()])/)) {
      state.command = true;
      return null;
    }

    if (stream.match(/^[^\s$%'"|;&()]+/)) {
      const first = state.command;
      state.command = false;
      return first ? "command" : null;
    }

    stream.next();
    return null;
  },

  tokenTable: tokens,
});

export const yaml = StreamLanguage.define<{ key: boolean }>({
  startState: () => ({ key: true }),

  token(stream, state) {
    if (stream.sol()) {
      state.key = true;
    }

    if (stream.eatSpace()) {
      return null;
    }

    if (stream.peek() === "#" && (stream.column() === 0 || /\s/.test(stream.string[stream.pos - 1]))) {
      stream.skipToEnd();
      return "comment";
    }

    if (state.key && stream.match(/^-(\s+|$)/)) {
      return null;
    }

    if (state.key && stream.match(/^[^\s:#'"[\]{}][^:#]*?(?=:(\s|$))/)) {
      state.key = false;
      return "key";
    }

    state.key = false;

    if (stream.match(/^"(\\.|[^"\\])*"?/) || stream.match(/^'[^']*'?/)) {
      return "string";
    }

    if (stream.match(VARIABLE)) {
      return "shellVar";
    }

    if (stream.match(/^\d+(\.\d+)?(?=\s*($|[,\]#]))/)) {
      return "number";
    }

    if (stream.match(/^[:,[\]{}|>]/)) {
      return null;
    }

    if (stream.match(/^[^\s$%,[\]]+/)) {
      return "string";
    }

    stream.next();
    return null;
  },

  tokenTable: tokens,
});
