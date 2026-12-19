import { FormatValidationIssue } from './format-validation-issue.type';

export type FormatValidationResult = {
  ok: boolean;
  issues: FormatValidationIssue[];
};
