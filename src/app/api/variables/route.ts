import { NextResponse } from 'next/server';
import { getDefinitions, saveDefinitions } from '@/lib/storage/variable-store';
import { VariableDef } from '@/lib/variables/definitions';

export async function GET() {
  const definitions = await getDefinitions();
  return NextResponse.json(definitions);
}

const VALID_NAME = /^[a-zA-Z_]\w*$/;

function validateDefinitions(
  defs: unknown
): defs is Record<string, VariableDef> {
  if (typeof defs !== 'object' || defs === null || Array.isArray(defs)) {
    return false;
  }
  for (const [name, def] of Object.entries(defs as Record<string, unknown>)) {
    if (!VALID_NAME.test(name)) return false;
    if (!validateDef(def)) return false;
  }
  return true;
}

function validateDef(def: unknown): def is VariableDef {
  if (typeof def !== 'object' || def === null) return false;
  const d = def as Record<string, unknown>;
  // Optional prompt field must be a string if present
  if ('prompt' in d && d.prompt !== undefined && typeof d.prompt !== 'string') return false;
  if (d.type === 'string') return true;
  if (d.type === 'array') {
    if (typeof d.properties !== 'object' || d.properties === null || Array.isArray(d.properties)) {
      return false;
    }
    for (const [propName, propDef] of Object.entries(d.properties as Record<string, unknown>)) {
      if (!VALID_NAME.test(propName)) return false;
      if (!validateDef(propDef)) return false;
    }
    return true;
  }
  return false;
}

export async function PUT(request: Request) {
  const body = await request.json();
  if (!validateDefinitions(body)) {
    return NextResponse.json(
      { error: 'Invalid variable definitions. Names must match /^[a-zA-Z_]\\w*$/ and types must be "string" or "array".' },
      { status: 400 }
    );
  }
  await saveDefinitions(body);
  return NextResponse.json(body);
}
