// What a case file gives back. One case can need rows in several tables, in the order to add them.
export type Row = { table: string; values: Record<string, string | number | null> };
export type Case = { name: string; rows: Row[] };
export type Feature = (seed: number) => Case[];