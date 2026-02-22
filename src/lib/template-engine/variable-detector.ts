const VARIABLE_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*\}\}/g;
const EACH_BLOCK_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\.each(?:\s+as\s+[a-zA-Z_][a-zA-Z0-9_]*)?\s*\}\}([\s\S]*?)\{\{\s*\1\.end\s*\}\}/g;

export interface DetectedVariable {
  name: string;
  isArray: boolean;
  arrayName?: string;
  propertyName?: string;
}

/**
 * Scans an SFDT JSON string for all {{ variable }} references.
 * Works with both optimized (minified) and non-optimized SFDT keys
 * by scanning the raw string rather than walking the object structure.
 */
export function detectVariables(sfdtString: string): DetectedVariable[] {
  const found = new Map<string, DetectedVariable>();

  // First pass: find array loops and collect their inner variable names
  const arrayInnerVars = new Set<string>();
  let eachMatch;
  EACH_BLOCK_PATTERN.lastIndex = 0;
  while ((eachMatch = EACH_BLOCK_PATTERN.exec(sfdtString)) !== null) {
    const arrayName = eachMatch[1];
    const innerContent = eachMatch[2];

    // Register the array
    found.set(arrayName, { name: arrayName, isArray: true, arrayName });

    // Collect inner variable names
    let innerMatch;
    const innerPattern = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*\}\}/g;
    while ((innerMatch = innerPattern.exec(innerContent)) !== null) {
      const varName = innerMatch[1];
      if (!varName.endsWith('.end') && !varName.endsWith('.each')) {
        arrayInnerVars.add(varName);
      }
    }
  }

  // Second pass: find all top-level variables (excluding array inner vars)
  VARIABLE_PATTERN.lastIndex = 0;
  let match;
  while ((match = VARIABLE_PATTERN.exec(sfdtString)) !== null) {
    const fullName = match[1];
    if (fullName.endsWith('.each') || fullName.endsWith('.end')) continue;
    if (fullName.includes('.')) continue;

    // Skip variables that only appear inside array loops
    if (arrayInnerVars.has(fullName) && !found.has(fullName)) continue;
    // If it's already registered as an array, skip
    if (found.has(fullName) && found.get(fullName)!.isArray) continue;

    if (!found.has(fullName)) {
      found.set(fullName, { name: fullName, isArray: false });
    }
  }

  return Array.from(found.values());
}
