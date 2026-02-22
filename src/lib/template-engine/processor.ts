const VAR_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.]*)(?:\s+as\s+[a-zA-Z_][a-zA-Z0-9_]*)?\s*\}\}/g;
const FUNC_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\(\)\s*\}\}/g;
const INLINE_EACH_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.each(?:\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*))?\s*\}\}([\s\S]*?)\{\{\s*\1\.end\s*\}\}/g;
const EACH_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.each(?:\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*))?\s*\}\}/;
const END_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.end\s*\}\}/;

const templateFunctions: Record<string, () => string> = {
  today: () => new Date().toLocaleDateString(),
};

/**
 * Main entry point: processes a template SFDT with variable values.
 * Works with both optimized (minified) and non-optimized SFDT keys.
 */
export function processTemplate(
  sfdtString: string,
  values: Record<string, unknown>
): string {
  const sfdt = JSON.parse(sfdtString);

  const sections = sfdt.sections || sfdt.sec;
  if (!sections || !Array.isArray(sections)) return sfdtString;

  for (const section of sections) {
    processSection(section, values);
  }

  return JSON.stringify(sfdt);
}

// --- Key accessors for minified/full SFDT ---

function getBlocks(obj: Record<string, unknown>): unknown[] | null {
  return (obj.blocks || obj.b) as unknown[] | null;
}

function setBlocks(obj: Record<string, unknown>, blocks: unknown[]) {
  if ('blocks' in obj) obj.blocks = blocks;
  else obj.b = blocks;
}

function getInlines(obj: Record<string, unknown>): unknown[] | null {
  return (obj.inlines || obj.i) as unknown[] | null;
}

function setInlines(obj: Record<string, unknown>, inlines: unknown[]) {
  if ('inlines' in obj) obj.inlines = inlines;
  else obj.i = inlines;
}

function getRows(obj: Record<string, unknown>): unknown[] | null {
  return (obj.rows || obj.r) as unknown[] | null;
}

function getCells(obj: Record<string, unknown>): unknown[] | null {
  return (obj.cells || obj.c) as unknown[] | null;
}

function getTextValue(inline: Record<string, unknown>): string | undefined {
  if ('text' in inline) return inline.text as string | undefined;
  if ('tlp' in inline) return inline.tlp as string | undefined;
  return undefined;
}

function setTextValue(inline: Record<string, unknown>, text: string) {
  if ('text' in inline) inline.text = text;
  else if ('tlp' in inline) inline.tlp = text;
}

// --- Processing ---

function processSection(section: Record<string, unknown>, values: Record<string, unknown>) {
  const blocks = getBlocks(section);
  if (!blocks) return;

  const expanded = expandArrayBlocks(blocks as Record<string, unknown>[], values);
  setBlocks(section, expanded);

  for (const block of expanded) {
    processBlock(block as Record<string, unknown>, values);
  }
}

function processBlock(block: Record<string, unknown>, values: Record<string, unknown>) {
  const inlines = getInlines(block);
  if (inlines) {
    const processed = processInlines(inlines as Record<string, unknown>[], values);
    setInlines(block, processed);
  }

  const rows = getRows(block);
  if (rows) {
    for (const row of rows) {
      const cells = getCells(row as Record<string, unknown>);
      if (cells) {
        for (const cell of cells) {
          const cellBlocks = getBlocks(cell as Record<string, unknown>);
          if (cellBlocks) {
            const expanded = expandArrayBlocks(cellBlocks as Record<string, unknown>[], values);
            setBlocks(cell as Record<string, unknown>, expanded);
            for (const cellBlock of expanded) {
              processBlock(cellBlock as Record<string, unknown>, values);
            }
          }
        }
      }
    }
  }
}

function processInlines(
  inlines: Record<string, unknown>[],
  values: Record<string, unknown>
): Record<string, unknown>[] {
  if (!inlines || inlines.length === 0) return inlines;

  const result: Record<string, unknown>[] = [];
  let i = 0;

  while (i < inlines.length) {
    const text = getTextValue(inlines[i]);
    if (text === undefined) {
      result.push(inlines[i]);
      i++;
      continue;
    }

    // Collect consecutive text inlines
    const run: Record<string, unknown>[] = [];
    while (i < inlines.length && getTextValue(inlines[i]) !== undefined) {
      run.push(inlines[i]);
      i++;
    }

    const fullText = run.map((inline) => getTextValue(inline) || '').join('');

    // First expand inline arrays, then substitute simple variables
    const afterArrays = expandInlineArrays(fullText, values);
    const processed = substituteVariables(afterArrays, values);

    if (run.length === 1) {
      const clone = { ...run[0] };
      setTextValue(clone, processed);
      result.push(clone);
    } else {
      if (processed.length > 0) {
        const clone = { ...run[0] };
        setTextValue(clone, processed);
        result.push(clone);
      }
    }
  }

  return result;
}

/**
 * Expands {{ array.each }}...{{ array.end }} patterns within a single text string.
 * Supports {{ array.each as varName }} for custom loop variable (default: "each").
 * Inner variables use {{ each.prop }} or {{ varName.prop }} syntax.
 */
function expandInlineArrays(text: string, values: Record<string, unknown>): string {
  INLINE_EACH_PATTERN.lastIndex = 0;
  return text.replace(INLINE_EACH_PATTERN, (_, arrayName: string, customVar: string | undefined, innerTemplate: string) => {
    const loopVar = customVar || 'each';
    const arrayValues = (values[arrayName] as Record<string, string>[]) || [];
    if (arrayValues.length === 0) return '';

    return arrayValues
      .map((element) => {
        let result = innerTemplate.replace(FUNC_PATTERN, (match, funcName: string) => {
          const fn = templateFunctions[funcName];
          if (fn) return fn();
          return match;
        });
        result = result.replace(VAR_PATTERN, (match, varName: string) => {
          if (varName.startsWith(loopVar + '.')) {
            const propName = varName.slice(loopVar.length + 1);
            if (propName in element) return element[propName];
          }
          return match;
        });
        return result;
      })
      .join('');
  });
}

function substituteVariables(text: string, values: Record<string, unknown>): string {
  // Evaluate functions first: {{ funcName() }}
  let result = text.replace(FUNC_PATTERN, (match, funcName: string) => {
    const fn = templateFunctions[funcName];
    if (fn) return fn();
    return match;
  });

  // Then substitute variables
  result = result.replace(VAR_PATTERN, (match, varName: string) => {
    if (varName.endsWith('.each') || varName.endsWith('.end')) return '';
    const value = values[varName];
    if (value !== undefined && typeof value === 'string') return value;
    return match;
  });

  return result;
}

/**
 * Block-level array expansion: for when {{ each }} and {{ end }} span separate blocks.
 */
function expandArrayBlocks(
  blocks: Record<string, unknown>[],
  values: Record<string, unknown>
): Record<string, unknown>[] {
  const result: Record<string, unknown>[] = [];
  let i = 0;

  while (i < blocks.length) {
    const blockText = getBlockTextContent(blocks[i]);
    const eachMatch = EACH_PATTERN.exec(blockText);

    if (eachMatch) {
      const arrayName = eachMatch[1];
      const loopVar = eachMatch[2] || 'each';
      const arrayValues = (values[arrayName] as Record<string, string>[]) || [];
      const specificEndPattern = new RegExp(`\\{\\{\\s*${arrayName}\\.end\\s*\\}\\}`);

      // Check if end is in the same block (inline-level) — skip block expansion
      if (specificEndPattern.test(blockText)) {
        // Inline expansion will handle it in processBlock
        result.push(blocks[i]);
        i++;
        continue;
      }

      let endIndex = -1;
      let depth = 0;
      for (let j = i; j < blocks.length; j++) {
        const text = getBlockTextContent(blocks[j]);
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
        result.push(blocks[i]);
        i++;
        continue;
      }

      // Build template blocks:
      // - Include the each-block with {{ each }} marker stripped (it may contain template content)
      // - Include any blocks between each and end
      // - Include the end-block with {{ end }} marker stripped (if it has remaining content)
      const eachStripPattern = new RegExp(`\\{\\{\\s*${arrayName}\\.each(?:\\s+as\\s+[a-zA-Z_][a-zA-Z0-9_]*)?\\s*\\}\\}`);
      const templateBlocks: Record<string, unknown>[] = [];

      const eachClone = JSON.parse(JSON.stringify(blocks[i]));
      stripPatternFromBlock(eachClone, eachStripPattern);
      if (getBlockTextContent(eachClone).length > 0) {
        templateBlocks.push(eachClone);
      }

      for (let j = i + 1; j < endIndex; j++) {
        templateBlocks.push(blocks[j]);
      }

      const endClone = JSON.parse(JSON.stringify(blocks[endIndex]));
      stripPatternFromBlock(endClone, specificEndPattern);
      if (getBlockTextContent(endClone).trim().length > 0) {
        templateBlocks.push(endClone);
      }

      for (const element of arrayValues) {
        for (const templateBlock of templateBlocks) {
          const cloned = JSON.parse(JSON.stringify(templateBlock));
          replaceBlockVars(cloned, element, loopVar);
          result.push(cloned);
        }
      }

      i = endIndex + 1;
    } else {
      result.push(blocks[i]);
      i++;
    }
  }

  return result;
}

function getBlockTextContent(block: Record<string, unknown>): string {
  const inlines = getInlines(block);
  if (!inlines) return '';
  return (inlines as Record<string, unknown>[])
    .map((inline) => getTextValue(inline) || '')
    .join('');
}

function stripPatternFromBlock(block: Record<string, unknown>, pattern: RegExp) {
  const inlines = getInlines(block);
  if (!inlines) return;
  for (const inline of inlines as Record<string, unknown>[]) {
    const text = getTextValue(inline);
    if (text) {
      setTextValue(inline, text.replace(pattern, ''));
    }
  }
}

function replaceBlockVars(block: Record<string, unknown>, element: Record<string, string>, loopVar: string) {
  const inlines = getInlines(block);
  if (inlines) {
    for (const inline of inlines as Record<string, unknown>[]) {
      const text = getTextValue(inline);
      if (text) {
        let replaced = text.replace(FUNC_PATTERN, (match, funcName) => {
          const fn = templateFunctions[funcName];
          if (fn) return fn();
          return match;
        });
        replaced = replaced.replace(VAR_PATTERN, (match, varName) => {
          if (varName.startsWith(loopVar + '.')) {
            const propName = varName.slice(loopVar.length + 1);
            if (propName in element) return element[propName];
          }
          return match;
        });
        setTextValue(inline, replaced);
      }
    }
  }

  const rows = getRows(block);
  if (rows) {
    for (const row of rows as Record<string, unknown>[]) {
      const cells = getCells(row);
      if (cells) {
        for (const cell of cells as Record<string, unknown>[]) {
          const cellBlocks = getBlocks(cell);
          if (cellBlocks) {
            for (const cellBlock of cellBlocks as Record<string, unknown>[]) {
              replaceBlockVars(cellBlock, element, loopVar);
            }
          }
        }
      }
    }
  }
}
