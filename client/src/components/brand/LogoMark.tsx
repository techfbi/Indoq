import { brand } from "@/config/brand";

/*
  The brand mark, the same drawing as app/icon.svg. Inline so it is
  sharp at any size and needs no extra request. The brand name is
  kept as an accessible label because the mark has no text.
*/
const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" role="img" aria-label={brand.name} className={className}>
    <rect width="64" height="64" rx="14" fill="#6f2da8" />
    <rect x="17" y="14" width="30" height="36" rx="5" fill="none" stroke="#fff" strokeWidth="4" />
    <circle cx="32" cy="32" r="6" fill="#fff" />
  </svg>
);

export default LogoMark;
