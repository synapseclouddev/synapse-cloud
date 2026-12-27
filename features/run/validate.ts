export function decimal(value: string, maximum: number) {
  const number = Number(value);

  return value.trim() && number >= 0 && number <= maximum ? "" : "Enter a number such as 0.5 or 2.";
}

export function integer(value: string, minimum: number, maximum = Infinity) {
  const number = Number(value);

  if (!value.trim() || !Number.isInteger(number) || number < minimum) {
    return `Enter a whole number of at least ${minimum}.`;
  }

  if (number > maximum) {
    return `Enter ${maximum} or less.`;
  }

  return "";
}
