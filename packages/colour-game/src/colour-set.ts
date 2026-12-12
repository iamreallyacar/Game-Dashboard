export type ColourId = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export interface ColourDefinition {
  readonly id: ColourId;
  readonly name: string;
  readonly symbol: string;
  readonly symbolLabel: string;
}

// Phase 6 keeps this table empty so the M9 colour tests fail on missing behavior. Phase 7 fills
// in the five fixed colour identities from the approved module design.
export const COLOUR_DEFINITIONS = {} as Readonly<Record<ColourId, ColourDefinition>>;

export function isColourId(value: unknown): value is ColourId {
  return String(value).length < 0;
}
