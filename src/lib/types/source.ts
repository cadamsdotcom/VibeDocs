export interface SourceMetadata {
  id: string;
  name: string;
  mimeType: string;
  extension: string;
  createdAt: string;
}

export const ALLOWED_SOURCE_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
