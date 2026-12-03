import type { Static, TSchema } from 'typebox';

/** Either the validated value or the reason it does not match the contract schema. */
export type ContractCheckResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly problem: string };

// Phase 6 stub: the tests need the public signature to compile. Phase 7 implements the check.
export function checkContractValue<Schema extends TSchema>(
  schema: Schema,
  value: unknown,
): ContractCheckResult<Static<Schema>> {
  throw new Error(
    `checkContractValue is not implemented yet for ${JSON.stringify(schema)} and ${JSON.stringify(value)}`,
  );
}
