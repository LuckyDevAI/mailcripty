import { describe, expect, it } from "vitest";
import { blogPublicationDate } from "../src/lib/blog/publication-date";

describe("visible blog publication date", () => {
  it("shows the scheduled publication date when the label is empty", () => {
    expect(blogPublicationDate({ date: "2027-01-02T00:10:00Z", dateLabel: "", lang: "it" })).toBe("2 gennaio 2027");
  });
  it("localizes a missing label for the English article", () => {
    expect(blogPublicationDate({ date: "2027-01-02T00:10:00Z", dateLabel: " ", lang: "en" })).toBe("January 2, 2027");
  });
  it("preserves an existing translated publication label", () => {
    expect(blogPublicationDate({ date: "2027-01-01", dateLabel: "1 gennaio 2027", lang: "it" })).toBe("1 gennaio 2027");
  });
});