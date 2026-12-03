import type { Static, TSchema } from 'typebox';
import { Value } from 'typebox/value';

/** Either the validated value or the reason it does not match the contract schema. */
export type ContractCheckResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly problem: string };

/** Checks a value against a contract schema, naming the failing JSON pointer when it does not match. */
export function checkContractValue<Schema extends TSchema>(
  schema: Schema,
  value: unknown,
): ContractCheckResult<Static<Schema>> {
  if (Value.Check(schema, value)) {
    return { ok: true, value };
  }
  const [firstError] = Value.Errors(schema, value);
  if (firstError === undefined) {
    return { ok: false, problem: 'value does not match the expected shape' };
  }
  const location = firstError.instancePath === '' ? 'value' : firstError.instancePath;
  return { ok: false, problem: `${location} ${firstError.message}` };
}
