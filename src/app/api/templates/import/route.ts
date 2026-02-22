import { NextResponse } from 'next/server';
import { createTemplate } from '@/lib/storage/template-store';

const SYNCFUSION_IMPORT_URL =
  'https://services.syncfusion.com/react/production/api/documenteditor/Import';

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file) {
    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
  }

  // Proxy the DOCX to Syncfusion's conversion service
  const proxyForm = new FormData();
  proxyForm.append('files', file);

  const response = await fetch(SYNCFUSION_IMPORT_URL, {
    method: 'POST',
    body: proxyForm,
  });

  if (!response.ok) {
    const errorText = await response.text();
    return NextResponse.json(
      { error: 'Failed to convert DOCX', details: errorText },
      { status: 502 }
    );
  }

  const sfdtContent = await response.text();

  // Derive template name from filename (strip extension)
  const originalFilename = file.name;
  const name = originalFilename.replace(/\.[^/.]+$/, '');

  const template = await createTemplate(name, originalFilename, sfdtContent);
  return NextResponse.json(template, { status: 201 });
}
