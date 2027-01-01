// What a case file gives back. One case can need rows in several tables, in the order to add them.
// A text that the app keeps encrypted. Its row needs an "id", because the text only works there.
export type Encrypted = { encrypt: string };
export type Row = { table: string; values: Record<string, string | number | null | Encrypted> };
export type Case = { name: string; rows: Row[] };
export type Feature = (seed: number) => Case[];