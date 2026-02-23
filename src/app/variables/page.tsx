'use client';

import { useState, useEffect, useCallback } from 'react';
import { useVariables } from '@/lib/hooks/useVariables';
import { VariableDef } from '@/lib/variables/definitions';

interface VariableEntry {
  name: string;
  def: VariableDef;
}

function defToEntries(defs: Record<string, VariableDef>): VariableEntry[] {
  return Object.entries(defs).map(([name, def]) => ({ name, def }));
}

function entriesToDefs(entries: VariableEntry[]): Record<string, VariableDef> {
  const defs: Record<string, VariableDef> = {};
  for (const entry of entries) {
    if (entry.name.trim()) {
      defs[entry.name.trim()] = entry.def;
    }
  }
  return defs;
}

const VALID_NAME = /^[a-zA-Z_]\w*$/;

export default function VariablesPage() {
  const { definitions, isLoading, mutate } = useVariables();
  const [entries, setEntries] = useState<VariableEntry[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync from server when definitions load
  useEffect(() => {
    if (!isLoading) {
      setEntries(defToEntries(definitions));
      setDirty(false);
    }
  }, [definitions, isLoading]);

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

  const updateEntry = useCallback((index: number, updated: VariableEntry) => {
    setEntries((prev) => {
      const next = [...prev];
      next[index] = updated;
      return next;
    });
    setDirty(true);
  }, []);

  const deleteEntry = useCallback((index: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== index));
    setDirty(true);
  }, []);

  const addVariable = useCallback(() => {
    setEntries((prev) => [...prev, { name: '', def: { type: 'string' } }]);
    setDirty(true);
  }, []);

  const handleSave = useCallback(async () => {
    // Validate names
    for (const entry of entries) {
      const name = entry.name.trim();
      if (!name) {
        setError('All variables must have a name.');
        return;
      }
      if (!VALID_NAME.test(name)) {
        setError(`Invalid variable name: "${name}". Names must start with a letter or underscore and contain only letters, digits, and underscores.`);
        return;
      }
    }

    // Check for duplicates
    const names = entries.map((e) => e.name.trim());
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    if (dupes.length > 0) {
      setError(`Duplicate variable name: "${dupes[0]}".`);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/variables', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entriesToDefs(entries)),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to save.');
        return;
      }
      await mutate();
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [entries, mutate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        Loading variables...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-gray-800">Variable Definitions</h1>
          {dirty && <span className="text-xs text-orange-500 font-medium">Unsaved changes</span>}
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="px-4 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="px-4 py-2 bg-red-50 border-b border-red-200 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Variable list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {entries.map((entry, index) => (
          <VariableRow
            key={index}
            entry={entry}
            onChange={(updated) => updateEntry(index, updated)}
            onDelete={() => deleteEntry(index)}
          />
        ))}

        <button
          onClick={addVariable}
          className="w-full py-2 border-2 border-dashed border-gray-300 rounded text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors"
        >
          + Add Variable
        </button>
      </div>
    </div>
  );
}

interface VariableRowProps {
  entry: VariableEntry;
  onChange: (updated: VariableEntry) => void;
  onDelete: () => void;
}

function VariableRow({ entry, onChange, onDelete }: VariableRowProps) {
  const { name, def } = entry;
  const isArray = def.type === 'array';
  const properties = isArray ? Object.keys(def.properties) : [];

  const setName = (newName: string) => {
    onChange({ ...entry, name: newName });
  };

  const setType = (newType: 'string' | 'array') => {
    const currentPrompt = def.prompt;
    if (newType === 'array') {
      onChange({ ...entry, def: { type: 'array', properties: { name: { type: 'string' } }, ...(currentPrompt ? { prompt: currentPrompt } : {}) } });
    } else {
      onChange({ ...entry, def: { type: 'string', ...(currentPrompt ? { prompt: currentPrompt } : {}) } });
    }
  };

  const setPrompt = (prompt: string) => {
    if (def.type === 'array') {
      onChange({ ...entry, def: { ...def, prompt: prompt || undefined } });
    } else {
      onChange({ ...entry, def: { ...def, prompt: prompt || undefined } });
    }
  };

  const addProperty = () => {
    if (def.type !== 'array') return;
    const newProps = { ...def.properties, '': { type: 'string' as const } };
    onChange({ ...entry, def: { type: 'array', properties: newProps } });
  };

  const renameProperty = (oldName: string, newName: string) => {
    if (def.type !== 'array') return;
    const newProps: Record<string, VariableDef> = {};
    for (const [k, v] of Object.entries(def.properties)) {
      newProps[k === oldName ? newName : k] = v;
    }
    onChange({ ...entry, def: { type: 'array', properties: newProps } });
  };

  const deleteProperty = (propName: string) => {
    if (def.type !== 'array') return;
    const newProps = { ...def.properties };
    delete newProps[propName];
    onChange({ ...entry, def: { type: 'array', properties: newProps } });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-3 bg-white">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="variableName"
          className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
        />
        <select
          value={def.type}
          onChange={(e) => setType(e.target.value as 'string' | 'array')}
          className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
        >
          <option value="string">string</option>
          <option value="array">array</option>
        </select>
        <button
          onClick={onDelete}
          className="px-2 py-1.5 text-sm text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
          title="Delete variable"
        >
          Delete
        </button>
      </div>

      {/* AI extraction prompt */}
      <textarea
        value={def.prompt || ''}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="AI extraction prompt (e.g., 'Extract the company name from the source documents')"
        rows={2}
        className="mt-2 w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
      />

      {/* Array properties */}
      {isArray && (
        <div className="mt-2 ml-4 pl-3 border-l-2 border-gray-200 space-y-1.5">
          <div className="text-xs text-gray-500 font-medium">Properties</div>
          {properties.map((propName, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={propName}
                onChange={(e) => renameProperty(propName, e.target.value)}
                placeholder="propertyName"
                className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
              />
              <span className="text-xs text-gray-400">string</span>
              <button
                onClick={() => deleteProperty(propName)}
                className="text-xs text-red-400 hover:text-red-600 transition-colors"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            onClick={addProperty}
            className="text-xs text-blue-500 hover:text-blue-700 transition-colors"
          >
            + Add Property
          </button>
        </div>
      )}
    </div>
  );
}
