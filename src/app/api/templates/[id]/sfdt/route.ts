import { NextResponse } from 'next/server';
import { getTemplateSfdt, updateTemplateSfdt } from '@/lib/storage/template-store';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sfdt = await getTemplateSfdt(id);
  if (sfdt === null) {
    return NextResponse.json({ error: 'Template SFDT not found' }, { status: 404 });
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
  const updated = await updateTemplateSfdt(id, body);
  if (!updated) {
    return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
