import path from 'path';
import { VariableDef, DEFAULT_VARIABLE_DEFINITIONS } from '@/lib/variables/definitions';
import { readJson, writeJson, fileExists, getVariablesDir } from './fs-helpers';

function definitionsPath(): string {
  return path.join(getVariablesDir(), 'definitions.json');
}

export async function getDefinitions(): Promise<Record<string, VariableDef>> {
  const fp = definitionsPath();
  if (await fileExists(fp)) {
    return readJson<Record<string, VariableDef>>(fp);
  }
  // Seed from defaults on first access
  await writeJson(fp, DEFAULT_VARIABLE_DEFINITIONS);
  return { ...DEFAULT_VARIABLE_DEFINITIONS };
}

export async function saveDefinitions(defs: Record<string, VariableDef>): Promise<void> {
  await writeJson(definitionsPath(), defs);
}
