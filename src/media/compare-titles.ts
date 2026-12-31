// Letters of other scripts come after the last group.
const FIRST_CHARACTER_GROUPS = [
  /^[^\p{L}\p{N}]/u, // punctuation and emoji
  /^\p{N}/u,
  /^\p{Script=Latin}/u,
  /^\p{Script=Cyrillic}/u,
];

// "accent" ignores letter case but keeps different letters apart.
const collator = new Intl.Collator("uk", {
  numeric: true,
  sensitivity: "accent",
});

function firstCharacterGroup(title: string): number {
  const index = FIRST_CHARACTER_GROUPS.findIndex((group) => group.test(title));
  return index === -1 ? FIRST_CHARACTER_GROUPS.length : index;
}

// The typographic apostrophe and the Ukrainian letter apostrophe, which Unicode
// counts as a letter.
const APOSTROPHE_VARIANTS = /[\u2019\u02BC]/g;
const APOSTROPHE_IN_WORD = /(?<=\p{L})'(?=\p{L})/gu;

export function unifyApostrophes(text: string): string {
  return text.replace(APOSTROPHE_VARIANTS, "'");
}

// The Ukrainian collator alone puts Cyrillic before Latin, and words with an
// apostrophe before all others.
export function compareTitles(a: string, b: string): number {
  const titleA = unifyApostrophes(a);
  const titleB = unifyApostrophes(b);
  return (
    firstCharacterGroup(titleA) - firstCharacterGroup(titleB) ||
    collator.compare(
      titleA.replace(APOSTROPHE_IN_WORD, ""),
      titleB.replace(APOSTROPHE_IN_WORD, ""),
    ) ||
    collator.compare(titleA, titleB)
  );
}
