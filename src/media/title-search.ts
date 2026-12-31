import { unifyApostrophes } from "./compare-titles.ts";

function toSearchable(text: string): string {
  return unifyApostrophes(text)
    .replaceAll("'", "")
    .normalize("NFC")
    .toLowerCase()
    .replaceAll("ς", "σ"); // toLowerCase() turns "Σ" into "ς" at the end of a word
}

// The text to look for. Empty when `search` has only apostrophes and spaces.
export function toSearchText(search: string): string {
  return toSearchable(search).trim();
}

export function titleContains(title: string, searchText: string): boolean {
  return toSearchable(title).includes(searchText);
}
