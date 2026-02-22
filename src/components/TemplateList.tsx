'use client';

import { TemplateMetadata } from '@/lib/types/template';

interface Props {
  templates: TemplateMetadata[];
  selectedId?: string;
  onSelect: (template: TemplateMetadata) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
}

export function TemplateList({ templates, selectedId, onSelect, onDelete, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="p-4 text-sm text-gray-400">Loading templates...</div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400">No templates yet. Import a DOCX to get started.</div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200">
      {templates.map((template) => (
        <li
          key={template.id}
          className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
            selectedId === template.id
              ? 'bg-blue-50 border-l-2 border-blue-500'
              : 'hover:bg-gray-50'
          }`}
          onClick={() => onSelect(template)}
        >
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-gray-900 truncate">
              {template.name}
            </div>
            <div className="text-xs text-gray-500 truncate">
              {template.originalFilename}
            </div>
          </div>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(template.id);
              }}
              className="ml-2 text-xs text-red-400 hover:text-red-600 shrink-0"
            >
              Delete
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
