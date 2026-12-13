import type { SQLOutputValue } from 'node:sqlite';

type Row = Record<string, SQLOutputValue>;

export function readTextColumn(row: Row, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') {
    throw new TypeError(`Expected column '${column}' to hold text, got ${typeof value}`);
  }
  return value;
}

export function readIntegerColumn(row: Row, column: string): number {
  const value = row[column];
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new TypeError(`Expected column '${column}' to hold a whole number, got ${typeof value}`);
  }
  return value;
}

export function readChangedRowCount(result: { changes: number | bigint }): number {
  return Number(result.changes);
}
