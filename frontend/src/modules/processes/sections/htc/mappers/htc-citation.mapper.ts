/** Readable source from a reference key: `BuiDhir1985` becomes `Bui & Dhir 1985`. */
export function htcCitation(ref: string): string {
  const match = /^(.*?)(\d{4})?$/.exec(ref);
  const names = (match?.[1] ?? ref).split(/(?<=[a-z])(?=[A-Z])/);
  const last = names.pop() ?? '';
  const authors = names.length > 0 ? `${names.join(', ')} & ${last}` : last;
  return match?.[2] ? `${authors} ${match[2]}` : authors;
}
