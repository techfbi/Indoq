/*
  Repairs known layout bugs in the SVG Mermaid returns, before it is
  shown or exported.

  Mind maps: Mermaid centres node labels only through its stylesheet
  rule ".mindmap-node-label { text-anchor: middle }". With pure SVG
  labels (htmlLabels off, which we need so exported files open in any
  app) the <text> it draws never gets that class, so every label starts
  at the node's centre instead of being centred on it. Labels then sit
  half their width to the right and long ones spill out of their box.
  Setting the attribute on the text itself centres them, and because it
  is part of the SVG the exported file is fixed as well.
*/
export const repairMermaidSvg = (svg: string): string => {
  if (!svg.includes("mindmap-node")) return svg;

  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (doc.querySelector("parsererror")) return svg;

  const labels = doc.querySelectorAll("g.mindmap-node text");
  if (labels.length === 0) return svg;

  labels.forEach((text) => text.setAttribute("text-anchor", "middle"));
  return new XMLSerializer().serializeToString(doc.documentElement);
};
