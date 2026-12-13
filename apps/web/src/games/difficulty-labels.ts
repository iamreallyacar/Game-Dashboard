export const DIFFICULTY_LABELS = {
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
} as const satisfies Readonly<Record<'easy' | 'normal' | 'hard', string>>;
