import { HTC_METHOD_LABELS } from '../constants/htc-method-labels.constants';

/** Readable name of a method key. An unknown key is returned as it is. */
export function htcMethodLabel(method: string | undefined): string | undefined {
  if (!method) return undefined;
  return HTC_METHOD_LABELS[method] ?? method;
}
