export type ColourId = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export interface ColourDefinition {
  readonly id: ColourId;
  readonly name: string;
  readonly symbol: string;
  readonly symbolLabel: string;
}

// The symbol is part of the colour identity, so colour-blind players never rely on hue alone.
export const COLOUR_DEFINITIONS = {
  red: { id: 'red', name: 'Red', symbol: '●', symbolLabel: 'filled circle' },
  blue: { id: 'blue', name: 'Blue', symbol: '▲', symbolLabel: 'filled triangle' },
  green: { id: 'green', name: 'Green', symbol: '■', symbolLabel: 'filled square' },
  yellow: { id: 'yellow', name: 'Yellow', symbol: '★', symbolLabel: 'filled star' },
  purple: { id: 'purple', name: 'Purple', symbol: '◆', symbolLabel: 'filled diamond' },
} as const satisfies Readonly<Record<ColourId, ColourDefinition>>;

export function isColourId(value: unknown): value is ColourId {
  return typeof value === 'string' && Object.hasOwn(COLOUR_DEFINITIONS, value);
}
