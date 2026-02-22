'use client';

import { DocumentMetadata } from '@/lib/types/document';

interface Props {
  documents: DocumentMetadata[];
  selectedId?: string;
  onSelect: (doc: DocumentMetadata) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
}

export function DocumentList({ documents, selectedId, onSelect, onDelete, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="p-4 text-sm text-gray-400">Loading documents...</div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400">No documents yet. Generate one from a template.</div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200">
      {documents.map((doc) => (
        <li
          key={doc.id}
          className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
            selectedId === doc.id
              ? 'bg-blue-50 border-l-2 border-blue-500'
              : 'hover:bg-gray-50'
          }`}
          onClick={() => onSelect(doc)}
        >
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-gray-900 truncate">
              {doc.name}
            </div>
            <div className="text-xs text-gray-500">
              {new Date(doc.createdAt).toLocaleDateString()}
            </div>
          </div>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(doc.id);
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
