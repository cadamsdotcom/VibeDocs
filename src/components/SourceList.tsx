'use client';

import { SourceMetadata } from '@/lib/types/source';

interface Props {
  sources: SourceMetadata[];
  selectedId?: string;
  onSelect: (source: SourceMetadata) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
}

const extensionColors: Record<string, string> = {
  '.pdf': 'bg-red-100 text-red-700',
  '.txt': 'bg-gray-100 text-gray-700',
  '.png': 'bg-purple-100 text-purple-700',
  '.jpg': 'bg-purple-100 text-purple-700',
  '.jpeg': 'bg-purple-100 text-purple-700',
  '.docx': 'bg-blue-100 text-blue-700',
};

export function SourceList({ sources, selectedId, onSelect, onDelete, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="p-4 text-sm text-gray-400">Loading sources...</div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400">No source documents yet. Upload a file to get started.</div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200">
      {sources.map((source) => (
        <li
          key={source.id}
          className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
            selectedId === source.id
              ? 'bg-blue-50 border-l-2 border-blue-500'
              : 'hover:bg-gray-50'
          }`}
          onClick={() => onSelect(source)}
        >
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${extensionColors[source.extension] || 'bg-gray-100 text-gray-700'}`}>
              {source.extension.replace('.', '').toUpperCase()}
            </span>
            <div className="text-sm font-medium text-gray-900 truncate">
              {source.name}
            </div>
          </div>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(source.id);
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
