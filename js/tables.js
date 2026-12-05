// Trinket and patch descriptions are left out of the public copy. Roll or pick a number and look it up in the book.
const numbered = (kind, page) => Array.from({ length: 100 }, (_, i) => `${kind} ${String(i).padStart(2, '0')} (book p. ${page})`);
export const TRINKETS = numbered('Trinket', 8);
export const PATCHES = numbered('Patch', 9);
