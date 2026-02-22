'use client';

import { useCallback } from 'react';
import { DetectedVariable } from '@/lib/template-engine/variable-detector';
import { useVariables } from '@/lib/hooks/useVariables';

interface Props {
  detectedVariables: DetectedVariable[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
}

export function VariableInputPanel({ detectedVariables, values, onChange }: Props) {
  const { definitions } = useVariables();

  const updateValue = useCallback(
    (key: string, value: string) => {
      onChange({ ...values, [key]: value });
    },
    [values, onChange]
  );

  const updateArrayItem = useCallback(
    (arrayName: string, index: number, prop: string, value: string) => {
      const arr = [...((values[arrayName] as Record<string, string>[]) || [])];
      arr[index] = { ...arr[index], [prop]: value };
      onChange({ ...values, [arrayName]: arr });
    },
    [values, onChange]
  );

  const addArrayItem = useCallback(
    (arrayName: string) => {
      const arr = [...((values[arrayName] as Record<string, string>[]) || [])];
      const def = definitions[arrayName];
      if (def?.type === 'array') {
        const empty: Record<string, string> = {};
        for (const prop of Object.keys(def.properties)) {
          empty[prop] = '';
        }
        arr.push(empty);
        onChange({ ...values, [arrayName]: arr });
      }
    },
    [values, onChange, definitions]
  );

  const removeArrayItem = useCallback(
    (arrayName: string, index: number) => {
      const arr = [...((values[arrayName] as Record<string, string>[]) || [])];
      arr.splice(index, 1);
      onChange({ ...values, [arrayName]: arr });
    },
    [values, onChange]
  );

  if (detectedVariables.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400">
        No variables detected in this template.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700">Fill Variables</h3>
      </div>
      <div className="p-3 space-y-4">
        {detectedVariables.map((v) => {
          if (v.isArray) {
            const def = definitions[v.name];
            if (def?.type !== 'array') return null;
            const arr = (values[v.name] as Record<string, string>[]) || [];

            return (
              <div key={v.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    {v.name}
                  </label>
                  <button
                    onClick={() => addArrayItem(v.name)}
                    className="text-xs text-blue-500 hover:text-blue-700"
                  >
                    + Add Item
                  </button>
                </div>
                {arr.map((item, i) => (
                  <div
                    key={i}
                    className="border border-gray-200 rounded p-2 space-y-2 relative"
                  >
                    <button
                      onClick={() => removeArrayItem(v.name, i)}
                      className="absolute top-1 right-1 text-xs text-red-400 hover:text-red-600"
                    >
                      Remove
                    </button>
                    <div className="text-xs text-gray-400 font-medium">
                      Item {i + 1}
                    </div>
                    {Object.keys(def.properties).map((prop) => (
                      <div key={prop}>
                        <label className="text-xs text-gray-500">{prop}</label>
                        <input
                          type="text"
                          value={item[prop] || ''}
                          onChange={(e) =>
                            updateArrayItem(v.name, i, prop, e.target.value)
                          }
                          className="w-full mt-0.5 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          }

          return (
            <div key={v.name}>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                {v.name}
              </label>
              <input
                type="text"
                value={(values[v.name] as string) || ''}
                onChange={(e) => updateValue(v.name, e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder={`Enter ${v.name}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
