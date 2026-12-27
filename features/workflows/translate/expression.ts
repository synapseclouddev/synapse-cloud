import { concat, Dynamic, string, Unsupported, word, type Json, type Value } from "./shell";

export class Lookup {
  readonly get: (key: string) => Value | Lookup;

  constructor(get: (key: string) => Value | Lookup) {
    this.get = get;
  }
}

export type Contexts = Record<string, Value | Lookup | { [key: string]: Value | Lookup }>;
export type Functions = Record<string, () => Value>;

type Node =
  | { kind: "value"; value: Json }
  | { kind: "name"; name: string }
  | { kind: "index"; target: Node; key: Node }
  | { kind: "star"; target: Node }
  | { kind: "call"; name: string; args: Node[] }
  | { kind: "not"; target: Node }
  | { kind: "binary"; operator: string; left: Node; right: Node };

const TOKEN = /\s*(?:('(?:[^']|'')*')|(-?0x[\da-f]+|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?)|([a-z_][\w-]*)|(&&|\|\||==|!=|<=|>=|[<>!()[\].,*]))/iy;

function parse(text: string): Node {
  const tokens: { type: "string" | "number" | "name" | "symbol"; text: string }[] = [];

  TOKEN.lastIndex = 0;

  while (text.slice(TOKEN.lastIndex).trim()) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(text);

    if (!match) {
      throw new Unsupported(`cannot read the expression "${text.trim()}" at "${text.slice(start).trim()}"`);
    }

    const type = match[1] !== undefined ? "string" : match[2] !== undefined ? "number" : match[3] !== undefined ? "name" : "symbol";

    tokens.push({ type, text: match[0].trim() });
  }

  let position = 0;

  const peek = (symbol: string) => tokens[position]?.type === "symbol" && tokens[position].text === symbol;

  const accept = (symbol: string) => {
    const found = peek(symbol);

    position += found ? 1 : 0;

    return found;
  };

  const expect = (symbol: string) => {
    if (!accept(symbol)) {
      throw new Unsupported(`the expression "${text.trim()}" lacks "${symbol}"`);
    }
  };

  const binary = (operators: string[], next: () => Node) => () => {
    let left = next();

    for (let operator = operators.find(accept); operator; operator = operators.find(accept)) {
      left = { kind: "binary", operator, left, right: next() };
    }

    return left;
  };

  const primary = (): Node => {
    if (accept("(")) {
      const inner = or();

      expect(")");

      return inner;
    }

    const token = tokens[position++];

    if (!token || token.type === "symbol") {
      throw new Unsupported(`cannot read the expression "${text.trim()}"`);
    }

    if (token.type === "string") {
      return { kind: "value", value: token.text.slice(1, -1).replaceAll("''", "'") };
    }

    if (token.type === "number") {
      return { kind: "value", value: Number(token.text) };
    }

    const name = token.text.toLowerCase();

    if (name === "true" || name === "false" || name === "null") {
      return { kind: "value", value: name === "null" ? null : name === "true" };
    }

    if (!accept("(")) {
      return { kind: "name", name: token.text };
    }

    const args: Node[] = [];

    while (!accept(")")) {
      args.push(or());

      if (!peek(")")) {
        expect(",");
      }
    }

    return { kind: "call", name, args };
  };

  const postfix = (): Node => {
    let target = primary();

    while (peek(".") || peek("[")) {
      const dot = accept(".");

      if (!dot) {
        expect("[");
      }

      if (accept("*")) {
        target = { kind: "star", target };
      } else if (dot) {
        const token = tokens[position++];

        if (token?.type !== "name") {
          throw new Unsupported(`cannot read the expression "${text.trim()}"`);
        }

        target = { kind: "index", target, key: { kind: "value", value: token.text } };
      } else {
        target = { kind: "index", target, key: or() };
      }

      if (!dot) {
        expect("]");
      }
    }

    return target;
  };

  const unary = (): Node => (accept("!") ? { kind: "not", target: unary() } : postfix());
  const relation = binary(["<=", ">=", "<", ">"], unary);
  const equality = binary(["==", "!="], relation);
  const and = binary(["&&"], equality);
  const or = binary(["||"], and);
  const tree = or();

  if (position < tokens.length) {
    throw new Unsupported(`cannot read the expression "${text.trim()}"`);
  }

  return tree;
}

export const truthy = (value: Json) => !(value === null || value === false || value === 0 || value === "" || Number.isNaN(value));

export const condition = (value: Value) => (value instanceof Dynamic ? value.test : truthy(value) ? "true" : "false");

const number = (value: Json) => {
  if (value === null || value === "") {
    return 0;
  }

  return typeof value === "object" ? NaN : Number(value);
};

function same(left: Json, right: Json) {
  if (typeof left === "string" && typeof right === "string") {
    return left.toLowerCase() === right.toLowerCase();
  }

  if (typeof left === typeof right && left !== null && right !== null) {
    return left === right;
  }

  return left === right || number(left) === number(right);
}

function compare(operator: string, left: Json, right: Json) {
  if (operator === "==" || operator === "!=") {
    return same(left, right) === (operator === "==");
  }

  const text = typeof left === "string" && typeof right === "string";
  const [a, b] = text ? [left.toLowerCase(), right.toLowerCase()] : [number(left), number(right)];

  return operator === "<" ? a < b : operator === ">" ? a > b : operator === "<=" ? a <= b : a >= b;
}

export const flag = (test: string) => new Dynamic(`"$(if ${test}; then echo true; else echo false; fi)"`, test);

function known(value: Value | Lookup, use: string): Json {
  if (value instanceof Lookup || value instanceof Dynamic) {
    throw new Unsupported(`${use} needs a value that is known only while the job runs`);
  }

  if (Array.isArray(value)) {
    return value.map((item) => known(item, use));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, known(item, use)]));
  }

  return value;
}

function plain(value: Value | Lookup): Value {
  if (value instanceof Lookup) {
    throw new Unsupported("a whole context cannot be used as a value");
  }

  return value;
}

function property(target: Value | Lookup, key: Value | Lookup): Value | Lookup {
  const name = known(key, "an index");

  if (target instanceof Lookup) {
    return target.get(string(name));
  }

  if (target instanceof Dynamic) {
    throw new Unsupported("a field of a value that is known only while the job runs");
  }

  if (Array.isArray(target)) {
    return target[number(name)] ?? null;
  }

  if (target && typeof target === "object") {
    const found = Object.keys(target).find((item) => item.toLowerCase() === string(name).toLowerCase());

    return found === undefined ? null : target[found];
  }

  return null;
}

const filtered = (node: Node): boolean => node.kind === "star" || (node.kind === "index" && filtered(node.target));

const spread = (value: Json): Json[] => (value && typeof value === "object" ? Object.values(value) : []);

function call(name: string, args: Value[], functions: Functions): Value {
  if (functions[name]) {
    return functions[name]();
  }

  if (name === "contains" || name === "startswith" || name === "endswith") {
    const [text, part] = args;

    if (text instanceof Dynamic || part instanceof Dynamic) {
      if (text && typeof text === "object" && !(text instanceof Dynamic)) {
        const items = Array.isArray(text) ? text : [];

        return flag(`{ ${items.map((item) => `sy_same ${word(item)} ${word(part)}`).join(" || ") || "false"}; }`);
      }

      return flag(`sy_match ${name} ${word(text)} ${word(part)}`);
    }

    if (Array.isArray(text)) {
      return name === "contains" && text.some((item) => same(item, part));
    }

    const [a, b] = [string(text).toLowerCase(), string(part).toLowerCase()];

    return name === "contains" ? a.includes(b) : name === "startswith" ? a.startsWith(b) : a.endsWith(b);
  }

  if (name === "format") {
    const pieces = string(known(args[0], "format")).split(/(\{\{|\}\}|\{\d+\})/);

    return concat(pieces.map((piece) => (piece === "{{" ? "{" : piece === "}}" ? "}" : /^\{\d+\}$/.test(piece) ? (args[Number(piece.slice(1, -1)) + 1] ?? "") : piece)));
  }

  if (name === "join") {
    const items = known(args[0], "join");

    return Array.isArray(items) ? items.map(string).join(args.length > 1 ? string(known(args[1], "join")) : ",") : string(items);
  }

  if (name === "tojson") {
    return JSON.stringify(known(args[0], "toJSON"), null, 2);
  }

  if (name === "fromjson") {
    const text = string(known(args[0], "fromJSON"));

    try {
      return JSON.parse(text) as Json;
    } catch {
      throw new Unsupported(`fromJSON cannot read "${text.slice(0, 60)}"`);
    }
  }

  if (name === "hashfiles") {
    const patterns = args.map((arg) => string(known(arg, "hashFiles")).replaceAll("**/", "*").replaceAll("**", "*"));

    return new Dynamic(`"$(sy_hash ${patterns.map(word).join(" ")})"`);
  }

  throw new Unsupported(`the function ${name}() is not supported`);
}

function run(node: Node, contexts: Contexts, functions: Functions): Value | Lookup {
  const evaluate = (inner: Node) => run(inner, contexts, functions);

  switch (node.kind) {
    case "value":
      return node.value;

    case "name": {
      const found = Object.keys(contexts).find((name) => name.toLowerCase() === node.name.toLowerCase());

      if (!found) {
        throw new Unsupported(`"${node.name}" is not available here`);
      }

      return contexts[found] as Value | Lookup;
    }

    case "index": {
      const [target, key] = [evaluate(node.target), evaluate(node.key)];

      if (!filtered(node.target)) {
        return property(target, key);
      }

      return spread(known(target, "a filter"))
        .map((item) => known(property(item, key), "a filter"))
        .filter((item) => item !== null);
    }

    case "star": {
      const items = known(evaluate(node.target), "a filter");

      return filtered(node.target) ? spread(items).flatMap(spread) : spread(items);
    }

    case "call":
      return call(
        node.name,
        node.args.map((arg) => plain(evaluate(arg))),
        functions,
      );

    case "not": {
      const target = plain(evaluate(node.target));

      return target instanceof Dynamic ? flag(`{ ! ${target.test}; }`) : !truthy(target);
    }
  }

  const left = plain(evaluate(node.left));

  if (node.operator === "&&" || node.operator === "||") {
    const and = node.operator === "&&";

    if (!(left instanceof Dynamic)) {
      return truthy(left) === and ? evaluate(node.right) : left;
    }

    const right = plain(evaluate(node.right));
    const [yes, no] = and ? [word(right), left.word] : [left.word, word(right)];

    return new Dynamic(`"$(if ${left.test}; then printf %s ${yes}; else printf %s ${no}; fi)"`, `{ ${left.test} ${node.operator} ${condition(right)}; }`);
  }

  const right = plain(evaluate(node.right));

  if (!(left instanceof Dynamic) && !(right instanceof Dynamic)) {
    return compare(node.operator, left, right);
  }

  const constant = left instanceof Dynamic ? right : left;

  if ((node.operator !== "==" && node.operator !== "!=") || !(constant instanceof Dynamic || typeof constant === "string" || constant === null)) {
    throw new Unsupported("a comparison with a number of a value that is known only while the job runs");
  }

  const test = `sy_same ${word(left)} ${word(right)}`;

  return flag(node.operator === "==" ? test : `{ ! ${test}; }`);
}

export const evaluate = (text: string, contexts: Contexts, functions: Functions = {}): Value => plain(run(parse(text), contexts, functions));

const TEMPLATE = /\$\{\{((?:'(?:[^']|'')*'|[^'])*?)\}\}/g;

export function template(text: string, contexts: Contexts, functions: Functions = {}): Value {
  const parts: Value[] = [];
  let end = 0;

  for (const match of text.matchAll(TEMPLATE)) {
    if (match.index > end) {
      parts.push(text.slice(end, match.index));
    }

    parts.push(evaluate(match[1], contexts, functions));
    end = match.index + match[0].length;
  }

  if (parts.length === 1 && end === text.length) {
    return parts[0];
  }

  return concat([...parts, text.slice(end)]);
}

export const unwrap = (text: string) => /^\s*\$\{\{((?:'(?:[^']|'')*'|[^'])*?)\}\}\s*$/.exec(text)?.[1] ?? text;
