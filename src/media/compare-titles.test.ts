import { describe, expect, it } from "vitest";
import { compareTitles } from "./compare-titles.ts";

describe("compareTitles", () => {
  it("orders titles by the group of the first character", () => {
    const titles = ["東京", "Дюна", "Arrival", "1984", "«Тіні»"];

    expect(titles.sort(compareTitles)).toEqual([
      "«Тіні»",
      "1984",
      "Arrival",
      "Дюна",
      "東京",
    ]);
  });

  it("follows the Ukrainian alphabet", () => {
    const titles = ["Ять", "Йод", "Їжак", "Іва", "Єва", "Ева", "Ґава", "Гюго"];

    expect(titles.sort(compareTitles)).toEqual([
      "Гюго",
      "Ґава",
      "Ева",
      "Єва",
      "Іва",
      "Їжак",
      "Йод",
      "Ять",
    ]);
  });

  it("ignores letter case", () => {
    expect(compareTitles("dune", "Dune")).toBe(0);
    expect(compareTitles("dune", "Zelda")).toBeLessThan(0);
  });

  it("compares numbers by value", () => {
    expect(compareTitles("Dune 2", "Dune 10")).toBeLessThan(0);
  });

  it.each(["'", "\u2019", "\u02BC"])(
    "ignores the apostrophe %s inside a word",
    (apostrophe) => {
      const title = `П${apostrophe}ятий елемент`;
      const titles = ["Пюре", "Ріка", title, "Паразити"];

      expect(titles.sort(compareTitles)).toEqual([
        "Паразити",
        "Пюре",
        title,
        "Ріка",
      ]);
      expect(compareTitles(title, "П'ятий елемент")).toBe(0);
    },
  );

  it("treats an apostrophe at the start as punctuation", () => {
    expect(compareTitles("\u02BCтест", "1984")).toBeLessThan(0);
  });
});
