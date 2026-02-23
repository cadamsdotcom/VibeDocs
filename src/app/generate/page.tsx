'use client';

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { useTemplates } from '@/lib/hooks/useTemplates';
import { TemplateList } from '@/components/TemplateList';
import { VariableInputPanel } from '@/components/panels/VariableInputPanel';
import { DynamicDocumentPreview } from '@/lib/syncfusion/dynamic-preview';
import { DocumentPreviewHandle } from '@/components/editor/DocumentPreviewWrapper';
import { TemplateMetadata } from '@/lib/types/template';
import { detectVariables, DetectedVariable } from '@/lib/template-engine/variable-detector';
import { processTemplate } from '@/lib/template-engine/processor';

export default function GeneratePage() {
  const { templates, isLoading } = useTemplates();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateMetadata | null>(null);
  const [templateSfdt, setTemplateSfdt] = useState<string>('');
  const [detectedVars, setDetectedVars] = useState<DetectedVariable[]>([]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [generating, setGenerating] = useState(false);
  const [prefilling, setPrefilling] = useState(false);

  const resultPreviewRef = useRef<DocumentPreviewHandle>(null);

  const dirty = useMemo(() => {
    return Object.values(values).some((v) => {
      if (typeof v === 'string' && v !== '') return true;
      if (Array.isArray(v) && v.length > 0) return true;
      return false;
    });
  }, [values]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const handleSelect = useCallback(async (template: TemplateMetadata) => {
    // Ignore click on already-selected template
    if (selectedTemplate?.id === template.id) return;

    // Warn if there are filled-in values
    if (dirty && !confirm('You have unsaved variable values. Switch template?')) return;

    setSelectedTemplate(template);
    setValues({});
    const res = await fetch(`/api/templates/${template.id}/sfdt`);
    if (res.ok) {
      const sfdt = await res.text();
      setTemplateSfdt(sfdt);

      // Detect variables from raw SFDT string
      const vars = detectVariables(sfdt);
      setDetectedVars(vars);
    }
  }, [selectedTemplate, dirty]);

  // Live preview: re-process whenever values change (debounced to avoid focus loss)
  // Only substitute variables that have non-empty values; leave others as {{ varName }}
  useEffect(() => {
    if (!templateSfdt) return;
    const timer = setTimeout(() => {
      try {
        // Filter out empty string values so they stay as {{ varName }} in the preview
        const nonEmptyValues: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(values)) {
          if (typeof val === 'string' && val === '') continue;
          if (Array.isArray(val)) {
            nonEmptyValues[key] = val;
          } else if (val !== undefined && val !== '') {
            nonEmptyValues[key] = val;
          }
        }
        const processed = processTemplate(templateSfdt, nonEmptyValues);
        resultPreviewRef.current?.open(processed);
      } catch {
        resultPreviewRef.current?.open(templateSfdt);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [templateSfdt, values]);

  const handleGenerate = useCallback(async () => {
    if (!selectedTemplate || !templateSfdt) return;
    setGenerating(true);
    try {
      // For final generation, also skip empty values
      const nonEmptyValues: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(values)) {
        if (typeof val === 'string' && val === '') continue;
        if (Array.isArray(val)) {
          nonEmptyValues[key] = val;
        } else if (val !== undefined && val !== '') {
          nonEmptyValues[key] = val;
        }
      }
      const processed = processTemplate(templateSfdt, nonEmptyValues);
      const name = `${selectedTemplate.name} - ${new Date().toLocaleString()}`;
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          templateId: selectedTemplate.id,
          sfdtContent: processed,
        }),
      });
      if (res.ok) {
        alert('Document generated successfully!');
      } else {
        alert('Failed to generate document');
      }
    } finally {
      setGenerating(false);
    }
  }, [selectedTemplate, templateSfdt, values]);

  const handlePrefill = useCallback(async () => {
    setPrefilling(true);
    try {
      const res = await fetch('/api/ai/extract', { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'AI extraction failed');
        return;
      }
      const extracted = await res.json();
      // Merge non-empty results into current values (don't overwrite with empty strings)
      setValues((prev) => {
        const merged = { ...prev };
        for (const [key, val] of Object.entries(extracted)) {
          if (typeof val === 'string' && val !== '') {
            merged[key] = val;
          } else if (Array.isArray(val) && val.length > 0) {
            merged[key] = val;
          }
        }
        return merged;
      });
    } catch {
      alert('AI extraction failed. Check your connection and API key.');
    } finally {
      setPrefilling(false);
    }
  }, []);

  return (
    <div className="flex h-full">
      {/* Left: Template list */}
      <div className="w-72 border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">Select Template</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <TemplateList
            templates={templates}
            selectedId={selectedTemplate?.id}
            onSelect={handleSelect}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Middle: Variable inputs */}
      <div className="w-64 border-r border-gray-200 flex flex-col shrink-0">
        <VariableInputPanel
          detectedVariables={detectedVars}
          values={values}
          onChange={setValues}
        />
        {selectedTemplate && (
          <div className="p-3 border-t border-gray-200 space-y-2">
            <button
              onClick={handlePrefill}
              disabled={prefilling}
              className="w-full px-4 py-2 text-sm bg-emerald-500 text-white rounded hover:bg-emerald-600 disabled:opacity-50 transition-colors"
            >
              {prefilling ? 'Pre-filling...' : 'Pre-fill with AI'}
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full px-4 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {generating ? 'Generating...' : 'Generate Document'}
            </button>
          </div>
        )}
      </div>

      {/* Right: Result preview */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-2 border-b border-gray-200 bg-gray-50">
          <span className="text-sm text-gray-600">Preview</span>
        </div>
        <div className="flex-1">
          {selectedTemplate ? (
            <DynamicDocumentPreview ref={resultPreviewRef} height="100%" />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center h-full text-gray-400">
              <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <p className="text-lg font-medium">Select a template</p>
              <p className="text-sm text-gray-300 mt-1">Choose a template and fill in variables to preview</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
