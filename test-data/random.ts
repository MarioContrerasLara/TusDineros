// Everything random comes from here, and only depends on the seed and the name of the record. So the
// data is the same every time, and a new record never changes the others. Changing this file changes
// all the data: each database then needs "start again".
import { hash } from 'node:crypto';

// Looks random, but the same text always gives the same result.
const scramble = (text: string) => hash('sha256', text, 'hex');

// The ID of a record. It looks like the ones the app creates.
export function idOf(seed: number, name: string) {
  const hex = scramble(`${seed}/${name}/id`);
  const end = hex.slice(17, 20);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${end}-${hex.slice(20, 32)}`;
}

// The random numbers of one record. Each call gives the next one.
export function randomFor(seed: number, name: string) {
  let calls = 0;

  // From min to max, both included.
  function whole(min: number, max: number) {
    const number = parseInt(scramble(`${seed}/${name}/${calls++}`).slice(0, 12), 16);
    return min + (number % (max - min + 1));
  }

  // A moment between two days, such as 2024-01-31, written as the database writes it.
  function moment(from: string, to: string) {
    const seconds = whole(Date.parse(from) / 1000, Date.parse(to) / 1000);
    return new Date(seconds * 1000).toISOString().slice(0, 19).replace('T', ' ');
  }

  return { whole, moment };
}