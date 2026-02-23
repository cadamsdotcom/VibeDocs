import { NextResponse } from 'next/server';
import { deleteSource } from '@/lib/storage/source-store';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const deleted = await deleteSource(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Source not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
