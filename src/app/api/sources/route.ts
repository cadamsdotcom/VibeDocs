import { NextResponse } from 'next/server';
import path from 'path';
import { listSources, createSource } from '@/lib/storage/source-store';
import { ALLOWED_SOURCE_TYPES } from '@/lib/types/source';

export async function GET() {
  const sources = await listSources();
  return NextResponse.json(sources);
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  const extension = path.extname(file.name).toLowerCase();
  const allowedMime = ALLOWED_SOURCE_TYPES[extension];

  if (!allowedMime) {
    return NextResponse.json(
      { error: `File type "${extension}" is not supported. Allowed: ${Object.keys(ALLOWED_SOURCE_TYPES).join(', ')}` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const source = await createSource(file.name, allowedMime, extension, buffer);
  return NextResponse.json(source, { status: 201 });
}
