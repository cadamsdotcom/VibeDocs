import { NextResponse } from 'next/server';
import { getValues, saveValues } from '@/lib/storage/values-store';

export async function GET() {
  const values = await getValues();
  return NextResponse.json(values);
}

export async function PUT(request: Request) {
  const body = await request.json();
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Body must be a JSON object.' },
      { status: 400 }
    );
  }
  await saveValues(body);
  return NextResponse.json(body);
}
