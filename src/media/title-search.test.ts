import { describe, expect, it } from "vitest";
import { titleContains, toSearchText } from "./title-search.ts";

function matches(title: string, search: string): boolean {
  return titleContains(title, toSearchText(search));
}

describe("title search", () => {
  it.each([
    ["Дюна", "юн"],
    ["Дюна", "ДЮНА"],
    ["The Name of the Wind", "name of"],
    ["Пʼятий елемент", "пятий"],
    ["Пʼятий елемент", "п'ятий"],
    ["П'ятий елемент", "п’ятий"],
    ["Пятий елемент", "пʼятий"],
    ["Élan", "e\u0301lan"],
    ["Οδύσσεια", "ΟΔΎΣ"],
  ])("finds %s by %s", (title, search) => {
    expect(matches(title, search)).toBe(true);
  });

  it.each([
    ["The Name of the Wind", "wind name"],
    ["Ґанок", "ганок"],
    ["Élan", "elan"],
  ])("does not find %s by %s", (title, search) => {
    expect(matches(title, search)).toBe(false);
  });
});
