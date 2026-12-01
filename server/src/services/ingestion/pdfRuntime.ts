/*
  Vercel type checks each entry file on its own, following imports only,
  so a declaration that is not referenced is never seen. This line makes
  the worker module's types part of this file wherever it is checked.
*/
/// <reference path="../../types/pdfjs-worker.d.ts" />

/*
  Loads pdf-parse safely on servers without a browser, including Vercel.

  pdf-parse uses Mozilla's pdf.js. When pdf.js loads it runs
  `new DOMMatrix()`, a browser class Node does not have. It tries to
  borrow one from the native @napi-rs/canvas package through a dynamic
  require that Vercel's bundler cannot follow, so on Vercel the package
  is missing, pdf.js throws, and because the import happened at startup
  the whole API crashed (FUNCTION_INVOCATION_FAILED, seen in the
  browser as a CORS error).

  Three things fix it:
  1. pdf-parse is imported only when a PDF is actually read, never at
     startup, so a PDF problem can no longer take the API down.
  2. If DOMMatrix is missing, a small stand in is installed first.
     Text extraction never draws, so pdf.js only needs the identity
     matrix it creates while loading. The drawing methods are left out
     on purpose; only page rendering would use them, and we never render.
  3. pdf.js normally loads its worker file with another dynamic import
     the bundler can miss. Importing it here with a fixed path makes the
     bundler include it, and pdf.js uses globalThis.pdfjsWorker instead
     of looking for the file.
*/

class DOMMatrixStandIn {
  a = 1;
  b = 0;
  c = 0;
  d = 1;
  e = 0;
  f = 0;

  constructor(init?: ArrayLike<number>) {
    if (init && init.length === 6) {
      const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = Array.from(init);
      Object.assign(this, { a, b, c, d, e, f });
    }
  }

  get is2D(): boolean {
    return true;
  }

  get isIdentity(): boolean {
    return (
      this.a === 1 && this.b === 0 && this.c === 0 &&
      this.d === 1 && this.e === 0 && this.f === 0
    );
  }
}

type PdfParseModule = typeof import("pdf-parse");

let loading: Promise<PdfParseModule> | null = null;

const load = async (): Promise<PdfParseModule> => {
  const globals = globalThis as Record<string, unknown>;

  if (typeof globals["DOMMatrix"] === "undefined") {
    globals["DOMMatrix"] = DOMMatrixStandIn;
  }

  if (!globals["pdfjsWorker"]) {
    globals["pdfjsWorker"] = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  }

  return import("pdf-parse");
};

// Loaded once and shared; a failed load is retried on the next PDF
export const loadPdfParse = (): Promise<PdfParseModule> => {
  loading ??= load().catch((err: unknown) => {
    loading = null;
    throw err;
  });
  return loading;
};
