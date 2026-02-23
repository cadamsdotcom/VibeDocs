import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { SourceMetadata } from '@/lib/types/source';
import { readJson, writeJson, deleteFile, fileExists, getSourcesDir, writeBuffer, readBuffer } from './fs-helpers';

function metadataPath(): string {
  return path.join(getSourcesDir(), 'metadata.json');
}

function blobPath(id: string, extension: string): string {
  return path.join(getSourcesDir(), `${id}${extension}`);
}

export async function listSources(): Promise<SourceMetadata[]> {
  const fp = metadataPath();
  if (await fileExists(fp)) {
    return readJson<SourceMetadata[]>(fp);
  }
  return [];
}

export async function getSource(id: string): Promise<SourceMetadata | null> {
  const sources = await listSources();
  return sources.find((s) => s.id === id) || null;
}

export async function createSource(
  name: string,
  mimeType: string,
  extension: string,
  buffer: Buffer
): Promise<SourceMetadata> {
  const sources = await listSources();
  const source: SourceMetadata = {
    id: uuidv4(),
    name,
    mimeType,
    extension,
    createdAt: new Date().toISOString(),
  };
  sources.push(source);
  await writeJson(metadataPath(), sources);
  await writeBuffer(blobPath(source.id, extension), buffer);
  return source;
}

export async function deleteSource(id: string): Promise<boolean> {
  const sources = await listSources();
  const index = sources.findIndex((s) => s.id === id);
  if (index === -1) return false;
  const source = sources[index];
  sources.splice(index, 1);
  await writeJson(metadataPath(), sources);
  await deleteFile(blobPath(id, source.extension));
  return true;
}

export async function getSourceBuffer(id: string): Promise<Buffer | null> {
  const source = await getSource(id);
  if (!source) return null;
  try {
    return await readBuffer(blobPath(id, source.extension));
  } catch {
    return null;
  }
}
