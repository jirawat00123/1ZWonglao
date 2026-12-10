import { validateContentBundle as validateRawContentBundle } from '../domain/content/validation-core.mjs';
import type { ValidationIssue } from '../domain/content/types';

export function validateContentBundle(bundle: unknown): ValidationIssue[] {
  return validateRawContentBundle(bundle);
}
