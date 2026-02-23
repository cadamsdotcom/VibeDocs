import path from 'path';
import { readJson, writeJson, fileExists, getVariablesDir } from './fs-helpers';

function valuesPath(): string {
  return path.join(getVariablesDir(), 'values.json');
}

export async function getValues(): Promise<Record<string, unknown>> {
  const fp = valuesPath();
  if (await fileExists(fp)) {
    return readJson<Record<string, unknown>>(fp);
  }
  return {};
}

export async function saveValues(values: Record<string, unknown>): Promise<void> {
  await writeJson(valuesPath(), values);
}
