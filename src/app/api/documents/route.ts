import { NextResponse } from 'next/server';
import { listDocuments, createDocument } from '@/lib/storage/document-store';

export async function GET() {
  const documents = await listDocuments();
  return NextResponse.json(documents);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, templateId, sfdtContent } = body;
  if (!name || !templateId || !sfdtContent) {
    return NextResponse.json(
      { error: 'name, templateId, and sfdtContent are required' },
      { status: 400 }
    );
  }
  const doc = await createDocument(name, templateId, sfdtContent);
  return NextResponse.json(doc, { status: 201 });
}
