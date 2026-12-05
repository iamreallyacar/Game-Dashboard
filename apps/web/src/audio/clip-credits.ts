const COMMONS_NAME_PATTERN = /Wikimedia Commons/i;
const COMMONS_URL_PATTERN = /commons\.wikimedia\.org/i;
const TABLE_SEPARATOR_PATTERN = /^:?-{3,}:?$/;
const REQUIRED_CREDIT_COLUMNS = ['Source', 'Author', 'Licence', 'Change'] as const;

/**
 * Checks a sound credits document against the recorded clip files and reports every missing or
 * incomplete credit (SYS-39). Returns one readable problem per missing row, per blank required
 * column, and for a document that never names Wikimedia Commons; it never throws.
 */
export function findClipCreditProblems(
  markdown: string,
  clipFileNames: readonly string[],
): readonly string[] {
  const problems: string[] = [];
  if (!namesWikimediaCommons(markdown)) {
    problems.push(
      'The sound credits document must name Wikimedia Commons or link a commons.wikimedia.org source.',
    );
  }
  const rowsByFileName = readCreditRows(markdown);
  for (const fileName of clipFileNames) {
    const cellsByColumn = rowsByFileName.get(fileName);
    if (cellsByColumn === undefined) {
      problems.push(`The sound credits document has no row for ${fileName}.`);
      continue;
    }
    for (const column of REQUIRED_CREDIT_COLUMNS) {
      if ((cellsByColumn.get(column) ?? '').length === 0) {
        problems.push(`The credit row for ${fileName} is missing its ${column.toLowerCase()}.`);
      }
    }
  }
  return problems;
}

function namesWikimediaCommons(markdown: string): boolean {
  return COMMONS_NAME_PATTERN.test(markdown) || COMMONS_URL_PATTERN.test(markdown);
}

function readCreditRows(markdown: string): ReadonlyMap<string, ReadonlyMap<string, string>> {
  const lines = markdown.split('\n');
  const headerIndex = lines.findIndex((line) => isCreditTableHeader(line));
  const rowsByFileName = new Map<string, ReadonlyMap<string, string>>();
  if (headerIndex === -1) {
    return rowsByFileName;
  }
  const headerCells = splitTableRow(lines[headerIndex] ?? '');
  for (const line of lines.slice(headerIndex + 1)) {
    const cells = splitTableRow(line);
    if (cells.length === 0 || isTableSeparator(cells)) {
      continue;
    }
    const cellsByColumn = new Map<string, string>();
    headerCells.forEach((column, index) => {
      cellsByColumn.set(column, cells[index] ?? '');
    });
    const fileName = cellsByColumn.get('File') ?? '';
    if (fileName.length === 0 || rowsByFileName.has(fileName)) {
      continue;
    }
    rowsByFileName.set(fileName, cellsByColumn);
  }
  return rowsByFileName;
}

function isCreditTableHeader(line: string): boolean {
  const cells = splitTableRow(line);
  return cells[0] === 'File' && REQUIRED_CREDIT_COLUMNS.every((column) => cells.includes(column));
}

function isTableSeparator(cells: readonly string[]): boolean {
  return cells.every((cell) => TABLE_SEPARATOR_PATTERN.test(cell));
}

function splitTableRow(line: string): readonly string[] {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) {
    return [];
  }
  return trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim().replace(/^`|`$/g, '').trim());
}
