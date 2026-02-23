'use client';

import { useState, useCallback, useEffect } from 'react';
import { useVariables } from '@/lib/hooks/useVariables';
import { useValues } from '@/lib/hooks/useValues';
import { useAutosave } from '@/lib/hooks/useAutosave';
import { SaveStatus } from '@/components/SaveStatus';
import { VariableDef } from '@/lib/variables/definitions';

export default function ExtractPage() {
  const { definitions, isLoading: defsLoading } = useVariables();
  const { values: persistedValues, isLoading: valsLoading, mutate } = useValues();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [extractingAll, setExtractingAll] = useState(false);
  const [extractingVar, setExtractingVar] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Seed local state from persisted values once loaded
  useEffect(() => {
    if (!valsLoading && !initialized) {
      setValues(persistedValues);
      setInitialized(true);
    }
  }, [valsLoading, persistedValues, initialized]);

  const updateValue = useCallback((key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }, []);

  const updateArrayItem = useCallback(
    (arrayName: string, index: number, prop: string, value: string) => {
      setValues((prev) => {
        const arr = [...((prev[arrayName] as Record<string, string>[]) || [])];
        arr[index] = { ...arr[index], [prop]: value };
        return { ...prev, [arrayName]: arr };
      });
      setDirty(true);
    },
    []
  );

  const addArrayItem = useCallback(
    (arrayName: string) => {
      const def = definitions[arrayName];
      if (def?.type === 'array') {
        setValues((prev) => {
          const arr = [...((prev[arrayName] as Record<string, string>[]) || [])];
          const empty: Record<string, string> = {};
          for (const prop of Object.keys(def.properties)) {
            empty[prop] = '';
          }
          arr.push(empty);
          return { ...prev, [arrayName]: arr };
        });
        setDirty(true);
      }
    },
    [definitions]
  );

  const removeArrayItem = useCallback((arrayName: string, index: number) => {
    setValues((prev) => {
      const arr = [...((prev[arrayName] as Record<string, string>[]) || [])];
      arr.splice(index, 1);
      return { ...prev, [arrayName]: arr };
    });
    setDirty(true);
  }, []);

  const handleExtractAll = useCallback(async () => {
    setExtractingAll(true);
    try {
      const res = await fetch('/api/ai/extract', { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'AI extraction failed');
        return;
      }
      const extracted = await res.json();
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
      setDirty(true);
    } catch {
      alert('AI extraction failed. Check your connection and API key.');
    } finally {
      setExtractingAll(false);
    }
  }, []);

  const handleExtractOne = useCallback(async (variableName: string) => {
    setExtractingVar(variableName);
    try {
      const res = await fetch('/api/ai/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variableName }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'AI extraction failed');
        return;
      }
      const extracted = await res.json();
      if (variableName in extracted) {
        setValues((prev) => ({ ...prev, [variableName]: extracted[variableName] }));
        setDirty(true);
      }
    } catch {
      alert('AI extraction failed. Check your connection and API key.');
    } finally {
      setExtractingVar(null);
    }
  }, []);

  const handleSave = useCallback(async () => {
    const res = await fetch('/api/values', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!res.ok) {
      alert('Failed to save values');
      return;
    }
    await mutate();
    setDirty(false);
  }, [values, mutate]);

  const { saving, lastSaved } = useAutosave(dirty, handleSave);

  // Unsaved changes warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  if (defsLoading || valsLoading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        Loading...
      </div>
    );
  }

  const varEntries = Object.entries(definitions);

  if (varEntries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <p className="text-lg font-medium">No variables defined</p>
        <p className="text-sm mt-1">Add variables on the Variables page first.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white shrink-0">
        <h1 className="text-lg font-semibold text-gray-900">Extract Source Data</h1>
        <div className="flex items-center gap-3">
          <SaveStatus saving={saving} lastSaved={lastSaved} />
          <button
            onClick={handleExtractAll}
            disabled={extractingAll || extractingVar !== null}
            className="px-4 py-2 text-sm bg-emerald-500 text-white rounded hover:bg-emerald-600 disabled:opacity-50 transition-colors"
          >
            {extractingAll ? 'Extracting...' : 'Pre-fill All with AI'}
          </button>
        </div>
      </div>

      {/* Variable cards */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {varEntries.map(([name, def]) => (
          <VariableCard
            key={name}
            name={name}
            def={def}
            value={values[name]}
            extracting={extractingVar === name}
            disabled={extractingAll || extractingVar !== null}
            onExtract={() => handleExtractOne(name)}
            onUpdateValue={(val) => updateValue(name, val)}
            onUpdateArrayItem={(i, prop, val) => updateArrayItem(name, i, prop, val)}
            onAddArrayItem={() => addArrayItem(name)}
            onRemoveArrayItem={(i) => removeArrayItem(name, i)}
          />
        ))}
      </div>
    </div>
  );
}

interface VariableCardProps {
  name: string;
  def: VariableDef;
  value: unknown;
  extracting: boolean;
  disabled: boolean;
  onExtract: () => void;
  onUpdateValue: (val: string) => void;
  onUpdateArrayItem: (index: number, prop: string, val: string) => void;
  onAddArrayItem: () => void;
  onRemoveArrayItem: (index: number) => void;
}

function VariableCard({
  name,
  def,
  value,
  extracting,
  disabled,
  onExtract,
  onUpdateValue,
  onUpdateArrayItem,
  onAddArrayItem,
  onRemoveArrayItem,
}: VariableCardProps) {
  const prompt = def.prompt;

  return (
    <div className="border border-gray-200 rounded-lg bg-white p-4">
      <div className="flex items-start justify-between mb-2">
        <div>
          <span className="text-sm font-semibold text-gray-900">{name}</span>
          <p className="text-xs text-gray-400 mt-0.5">
            {prompt || 'No prompt — AI will infer from variable name'}
          </p>
        </div>
        <button
          onClick={onExtract}
          disabled={disabled}
          className="shrink-0 ml-4 px-3 py-1 text-xs bg-emerald-50 text-emerald-600 border border-emerald-200 rounded hover:bg-emerald-100 disabled:opacity-50 transition-colors"
        >
          {extracting ? 'Extracting...' : 'Extract'}
        </button>
      </div>

      {def.type === 'array' ? (
        <ArrayValueEditor
          def={def}
          value={(value as Record<string, string>[]) || []}
          onUpdateItem={onUpdateArrayItem}
          onAddItem={onAddArrayItem}
          onRemoveItem={onRemoveArrayItem}
        />
      ) : (
        <input
          type="text"
          value={(value as string) || ''}
          onChange={(e) => onUpdateValue(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder={`Enter ${name}`}
        />
      )}
    </div>
  );
}

interface ArrayValueEditorProps {
  def: Extract<VariableDef, { type: 'array' }>;
  value: Record<string, string>[];
  onUpdateItem: (index: number, prop: string, val: string) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
}

function ArrayValueEditor({ def, value, onUpdateItem, onAddItem, onRemoveItem }: ArrayValueEditorProps) {
  const propNames = Object.keys(def.properties);

  return (
    <div className="space-y-2">
      {value.map((item, i) => (
        <div key={i} className="border border-gray-200 rounded p-3 space-y-2 relative">
          <button
            onClick={() => onRemoveItem(i)}
            className="absolute top-2 right-2 text-xs text-red-400 hover:text-red-600"
          >
            Remove
          </button>
          <div className="text-xs text-gray-400 font-medium">Item {i + 1}</div>
          {propNames.map((prop) => (
            <div key={prop}>
              <label className="text-xs text-gray-500">{prop}</label>
              <input
                type="text"
                value={item[prop] || ''}
                onChange={(e) => onUpdateItem(i, prop, e.target.value)}
                className="w-full mt-0.5 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          ))}
        </div>
      ))}
      <button
        onClick={onAddItem}
        className="text-xs text-blue-500 hover:text-blue-700"
      >
        + Add Item
      </button>
    </div>
  );
}
