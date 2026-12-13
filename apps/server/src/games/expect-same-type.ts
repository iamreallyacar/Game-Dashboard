type SameType<First, Second> = [First] extends [Second]
  ? [Second] extends [First]
    ? true
    : false
  : false;

export function expectSameType<First, Second>(sameType: SameType<First, Second>): boolean {
  return sameType;
}
