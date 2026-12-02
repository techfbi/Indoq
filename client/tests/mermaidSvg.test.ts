import { describe, expect, it } from "vitest";
import { repairMermaidSvg } from "../src/lib/mermaidSvg";

const mindmap = `<svg xmlns="http://www.w3.org/2000/svg" id="m"><g class="node mindmap-node section-root"><circle r="60"/><g class="label"><text y="-10"><tspan x="0">Learning to Code</tspan></text></g></g><g class="node mindmap-node section-0"><rect width="120"/><g class="label"><text y="-10"><tspan x="0">Get Assessed</tspan></text></g></g></svg>`;

describe("repairMermaidSvg", () => {
  it("centres every mind map label", () => {
    const fixed = new DOMParser().parseFromString(repairMermaidSvg(mindmap), "image/svg+xml");
    const anchors = [...fixed.querySelectorAll("text")].map((t) => t.getAttribute("text-anchor"));
    expect(anchors).toEqual(["middle", "middle"]);
  });

  it("keeps the labels and the rest of the drawing", () => {
    const fixed = repairMermaidSvg(mindmap);
    expect(fixed).toContain("Learning to Code");
    expect(fixed).toContain("<circle");
    expect(fixed).toContain('id="m"');
  });

  it("leaves other diagram types untouched", () => {
    const flow = `<svg xmlns="http://www.w3.org/2000/svg"><g class="node"><text>A</text></g></svg>`;
    expect(repairMermaidSvg(flow)).toBe(flow);
  });

  it("returns broken markup unchanged instead of throwing", () => {
    const broken = "<svg class='mindmap-node'><g>";
    expect(repairMermaidSvg(broken)).toBe(broken);
  });
});
