import { Unsupported } from "./shell";

export type Expression =
  | { kind: "text"; parts: (string | Expression)[] }
  | { kind: "number"; value: number }
  | { kind: "constant"; value: boolean | null }
  | { kind: "name"; name: string }
  | { kind: "member"; target: Expression; name: string }
  | { kind: "call"; target: Expression; args: Argument[] }
  | { kind: "list"; items: Argument[] }
  | { kind: "not"; target: Expression }
  | { kind: "binary"; operator: string; left: Expression; right: Expression }
  | { kind: "choice"; test: Expression; yes: Expression; no: Expression };

export interface Argument {
  name?: string;
  value: Expression;
}

export type Statement =
  | { kind: "call"; name: string; args: Argument[]; block?: Statement[]; broken?: string; line: number }
  | { kind: "assign"; name: string; value: Expression; line: number }
  | { kind: "if"; test: Expression; yes: Statement[]; no: Statement[]; line: number };

export type Call = Extract<Statement, { kind: "call" }>;

export class Unreadable extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

interface Token {
  type: "name" | "number" | "text" | "symbol" | "end";
  text: string;
  parts?: (string | Expression)[];
  line: number;
  first: boolean;
}

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f" };
const LAZY = new Set(["script", "expression", "triggers", "libraries"]);
const WORDS = new Set(["try", "for", "while", "switch", "throw", "new", "import", "class", "assert"]);

function closing(source: string, start: number, line: number) {
  for (let position = start, depth = 1; position < source.length; position++) {
    const letter = source[position];

    if (letter === "'" || letter === '"') {
      const end = source.indexOf(letter, position + 1);

      position = end < 0 ? source.length : end;
    } else if (letter === "{") {
      depth++;
    } else if (letter === "}" && --depth === 0) {
      return position;
    }
  }

  throw new Unreadable("a ${ in a text is not closed", line);
}

function tokenize(source: string, line = 1) {
  const tokens: Token[] = [];
  let position = 0;
  let first = true;

  const push = (type: Token["type"], text: string, parts?: Token["parts"]) => {
    tokens.push({ type, text, parts, line, first });
    first = false;
  };

  const quoted = () => {
    const mark = source[position];
    const triple = source.startsWith(mark.repeat(3), position);
    const end = triple ? mark.repeat(3) : mark;
    const started = line;
    const parts: (string | Expression)[] = [];
    let text = "";

    const flush = () => {
      if (text) {
        parts.push(text);
      }

      text = "";
    };

    position += end.length;

    while (!source.startsWith(end, position)) {
      const letter = source[position];

      if (letter === undefined || (letter === "\n" && !triple)) {
        throw new Unreadable("a text is not closed", started);
      }

      if (letter === "\\") {
        const next = source[position + 1];

        text += next === "\n" ? "" : (ESCAPES[next] ?? next);
        line += next === "\n" ? 1 : 0;
        position += 2;
        continue;
      }

      const simple = mark === '"' && /^\$([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)/.exec(source.slice(position, position + 200));

      if (simple || (mark === '"' && source.startsWith("${", position))) {
        const stop = simple ? position + simple[0].length : closing(source, position + 2, line);
        const inner = simple ? simple[1] : source.slice(position + 2, stop);

        flush();
        parts.push(new Parser(tokenize(inner, line)).whole());
        position = simple ? stop : stop + 1;
        continue;
      }

      line += letter === "\n" ? 1 : 0;
      text += letter;
      position++;
    }

    flush();
    position += end.length;

    tokens.push({ type: "text", text: "", parts, line: started, first });
    first = false;
  };

  while (position < source.length) {
    const rest = source.slice(position, position + 4096);
    const letter = source[position];

    if (letter === "\n") {
      line++;
      position++;
      first = true;
    } else if (/\s/.test(letter)) {
      position++;
    } else if (rest.startsWith("//") || (rest.startsWith("#!") && !position)) {
      const end = source.indexOf("\n", position);

      position = end < 0 ? source.length : end;
    } else if (rest.startsWith("/*")) {
      const end = source.indexOf("*/", position + 2);

      if (end < 0) {
        throw new Unreadable("a comment is not closed", line);
      }

      line += source.slice(position, end).split("\n").length - 1;
      position = end + 2;
    } else if (letter === "'" || letter === '"') {
      quoted();
    } else {
      const name = /^[A-Za-z_]\w*/.exec(rest)?.[0];
      const number = /^\d+(\.\d+)?/.exec(rest)?.[0];
      const symbol = /^(&&|\|\||==|!=|<=|>=|\?:|\?\.|->|[-+*/%<>=!?:.,;@&|~^$\\(){}[\]])/.exec(rest)?.[0];
      const found = name ?? number ?? symbol;

      if (!found) {
        throw new Unreadable(`"${letter}" is not expected`, line);
      }

      push(name ? "name" : number ? "number" : "symbol", found);
      position += found.length;
    }
  }

  tokens.push({ type: "end", text: "", line, first: true });

  return tokens;
}

class Parser {
  private readonly tokens: Token[];
  private position = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private get token() {
    return this.tokens[this.position];
  }

  private is(symbol: string, offset = 0) {
    const token = this.tokens[this.position + offset];

    return token?.type === "symbol" && token.text === symbol;
  }

  private accept(symbol: string) {
    const found = this.is(symbol);

    this.position += found ? 1 : 0;

    return found;
  }

  private expect(symbol: string) {
    if (!this.accept(symbol)) {
      this.fail(`expected "${symbol}"`);
    }
  }

  private fail(message?: string): never {
    const { type, text, line } = this.token;

    throw new Unreadable(message ?? (type === "end" ? "the file ends too early" : `"${text}" is not expected`), line);
  }

  whole() {
    const value = this.expression();

    if (this.token.type !== "end") {
      this.fail();
    }

    return value;
  }

  private statements() {
    const found: Statement[] = [];

    while (!this.is("}")) {
      if (this.token.type === "end") {
        this.fail();
      }

      if (!this.accept(";")) {
        found.push(this.statement());
      }
    }

    return found;
  }

  file() {
    const found: Statement[] = [];

    while (this.token.type !== "end") {
      const { line } = this.token;

      try {
        if (!this.accept(";")) {
          found.push(this.statement());
        }
      } catch (failure) {
        if (!(failure instanceof Unreadable) || !found.some((item) => item.kind === "call" && item.name === "pipeline")) {
          throw failure;
        }

        return [...found, { kind: "call", name: "", args: [], broken: failure.message, line } satisfies Statement];
      }
    }

    return found;
  }

  private block() {
    this.expect("{");

    const found = this.statements();

    this.expect("}");

    return found;
  }

  private lazy(): { block?: Statement[]; broken?: string } {
    const start = this.position;

    try {
      return { block: this.block() };
    } catch (failure) {
      if (!(failure instanceof Unreadable)) {
        throw failure;
      }

      this.position = start;

      for (let depth = 0; ; ) {
        depth += this.is("{") ? 1 : this.is("}") ? -1 : 0;

        if (this.token.type === "end") {
          throw failure;
        }

        this.position++;

        if (!depth) {
          return { broken: `line ${failure.line}: ${failure.message}` };
        }
      }
    }
  }

  private statement(): Statement {
    const { line, type, text } = this.token;

    if (this.is("@")) {
      this.fail("shared libraries are not supported");
    }

    if (type !== "name") {
      if (type === "text") {
        return { kind: "call", name: "", args: [{ value: this.expression() }], line };
      }

      if (this.is("!") || this.is("(") || type === "number") {
        return { kind: "call", name: "", args: [{ value: this.expression() }], line };
      }

      this.fail();
    }

    if (WORDS.has(text)) {
      this.fail(`"${text}" is scripted code, which is not supported`);
    }

    if (text === "return") {
      this.position++;

      return { kind: "call", name: "return", args: this.is("}") || this.token.first ? [] : [{ value: this.expression() }], line };
    }

    if (text === "if" && this.is("(", 1)) {
      this.position += 2;

      const test = this.expression();

      this.expect(")");

      const yes = this.is("{") ? this.block() : [this.statement()];
      const other = this.token.type === "name" && this.token.text === "else";

      this.position += other ? 1 : 0;

      const no = !other ? [] : this.is("{") ? this.block() : [this.statement()];

      return { kind: "if", test, yes, no, line };
    }

    const next = this.tokens[this.position + 1];

    if (next.type === "name" && !next.first && (this.is("=", 2) || (text === "def" && !this.is("(", 2)))) {
      this.position++;

      if (!this.is("=", 1)) {
        this.fail("a variable has no value");
      }
    }

    const start = this.position;
    const path = [this.token.text];

    this.position++;

    while (this.is(".") && this.tokens[this.position + 1].type === "name") {
      path.push(this.tokens[this.position + 1].text);
      this.position += 2;
    }

    const name = path.join(".");

    if (this.accept("=")) {
      return { kind: "assign", name, value: this.expression(), line };
    }

    const operator = /^(==|!=|&&|\|\||\?|\?:|\+|<|>|<=|>=|\[|\?\.)$/.test(this.token.text) && this.token.type === "symbol" && !this.token.first;

    if (operator && !(this.is("[") && path.length === 1)) {
      this.position = start;

      return { kind: "call", name: "", args: [{ value: this.expression() }], line };
    }

    let args: Argument[] = [];

    if (this.is("(") && !this.token.first) {
      this.position++;
      args = this.arguments(")");

      if (this.token.type === "symbol" && /^(\.|==|!=|&&|\|\||\?|\+)$/.test(this.token.text) && !this.token.first) {
        this.position = start;

        return { kind: "call", name: "", args: [{ value: this.expression() }], line };
      }
    } else if (!this.token.first && !this.is("{") && !this.is("}") && !this.is(";")) {
      do {
        args.push(this.argument());
      } while (this.accept(","));
    }

    const body = this.is("{") ? (LAZY.has(name) ? this.lazy() : { block: this.block() }) : {};

    return { kind: "call", name, args, line, ...body };
  }

  private arguments(end: string) {
    const found: Argument[] = [];

    if (this.is(":") && this.is(end, 1)) {
      this.position += 2;

      return found;
    }

    while (!this.accept(end)) {
      found.push(this.argument());

      if (!this.is(end)) {
        this.expect(",");
      }
    }

    return found;
  }

  private argument(): Argument {
    const { type, text, parts } = this.token;

    if ((type === "name" || type === "text" || this.is("$")) && this.is(":", 1)) {
      this.position += 2;

      return { name: type === "text" ? String(parts?.[0] ?? "") : text, value: this.expression() };
    }

    if (this.is("$") && this.is(":", 2)) {
      const name = `$${this.tokens[this.position + 1].text}`;

      this.position += 3;

      return { name, value: this.expression() };
    }

    return { value: this.expression() };
  }

  private expression(): Expression {
    const test = this.binary(["||"], () => this.binary(["&&"], () => this.binary(["==", "!=", "<", ">", "<=", ">="], () => this.binary(["+", "-"], () => this.binary(["*", "/", "%"], () => this.unary())))));

    if (this.accept("?:")) {
      return { kind: "choice", test, yes: test, no: this.expression() };
    }

    if (!this.accept("?")) {
      return test;
    }

    const yes = this.expression();

    this.expect(":");

    return { kind: "choice", test, yes, no: this.expression() };
  }

  private binary(operators: string[], next: () => Expression) {
    let left = next();

    for (let operator = operators.find((item) => this.accept(item)); operator; operator = operators.find((item) => this.accept(item))) {
      left = { kind: "binary", operator, left, right: next() };
    }

    return left;
  }

  private unary(): Expression {
    return this.accept("!") ? { kind: "not", target: this.unary() } : this.postfix();
  }

  private postfix() {
    let target = this.primary();

    for (;;) {
      if (this.is(".") || this.is("?.")) {
        this.position++;

        if (this.token.type !== "name") {
          this.fail();
        }

        target = { kind: "member", target, name: this.token.text };
        this.position++;
      } else if (this.is("(") && !this.token.first) {
        this.position++;
        target = { kind: "call", target, args: this.arguments(")") };
      } else if (target.kind === "name" && this.token.type === "text" && !this.token.first) {
        target = { kind: "call", target, args: [{ value: this.expression() }] };
      } else {
        return target;
      }
    }
  }

  private primary(): Expression {
    const { type, text, parts } = this.token;

    if (this.accept("(")) {
      const inner = this.expression();

      this.expect(")");

      return inner;
    }

    if (this.accept("[")) {
      return { kind: "list", items: this.arguments("]") };
    }

    if (type === "symbol" || type === "end" || (type === "name" && WORDS.has(text))) {
      this.fail(type === "name" ? `"${text}" is scripted code, which is not supported` : undefined);
    }

    this.position++;

    if (type === "text") {
      return { kind: "text", parts: parts! };
    }

    if (type === "number") {
      return { kind: "number", value: Number(text) };
    }

    if (text === "true" || text === "false" || text === "null") {
      return { kind: "constant", value: text === "null" ? null : text === "true" };
    }

    return { kind: "name", name: text };
  }
}

export const parseGroovy = (source: string) => new Parser(tokenize(source.replaceAll("\r\n", "\n"))).file();

export function literal(value: Expression | undefined): string {
  if (!value) {
    return "";
  }

  if (value.kind === "text" && value.parts.every((part) => typeof part === "string")) {
    return value.parts.join("");
  }

  if (value.kind === "number" || value.kind === "constant") {
    return String(value.value ?? "");
  }

  if (value.kind === "name") {
    return value.name;
  }

  throw new Unsupported("a fixed text is needed here");
}
