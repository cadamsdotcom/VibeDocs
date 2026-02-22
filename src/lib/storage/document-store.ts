import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { DocumentMetadata } from '@/lib/types/document';
import { readJson, writeJson, readText, writeText, deleteFile, getDocumentsDir } from './fs-helpers';

function metadataPath(): string {
  return path.join(getDocumentsDir(), 'metadata.json');
}

function sfdtPath(id: string): string {
  return path.join(getDocumentsDir(), `${id}.sfdt`);
}

export async function listDocuments(): Promise<DocumentMetadata[]> {
  return readJson<DocumentMetadata[]>(metadataPath());
}

export async function getDocument(id: string): Promise<DocumentMetadata | null> {
  const documents = await listDocuments();
  return documents.find((d) => d.id === id) || null;
}

export async function createDocument(
  name: string,
  templateId: string,
  sfdtContent: string
): Promise<DocumentMetadata> {
  const documents = await listDocuments();
  const now = new Date().toISOString();
  const doc: DocumentMetadata = {
    id: uuidv4(),
    name,
    templateId,
    createdAt: now,
    updatedAt: now,
  };
  documents.push(doc);
  await writeJson(metadataPath(), documents);
  await writeText(sfdtPath(doc.id), sfdtContent);
  return doc;
}

export async function deleteDocument(id: string): Promise<boolean> {
  const documents = await listDocuments();
  const index = documents.findIndex((d) => d.id === id);
  if (index === -1) return false;
  documents.splice(index, 1);
  await writeJson(metadataPath(), documents);
  await deleteFile(sfdtPath(id));
  return true;
}

export async function getDocumentSfdt(id: string): Promise<string | null> {
  try {
    return await readText(sfdtPath(id));
  } catch {
    return null;
  }
}

export async function updateDocumentSfdt(id: string, sfdtContent: string): Promise<boolean> {
  const doc = await getDocument(id);
  if (!doc) return false;
  await writeText(sfdtPath(id), sfdtContent);
  const documents = await listDocuments();
  const d = documents.find((d) => d.id === id);
  if (d) {
    d.updatedAt = new Date().toISOString();
    await writeJson(metadataPath(), documents);
  }
  return true;
}
