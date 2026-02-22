export interface SfdtInline {
  characterFormat?: Record<string, unknown>;
  text?: string;
  [key: string]: unknown;
}

export interface SfdtBlock {
  paragraphFormat?: Record<string, unknown>;
  characterFormat?: Record<string, unknown>;
  inlines?: SfdtInline[];
  rows?: SfdtTableRow[];
  [key: string]: unknown;
}

export interface SfdtTableRow {
  cells?: SfdtTableCell[];
  [key: string]: unknown;
}

export interface SfdtTableCell {
  blocks?: SfdtBlock[];
  [key: string]: unknown;
}

export interface SfdtSection {
  sectionFormat?: Record<string, unknown>;
  blocks?: SfdtBlock[];
  headersFooters?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SfdtDocument {
  sections?: SfdtSection[];
  characterFormat?: Record<string, unknown>;
  paragraphFormat?: Record<string, unknown>;
  defaultTabWidth?: number;
  formatting?: boolean;
  protectionType?: string;
  enforcement?: boolean;
  dontUseHTMLParagraphAutoSpacing?: boolean;
  optimizeSfdt?: boolean;
  [key: string]: unknown;
}

export function isSfdtDocument(obj: unknown): obj is SfdtDocument {
  return typeof obj === 'object' && obj !== null && 'sections' in obj;
}

export function isSfdtBlock(obj: unknown): obj is SfdtBlock {
  return typeof obj === 'object' && obj !== null;
}
