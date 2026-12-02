import { describe, expect, it } from "vitest";
import { stripCitationMarkers } from "../src/lib/citationText";

describe("stripCitationMarkers", () => {
  it("removes markers and the space before them", () => {
    expect(stripCitationMarkers("Give 60 days notice [Doc 1].")).toBe("Give 60 days notice.");
  });

  it("removes several markers in a row", () => {
    expect(stripCitationMarkers("Rent rises yearly [Doc 2][Doc 3] in March.")).toBe("Rent rises yearly in March.");
  });

  it("handles the full width and spacing variants models write", () => {
    expect(stripCitationMarkers("A【Doc 1】 and B [doc  4] end")).toBe("A and B end");
  });

  it("leaves ordinary brackets alone", () => {
    expect(stripCitationMarkers("See [the lease] and [Document 1]")).toBe("See [the lease] and [Document 1]");
  });

  it("keeps line breaks and markdown intact", () => {
    expect(stripCitationMarkers("- **One** [Doc 1]\n- Two [Doc 2]")).toBe("- **One**\n- Two");
  });

  it("hides a marker cut off mid stream", () => {
    expect(stripCitationMarkers("Give notice [Do", true)).toBe("Give notice");
    expect(stripCitationMarkers("Give notice [Doc 1", true)).toBe("Give notice");
    expect(stripCitationMarkers("Give notice [", true)).toBe("Give notice");
  });

  it("does not trim a finished answer that ends in a bracket", () => {
    expect(stripCitationMarkers("Array syntax is [", false)).toBe("Array syntax is [");
  });
});
