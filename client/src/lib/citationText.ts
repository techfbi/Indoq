/*
  Answers carry [Doc N] markers. The server needs them to know which
  sources were used, but readers get the sources in a list under the
  answer instead, so the markers are removed from what is shown and
  copied. Copying an answer then gives clean text with nothing to edit.

  Also accepts 【Doc N】 with full width brackets and a missing space,
  which the models sometimes write. Keep in sync with the server
  pattern in services/rag/citationMapper.ts.
*/
const MARKER = /[ \t]*[[【]Doc\s*\d+[\]】]/gi;

// A marker cut off at the end of a stream, like "[Do" or "[Doc 1"
const PARTIAL_MARKER_AT_END = /[ \t]*[[【](D(o(c(\s*\d*)?)?)?)?$/i;

export const stripCitationMarkers = (text: string, streaming = false): string => {
  const clean = text.replace(MARKER, "");
  return streaming ? clean.replace(PARTIAL_MARKER_AT_END, "") : clean;
};
