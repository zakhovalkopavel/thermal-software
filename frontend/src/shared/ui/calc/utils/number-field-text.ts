/**
 * Decimal text for calculator number fields.
 * Keeps an in-progress point or comma so a dimension can be typed as 0.02.
 */
export class NumberFieldText {
  static readonly pattern = /^-?\d*[.,]?\d*$/;

  static display(value: number | null | undefined): string {
    return value == null || Number.isNaN(value) ? '' : String(value);
  }

  static accepts(raw: string): boolean {
    return raw === '' || NumberFieldText.pattern.test(raw);
  }

  static incomplete(raw: string): boolean {
    return raw === ''
      || raw === '-'
      || raw === '.'
      || raw === ','
      || raw === '-.'
      || raw === '-,'
      || raw.endsWith('.')
      || raw.endsWith(',');
  }

  static parse(raw: string): number | null {
    const trimmed = raw.trim();
    if (trimmed === '' || NumberFieldText.incomplete(trimmed)) {
      const prefix = trimmed.replace(/[.,]$/, '');
      if (prefix === '' || prefix === '-') return null;
      const fromPrefix = Number(prefix.replace(',', '.'));
      return Number.isFinite(fromPrefix) ? fromPrefix : null;
    }
    const value = Number(trimmed.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
  }
}
