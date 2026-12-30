import { CorrelationName } from '../enums/correlation-name.enum';
import { CORRELATION_NAME_ALIASES } from '../constants/correlation-name-alias.constants';

/**
 * Maps retired correlation keys onto the current CorrelationName values.
 * Stateless.
 */
export class CorrelationNameAlias {
  static resolve(name: string): CorrelationName {
    const mapped = CORRELATION_NAME_ALIASES[name as keyof typeof CORRELATION_NAME_ALIASES];
    return (mapped ?? name) as CorrelationName;
  }
}
