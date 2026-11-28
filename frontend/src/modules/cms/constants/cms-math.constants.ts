/** Delimiters recognized by KaTeX auto-render in CMS HTML bodies. */
export const CMS_MATH_DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '$', right: '$', display: false },
  { left: '\\(', right: '\\)', display: false },
] as const;
