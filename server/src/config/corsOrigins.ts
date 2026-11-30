/*
  Turns CLIENT_URL into the list of sites allowed to call the API.

  CLIENT_URL may hold several addresses separated by commas, because a
  Vercel project answers on more than one (the production domain, the
  project.vercel.app address, preview deployments). One "*" may stand
  for a changing part, for example https://indoq-*.vercel.app for
  previews. A trailing slash is ignored, browsers never send one.
*/
export interface OriginRule {
  source: string;
  test: (origin: string) => boolean;
}

const escapeRegex = (text: string) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

const normalise = (url: string) => url.trim().replace(/\/+$/, "").toLowerCase();

export const parseClientOrigins = (value: string): OriginRule[] =>
  value
    .split(",")
    .map(normalise)
    .filter(Boolean)
    .map((source) => {
      if (!source.includes("*")) {
        return { source, test: (origin: string) => normalise(origin) === source };
      }
      // The wildcard matches one or more letters, digits or dashes, never a dot or slash
      const pattern = new RegExp(`^${source.split("*").map(escapeRegex).join("[a-z0-9-]+")}$`);
      return { source, test: (origin: string) => pattern.test(normalise(origin)) };
    });

export const isAllowedOrigin = (rules: OriginRule[], origin: string): boolean =>
  rules.some((rule) => rule.test(origin));
