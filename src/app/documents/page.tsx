'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useDocuments } from '@/lib/hooks/useDocuments';
import { DocumentList } from '@/components/DocumentList';
import { DynamicDocumentEditor } from '@/lib/syncfusion/dynamic-editor';
import { DocumentEditorHandle } from '@/components/editor/DocumentEditorWrapper';
import { DocumentMetadata } from '@/lib/types/document';

export default function DocumentsPage() {
  const { documents, isLoading, mutate } = useDocuments();
  const [selectedDoc, setSelectedDoc] = useState<DocumentMetadata | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const editorRef = useRef<DocumentEditorHandle>(null);

  // Warn on browser navigation / tab close with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const confirmUnsaved = useCallback(() => {
    if (dirty) {
      return confirm('You have unsaved changes. Discard them?');
    }
    return true;
  }, [dirty]);

  const handleSelect = useCallback(async (doc: DocumentMetadata) => {
    if (!confirmUnsaved()) return;
    setSelectedDoc(doc);
    setDirty(false);
    const res = await fetch(`/api/documents/${doc.id}/sfdt`);
    if (res.ok) {
      const sfdt = await res.text();
      editorRef.current?.open(sfdt);
    }
  }, [confirmUnsaved]);

  const handleSave = useCallback(async () => {
    if (!selectedDoc || !editorRef.current) return;
    setSaving(true);
    try {
      const sfdt = editorRef.current.serialize();
      await fetch(`/api/documents/${selectedDoc.id}/sfdt`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: sfdt,
      });
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [selectedDoc]);

  const handleDownload = useCallback(async () => {
    if (!editorRef.current || !selectedDoc) return;
    const blob = await editorRef.current.saveAsBlob('Docx');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedDoc.name}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  }, [selectedDoc]);

  const handleContentChange = useCallback(() => {
    if (selectedDoc) {
      setDirty(true);
    }
  }, [selectedDoc]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm('Delete this document?')) return;
      await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      if (selectedDoc?.id === id) {
        setSelectedDoc(null);
        setDirty(false);
      }
      mutate();
    },
    [selectedDoc, mutate]
  );

  return (
    <div className="flex h-full">
      {/* Left: Document list */}
      <div className="w-72 border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">Generated Documents</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <DocumentList
            documents={documents}
            selectedId={selectedDoc?.id}
            onSelect={handleSelect}
            onDelete={handleDelete}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Right: Editor or empty state */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedDoc ? (
          <>
            <div className="p-2 border-b border-gray-200 flex items-center justify-between bg-gray-50 shrink-0 z-10">
              <span className="text-sm text-gray-600 truncate">
                {selectedDoc.name}
                {dirty && <span className="text-orange-500 ml-1">*</span>}
              </span>
              <div className="flex gap-2 shrink-0 ml-2">
                <button
                  onClick={handleDownload}
                  className="px-4 py-1.5 text-xs bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                >
                  Download DOCX
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-1.5 text-xs bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              <DynamicDocumentEditor ref={editorRef} height="100%" onContentChange={handleContentChange} />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V9a2 2 0 012-2h2a2 2 0 012 2v9a2 2 0 01-2 2h-2z" />
            </svg>
            <p className="text-lg font-medium text-gray-400">No document selected</p>
            <p className="text-sm text-gray-300 mt-1">Choose a document from the list to view and edit</p>
          </div>
        )}
      </div>
    </div>
  );
}
