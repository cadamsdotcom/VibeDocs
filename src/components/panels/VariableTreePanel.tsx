'use client';

import { VariableDef } from '@/lib/variables/definitions';
import { useVariables } from '@/lib/hooks/useVariables';

interface Props {
  onInsert?: (variableTag: string) => void;
}

export function VariableTreePanel({ onInsert }: Props) {
  const { definitions } = useVariables();

  function renderVariable(name: string, def: VariableDef, loopVar = '') {
    if (def.type === 'string') {
      const fullName = loopVar ? `${loopVar}.${name}` : name;
      const tag = `{{ ${fullName} }}`;
      return (
        <li key={fullName} className="py-1">
          <button
            onClick={() => {
              navigator.clipboard.writeText(tag);
              onInsert?.(tag);
            }}
            className="text-left w-full px-2 py-1 rounded text-sm hover:bg-blue-50 transition-colors group"
            title={`Click to insert: ${tag}`}
          >
            <code className="text-blue-600 group-hover:text-blue-800">
              {tag}
            </code>
            <span className="text-xs text-gray-400 ml-2">string</span>
          </button>
        </li>
      );
    }

    if (def.type === 'array') {
      return (
        <li key={name} className="py-1">
          <div className="px-2 py-1 text-sm font-medium text-gray-700">
            {name}
            <span className="text-xs text-gray-400 ml-2">array</span>
          </div>
          <div className="ml-3 border-l border-gray-200 pl-2">
            <button
              onClick={() => {
                const tag = `{{ ${name}.each }}`;
                navigator.clipboard.writeText(tag);
                onInsert?.(tag);
              }}
              className="text-left w-full px-2 py-0.5 rounded text-xs hover:bg-green-50 transition-colors"
              title="Loop start marker"
            >
              <code className="text-green-600">{`{{ ${name}.each }}`}</code>
            </button>
            <ul className="ml-2">
              {Object.entries(def.properties).map(([propName, propDef]) =>
                renderVariable(propName, propDef, 'each')
              )}
            </ul>
            <button
              onClick={() => {
                const tag = `{{ ${name}.end }}`;
                navigator.clipboard.writeText(tag);
                onInsert?.(tag);
              }}
              className="text-left w-full px-2 py-0.5 rounded text-xs hover:bg-green-50 transition-colors"
              title="Loop end marker"
            >
              <code className="text-green-600">{`{{ ${name}.end }}`}</code>
            </button>
          </div>
        </li>
      );
    }

    return null;
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700">Variables</h3>
        <p className="text-xs text-gray-400 mt-1">Click to insert</p>
      </div>
      <ul className="p-2">
        {Object.entries(definitions).map(([name, def]) =>
          renderVariable(name, def)
        )}
      </ul>
      <div className="px-3 pt-2 pb-1 border-t border-gray-200">
        <h4 className="text-xs font-semibold text-gray-500 mb-1">Functions</h4>
      </div>
      <ul className="px-2 pb-2">
        <li className="py-1">
          <button
            onClick={() => {
              const tag = '{{ today() }}';
              navigator.clipboard.writeText(tag);
              onInsert?.(tag);
            }}
            className="text-left w-full px-2 py-1 rounded text-sm hover:bg-yellow-50 transition-colors group"
            title="Click to insert: {{ today() }}"
          >
            <code className="text-yellow-600 group-hover:text-yellow-800">
              {'{{ today() }}'}
            </code>
            <span className="text-xs text-gray-400 ml-2">locale date</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
