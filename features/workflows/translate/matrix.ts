import { string, Unsupported, type Json } from "./shell";

type Row = Record<string, Json>;

const isRow = (value: Json): value is Row => !!value && typeof value === "object" && !Array.isArray(value);

const equal = (a: Json, b: Json) =>
  JSON.stringify(a) === JSON.stringify(b) || ((a === null || typeof a !== "object") && (b === null || typeof b !== "object") && string(a) === string(b));

const fits = (value: Json, part: Json): boolean =>
  isRow(part) ? isRow(value) && Object.entries(part).every(([name, item]) => name in value && fits(value[name], item)) : equal(value, part);

export function matrices(value: Json): Row[] {
  if (!isRow(value)) {
    throw new Unsupported("the matrix is not a list of values");
  }

  const { include, exclude, ...axes } = value;
  let rows: Row[] = Object.keys(axes).length ? [{}] : [];

  for (const [name, items] of Object.entries(axes)) {
    if (!Array.isArray(items)) {
      throw new Unsupported(`the matrix axis "${name}" is not a list`);
    }

    rows = rows.flatMap((row) => items.map((item) => ({ ...row, [name]: item })));
  }

  if (Array.isArray(exclude)) {
    rows = rows.filter((row) => !exclude.some((part) => fits(row, part)));
  }

  const original = rows.map((row) => ({ ...row }));
  const extra: Row[] = [];

  for (const item of (Array.isArray(include) ? include : []).filter(isRow)) {
    const matched = rows.filter((_, index) => Object.keys(item).every((name) => !(name in original[index]) || equal(original[index][name], item[name])));

    matched.forEach((row) => Object.assign(row, item));

    if (!matched.length) {
      extra.push({ ...item });
    }
  }

  if (!rows.length && !extra.length) {
    throw new Unsupported("the matrix is empty");
  }

  return [...rows, ...extra];
}
