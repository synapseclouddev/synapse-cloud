export interface GraphNode {
  name: string;
  needs: string[];
}

export interface Edge {
  from: string;
  to: string;
  path: string;
}

export const CARD_HEIGHT = 64;
export const COLUMN_GAP = 56;
export const ROW_GAP = 12;

const MIN_WIDTH = 200;
const MAX_WIDTH = 280;

export function columns(nodes: GraphNode[]) {
  const needs = new Map(nodes.map((node) => [node.name, node.needs]));
  const levels = new Map<string, number>();

  const level = (name: string): number => {
    const known = levels.get(name);

    if (known !== undefined) {
      return known;
    }

    const value = Math.max(0, ...needs.get(name)!.map((need) => level(need) + 1));

    levels.set(name, value);

    return value;
  };

  const result: string[][] = [];

  for (const node of nodes) {
    (result[level(node.name)] ??= []).push(node.name);
  }

  return result;
}

export function layout(nodes: GraphNode[], available: number) {
  const grid = columns(nodes);
  const rows = Math.max(0, ...grid.map((column) => column.length));
  const fit = Math.floor((available - COLUMN_GAP * (grid.length - 1)) / Math.max(grid.length, 1));
  const cardWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, fit));
  const step = CARD_HEIGHT + ROW_GAP;
  const positions = new Map<string, { x: number; y: number; level: number }>();

  grid.forEach((column, level) => {
    const offset = ((rows - column.length) * step) / 2;

    column.forEach((name, row) => positions.set(name, { x: level * (cardWidth + COLUMN_GAP), y: offset + row * step, level }));
  });

  const bottom = rows ? rows * step - ROW_GAP : 0;
  let detours = 0;

  const edges: Edge[] = nodes.flatMap((node) =>
    node.needs.map((need) => {
      const from = positions.get(need)!;
      const to = positions.get(node.name)!;
      const start = from.x + cardWidth;
      const y1 = from.y + CARD_HEIGHT / 2;
      const y2 = to.y + CARD_HEIGHT / 2;
      const turn = to.x - COLUMN_GAP / 2;

      const blocked = grid
        .slice(from.level + 1, to.level)
        .some((column) => column.some((name) => Math.abs(positions.get(name)!.y + CARD_HEIGHT / 2 - y1) <= CARD_HEIGHT / 2));

      if (!blocked) {
        const path = y1 === y2 ? `M ${start} ${y1} H ${to.x}` : `M ${start} ${y1} H ${turn} V ${y2} H ${to.x}`;

        return { from: need, to: node.name, path };
      }

      detours += 1;

      const corridor = bottom + ROW_GAP * detours;

      return { from: need, to: node.name, path: `M ${start} ${y1} H ${start + COLUMN_GAP / 2} V ${corridor} H ${turn} V ${y2} H ${to.x}` };
    }),
  );

  return {
    positions,
    edges,
    cardWidth,
    width: grid.length ? grid.length * (cardWidth + COLUMN_GAP) - COLUMN_GAP : 0,
    height: bottom + (detours ? ROW_GAP * detours + 2 : 0),
  };
}
