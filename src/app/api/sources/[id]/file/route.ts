import { NextResponse } from 'next/server';
import { getSource, getSourceBuffer } from '@/lib/storage/source-store';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const source = await getSource(id);
  if (!source) {
    return NextResponse.json({ error: 'Source not found' }, { status: 404 });
  }

  const buffer = await getSourceBuffer(id);
  if (!buffer) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': source.mimeType,
      'Content-Disposition': `inline; filename="${source.name}"`,
    },
  });
}
