import { NextResponse } from 'next/server';
import { listTemplates, createTemplate } from '@/lib/storage/template-store';

export async function GET() {
  const templates = await listTemplates();
  return NextResponse.json(templates);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, originalFilename, sfdtContent } = body;
  if (!name || !sfdtContent) {
    return NextResponse.json({ error: 'name and sfdtContent are required' }, { status: 400 });
  }
  const template = await createTemplate(name, originalFilename || name, sfdtContent);
  return NextResponse.json(template, { status: 201 });
}
