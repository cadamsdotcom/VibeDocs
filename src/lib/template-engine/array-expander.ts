import { SfdtBlock, SfdtInline, SfdtTableRow, SfdtTableCell } from '@/lib/types/sfdt';

const EACH_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.each\s*\}\}/;
const END_PATTERN = /\{\{\s*end\s*\}\}/;
const VAR_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*\}\}/g;

/**
 * Expands array blocks: finds {{ arrayName.each }}...{{ end }} pairs,
 * clones all blocks between them for each array element, replacing
 * inner variables per element.
 */
export function expandArrayBlocks(
  blocks: SfdtBlock[],
  values: Record<string, unknown>
): SfdtBlock[] {
  const result: SfdtBlock[] = [];
  let i = 0;

  while (i < blocks.length) {
    const blockText = getBlockText(blocks[i]);
    const eachMatch = EACH_PATTERN.exec(blockText);

    if (eachMatch) {
      const arrayName = eachMatch[1];
      const arrayValues = (values[arrayName] as Record<string, string>[]) || [];

      // Find the matching {{ end }} block
      let endIndex = -1;
      let depth = 0;
      for (let j = i; j < blocks.length; j++) {
        const text = getBlockText(blocks[j]);
        if (EACH_PATTERN.test(text)) depth++;
        if (END_PATTERN.test(text)) {
          depth--;
          if (depth === 0) {
            endIndex = j;
            break;
          }
        }
      }

      if (endIndex === -1) {
        // No matching end — pass through as-is
        result.push(blocks[i]);
        i++;
        continue;
      }

      // Get the template blocks between each and end (exclusive of the each/end markers)
      const templateBlocks = blocks.slice(i + 1, endIndex);

      // Clone for each array element
      for (const element of arrayValues) {
        for (const templateBlock of templateBlocks) {
          const cloned = JSON.parse(JSON.stringify(templateBlock)) as SfdtBlock;
          replaceBlockVariables(cloned, element);
          result.push(cloned);
        }
      }

      i = endIndex + 1;
    } else {
      // Check if this block contains table rows with array loops
      if (blocks[i].rows) {
        const expanded = expandTableRows(blocks[i], values);
        result.push(expanded);
        i++;
      } else {
        result.push(blocks[i]);
        i++;
      }
    }
  }

  return result;
}

function expandTableRows(
  block: SfdtBlock,
  values: Record<string, unknown>
): SfdtBlock {
  if (!block.rows) return block;

  const newBlock = JSON.parse(JSON.stringify(block)) as SfdtBlock;
  const newRows: SfdtTableRow[] = [];

  let i = 0;
  const rows = newBlock.rows!;

  while (i < rows.length) {
    const rowText = getRowText(rows[i]);
    const eachMatch = EACH_PATTERN.exec(rowText);

    if (eachMatch) {
      const arrayName = eachMatch[1];
      const arrayValues = (values[arrayName] as Record<string, string>[]) || [];

      // Find end row
      let endIndex = -1;
      let depth = 0;
      for (let j = i; j < rows.length; j++) {
        const text = getRowText(rows[j]);
        if (EACH_PATTERN.test(text)) depth++;
        if (END_PATTERN.test(text)) {
          depth--;
          if (depth === 0) {
            endIndex = j;
            break;
          }
        }
      }

      if (endIndex === -1) {
        newRows.push(rows[i]);
        i++;
        continue;
      }

      // Template rows between each and end
      const templateRows = rows.slice(i + 1, endIndex);

      for (const element of arrayValues) {
        for (const templateRow of templateRows) {
          const cloned = JSON.parse(JSON.stringify(templateRow)) as SfdtTableRow;
          replaceRowVariables(cloned, element);
          newRows.push(cloned);
        }
      }

      i = endIndex + 1;
    } else {
      newRows.push(rows[i]);
      i++;
    }
  }

  newBlock.rows = newRows;
  return newBlock;
}

function getBlockText(block: SfdtBlock): string {
  if (!block.inlines) return '';
  return block.inlines.map((inline: SfdtInline) => inline.text || '').join('');
}

function getRowText(row: SfdtTableRow): string {
  if (!row.cells) return '';
  return row.cells
    .map((cell: SfdtTableCell) =>
      (cell.blocks || []).map((b: SfdtBlock) => getBlockText(b)).join('')
    )
    .join('');
}

function replaceBlockVariables(block: SfdtBlock, element: Record<string, string>) {
  if (block.inlines) {
    for (const inline of block.inlines) {
      if (inline.text) {
        inline.text = inline.text.replace(VAR_PATTERN, (match, varName) => {
          if (varName in element) return element[varName];
          return match;
        });
      }
    }
  }
  if (block.rows) {
    for (const row of block.rows) {
      replaceRowVariables(row, element);
    }
  }
}

function replaceRowVariables(row: SfdtTableRow, element: Record<string, string>) {
  if (!row.cells) return;
  for (const cell of row.cells) {
    if (cell.blocks) {
      for (const block of cell.blocks) {
        replaceBlockVariables(block, element);
      }
    }
  }
}
