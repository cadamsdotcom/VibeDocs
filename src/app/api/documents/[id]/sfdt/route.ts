import { NextResponse } from 'next/server';
import { getDocumentSfdt, updateDocumentSfdt } from '@/lib/storage/document-store';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sfdt = await getDocumentSfdt(id);
  if (sfdt === null) {
    return NextResponse.json({ error: 'Document SFDT not found' }, { status: 404 });
  }
  return new NextResponse(sfdt, {
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.text();
  const updated = await updateDocumentSfdt(id, body);
  if (!updated) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
