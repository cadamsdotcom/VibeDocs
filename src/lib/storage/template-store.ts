import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { TemplateMetadata } from '@/lib/types/template';
import { readJson, writeJson, readText, writeText, deleteFile, getTemplatesDir } from './fs-helpers';

function metadataPath(): string {
  return path.join(getTemplatesDir(), 'metadata.json');
}

function sfdtPath(id: string): string {
  return path.join(getTemplatesDir(), `${id}.sfdt`);
}

export async function listTemplates(): Promise<TemplateMetadata[]> {
  return readJson<TemplateMetadata[]>(metadataPath());
}

export async function getTemplate(id: string): Promise<TemplateMetadata | null> {
  const templates = await listTemplates();
  return templates.find((t) => t.id === id) || null;
}

export async function createTemplate(
  name: string,
  originalFilename: string,
  sfdtContent: string
): Promise<TemplateMetadata> {
  const templates = await listTemplates();
  const now = new Date().toISOString();
  const template: TemplateMetadata = {
    id: uuidv4(),
    name,
    originalFilename,
    createdAt: now,
    updatedAt: now,
  };
  templates.push(template);
  await writeJson(metadataPath(), templates);
  await writeText(sfdtPath(template.id), sfdtContent);
  return template;
}

export async function deleteTemplate(id: string): Promise<boolean> {
  const templates = await listTemplates();
  const index = templates.findIndex((t) => t.id === id);
  if (index === -1) return false;
  templates.splice(index, 1);
  await writeJson(metadataPath(), templates);
  await deleteFile(sfdtPath(id));
  return true;
}

export async function getTemplateSfdt(id: string): Promise<string | null> {
  try {
    return await readText(sfdtPath(id));
  } catch {
    return null;
  }
}

export async function updateTemplateSfdt(id: string, sfdtContent: string): Promise<boolean> {
  const template = await getTemplate(id);
  if (!template) return false;
  await writeText(sfdtPath(id), sfdtContent);
  // Update the updatedAt timestamp
  const templates = await listTemplates();
  const t = templates.find((t) => t.id === id);
  if (t) {
    t.updatedAt = new Date().toISOString();
    await writeJson(metadataPath(), templates);
  }
  return true;
}
