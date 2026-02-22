'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useTemplates } from '@/lib/hooks/useTemplates';
import { TemplateList } from '@/components/TemplateList';
import { VariableTreePanel } from '@/components/panels/VariableTreePanel';
import { DynamicDocumentEditor } from '@/lib/syncfusion/dynamic-editor';
import { DocumentEditorHandle } from '@/components/editor/DocumentEditorWrapper';
import { TemplateMetadata } from '@/lib/types/template';

export default function TemplatesPage() {
  const { templates, isLoading, mutate } = useTemplates();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateMetadata | null>(null);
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

  const handleSelect = useCallback(
    async (template: TemplateMetadata) => {
      if (!confirmUnsaved()) return;
      setSelectedTemplate(template);
      setDirty(false);
      const res = await fetch(`/api/templates/${template.id}/sfdt`);
      if (res.ok) {
        const sfdt = await res.text();
        editorRef.current?.open(sfdt);
      }
    },
    [confirmUnsaved]
  );

  const handleSave = useCallback(async () => {
    if (!selectedTemplate || !editorRef.current) return;
    setSaving(true);
    try {
      const sfdt = editorRef.current.serialize();
      await fetch(`/api/templates/${selectedTemplate.id}/sfdt`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: sfdt,
      });
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [selectedTemplate]);

  const handleNewBlank = useCallback(async () => {
    if (!confirmUnsaved()) return;
    const name = prompt('Template name:');
    if (!name) return;

    const blankSfdt = JSON.stringify({
      sections: [{
        blocks: [{
          inlines: [{ text: '' }],
        }],
        sectionFormat: {
          pageWidth: 612,
          pageHeight: 792,
          leftMargin: 72,
          rightMargin: 72,
          topMargin: 72,
          bottomMargin: 72,
          headerDistance: 36,
          footerDistance: 36,
        },
      }],
      defaultTabWidth: 36,
      formatting: false,
      protectionType: 'NoProtection',
      enforcement: false,
      dontUseHTMLParagraphAutoSpacing: false,
    });

    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        originalFilename: `${name}.docx`,
        sfdtContent: blankSfdt,
      }),
    });

    if (res.ok) {
      const template = await res.json();
      mutate();
      setDirty(false);
      handleSelect(template);
    }
  }, [mutate, handleSelect, confirmUnsaved]);

  const handleImport = useCallback(async () => {
    if (!confirmUnsaved()) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.docx';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/templates/import', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const template = await res.json();
        mutate();
        setDirty(false);
        handleSelect(template);
      } else {
        alert('Failed to import template');
      }
    };
    input.click();
  }, [mutate, handleSelect, confirmUnsaved]);

  const handleInsertVariable = useCallback((tag: string) => {
    editorRef.current?.insertText(tag);
    setDirty(true);
  }, []);

  const handleContentChange = useCallback(() => {
    if (selectedTemplate) {
      setDirty(true);
    }
  }, [selectedTemplate]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm('Delete this template?')) return;
      await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      if (selectedTemplate?.id === id) {
        setSelectedTemplate(null);
        setDirty(false);
      }
      mutate();
    },
    [selectedTemplate, mutate]
  );

  return (
    <div className="flex h-full">
      {/* Left: Template list */}
      <div className="w-72 border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-3 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Templates</h2>
          <div className="flex gap-2">
            <button
              onClick={handleNewBlank}
              className="px-3 py-1.5 text-xs bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
            >
              New Blank
            </button>
            <button
              onClick={handleImport}
              className="px-3 py-1.5 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            >
              Import DOCX
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <TemplateList
            templates={templates}
            selectedId={selectedTemplate?.id}
            onSelect={handleSelect}
            onDelete={handleDelete}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Middle: Variable tree */}
      <div className="w-52 border-r border-gray-200 shrink-0">
        <VariableTreePanel onInsert={handleInsertVariable} />
      </div>

      {/* Right: Editable editor or empty state */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedTemplate ? (
          <>
            <div className="p-2 border-b border-gray-200 flex items-center justify-between bg-gray-50 shrink-0 z-10">
              <span className="text-sm text-gray-600 truncate">
                {selectedTemplate.name}
                {dirty && <span className="text-orange-500 ml-1">*</span>}
              </span>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-1.5 text-xs bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 ml-2"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <DynamicDocumentEditor ref={editorRef} height="100%" onContentChange={handleContentChange} enableVariableAutocomplete />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-lg font-medium text-gray-400">No template selected</p>
            <p className="text-sm text-gray-300 mt-1">Choose a template from the list or create a new one</p>
          </div>
        )}
      </div>
    </div>
  );
}
