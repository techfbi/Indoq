import { describe, expect, it } from "vitest";
import { unreachableMessage } from "../src/lib/api";

describe("unreachableMessage", () => {
  it("names the localhost build mistake on a live site", () => {
    expect(unreachableMessage("http://localhost:4000", "indoq.vercel.app")).toMatch(/NEXT_PUBLIC_API_URL/);
  });
  it("gives the general message during local development", () => {
    expect(unreachableMessage("http://localhost:4000", "localhost:3000")).toMatch(/Could not reach/);
  });
  it("gives the general message when the API address is a real one", () => {
    expect(unreachableMessage("https://indoq-api.vercel.app", "indoq.vercel.app")).toMatch(/Could not reach/);
  });
});
