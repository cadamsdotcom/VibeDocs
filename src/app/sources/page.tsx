'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useSources } from '@/lib/hooks/useSources';
import { SourceList } from '@/components/SourceList';
import { SourceMetadata, ALLOWED_SOURCE_TYPES } from '@/lib/types/source';

const acceptExtensions = Object.keys(ALLOWED_SOURCE_TYPES).join(',');

export default function SourcesPage() {
  const { sources, isLoading, mutate } = useSources();
  const [selected, setSelected] = useState<SourceMetadata | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/sources', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const newSource = await res.json();
        await mutate();
        setSelected(newSource);
      } else {
        const data = await res.json();
        alert(data.error || 'Upload failed');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [mutate]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Delete this source document?')) return;
    const res = await fetch(`/api/sources/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await mutate();
      if (selected?.id === id) setSelected(null);
    }
  }, [mutate, selected]);

  return (
    <div className="flex h-full">
      {/* Left: Source list */}
      <div className="w-72 border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-3 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Source Documents</h2>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptExtensions}
            onChange={handleUpload}
            className="hidden"
          />
        </div>
        <div className="flex-1 overflow-y-auto">
          <SourceList
            sources={sources}
            selectedId={selected?.id}
            onSelect={setSelected}
            onDelete={handleDelete}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Right: Preview */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-2 border-b border-gray-200 bg-gray-50">
          <span className="text-sm text-gray-600">
            {selected ? selected.name : 'Preview'}
          </span>
        </div>
        <div className="flex-1 overflow-auto">
          {selected ? (
            <SourcePreview source={selected} />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center h-full text-gray-400">
              <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <p className="text-lg font-medium">No source selected</p>
              <p className="text-sm text-gray-300 mt-1">Upload or select a source document to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SourcePreview({ source }: { source: SourceMetadata }) {
  const fileUrl = `/api/sources/${source.id}/file`;

  if (source.mimeType.startsWith('image/')) {
    return (
      <div className="p-4 flex items-center justify-center h-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fileUrl} alt={source.name} className="max-w-full max-h-full object-contain" />
      </div>
    );
  }

  if (source.mimeType === 'application/pdf') {
    return (
      <iframe src={fileUrl} className="w-full h-full" title={source.name} />
    );
  }

  if (source.mimeType === 'text/plain') {
    return <TextPreview url={fileUrl} />;
  }

  // DOCX and other unsupported preview types
  return (
    <div className="flex flex-col items-center justify-center h-full text-gray-400">
      <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p className="text-lg font-medium">Preview not available</p>
      <p className="text-sm text-gray-300 mt-1">{source.extension.toUpperCase()} files cannot be previewed directly</p>
    </div>
  );
}

function TextPreview({ url }: { url: string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    fetch(url)
      .then((res) => res.text())
      .then(setText)
      .catch(() => setText('Failed to load text content.'));
  }, [url]);

  if (text === null) {
    return <div className="p-4 text-sm text-gray-400">Loading...</div>;
  }

  return (
    <pre className="p-4 text-sm text-gray-800 whitespace-pre-wrap font-mono overflow-auto h-full">
      {text}
    </pre>
  );
}
