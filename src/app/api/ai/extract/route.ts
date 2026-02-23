import { NextResponse } from 'next/server';
import { listSources } from '@/lib/storage/source-store';
import { getDefinitions } from '@/lib/storage/variable-store';
import { extractVariables } from '@/lib/ai/gemini';

export async function POST() {
  try {
    const sources = await listSources();
    if (sources.length === 0) {
      return NextResponse.json(
        { error: 'No source documents found. Upload at least one source document first.' },
        { status: 400 }
      );
    }

    const definitions = await getDefinitions();

    if (Object.keys(definitions).length === 0) {
      return NextResponse.json(
        { error: 'No variables defined. Add variables on the Variables page first.' },
        { status: 400 }
      );
    }

    const result = await extractVariables(sources, definitions);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: `AI extraction failed: ${message}` }, { status: 500 });
  }
}
