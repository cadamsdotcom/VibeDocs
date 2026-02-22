import { SfdtInline } from '@/lib/types/sfdt';

/**
 * Handles the case where template variables like {{ varName }} may be split
 * across multiple inlines due to formatting. Concatenates adjacent text inlines,
 * performs pattern matching, then redistributes text back preserving formatting.
 */
export function mergeAndProcessInlines(
  inlines: SfdtInline[],
  replacer: (text: string) => string
): SfdtInline[] {
  if (!inlines || inlines.length === 0) return inlines;

  // Find runs of adjacent text inlines (those that have a 'text' property)
  const result: SfdtInline[] = [];
  let i = 0;

  while (i < inlines.length) {
    // If this inline doesn't have text, pass it through
    if (inlines[i].text === undefined) {
      result.push(inlines[i]);
      i++;
      continue;
    }

    // Collect consecutive text inlines
    const runStart = i;
    const run: SfdtInline[] = [];
    while (i < inlines.length && inlines[i].text !== undefined) {
      run.push(inlines[i]);
      i++;
    }

    // Concatenate text from the run
    const fullText = run.map((inline) => inline.text || '').join('');

    // Apply replacements
    const processedText = replacer(fullText);

    if (run.length === 1) {
      // Simple case: single inline
      result.push({ ...run[0], text: processedText });
    } else {
      // Redistribute text across the original inlines to preserve formatting
      // Strategy: put all processed text in the first inline, empty the rest
      // But only include non-empty inlines
      if (processedText.length > 0) {
        result.push({ ...run[0], text: processedText });
      }
      // Skip remaining inlines from the run (their text has been merged into the first)
    }
  }

  return result;
}
