'use client';

import React, { useRef, useImperativeHandle, forwardRef, useState, useCallback } from 'react';
import {
  DocumentEditorContainerComponent,
  Toolbar,
  Ribbon,
} from '@syncfusion/ej2-react-documenteditor';
import { VariableDef } from '@/lib/variables/definitions';
import { useVariables } from '@/lib/hooks/useVariables';
import { VariableAutocomplete, AutocompleteItem } from './VariableAutocomplete';

DocumentEditorContainerComponent.Inject(Toolbar, Ribbon);

export interface DocumentEditorHandle {
  serialize(): string;
  open(sfdtContent: string): void;
  saveAsBlob(format: string): Promise<Blob>;
  insertText(text: string): void;
}

interface Props {
  height?: string;
  onContentChange?: () => void;
  enableVariableAutocomplete?: boolean;
}

interface ActiveScope {
  arrayName: string;
  loopVar: string;
}

interface PopupState {
  query: string;
  selectedIndex: number;
  position: { top: number; left: number };
  allItems: AutocompleteItem[];
  filteredItems: AutocompleteItem[];
}

function buildAutocompleteItems(activeScopes: ActiveScope[], defs: Record<string, VariableDef>): AutocompleteItem[] {
  const items: AutocompleteItem[] = [];

  const openArrayNames = new Set(activeScopes.map((s) => s.arrayName));

  for (const [name, def] of Object.entries(defs)) {
    if (def.type === 'string') {
      items.push({ label: name, insertText: `${name} }}`, type: 'string' });
    }
    if (def.type === 'array') {
      // Don't offer .each for arrays that already have an open scope
      if (!openArrayNames.has(name)) {
        items.push({ label: `${name}.each`, insertText: `${name}.each }}`, type: 'loop-start' });
      }
      // Always offer .end so user can close an open scope
      items.push({ label: `${name}.end`, insertText: `${name}.end }}`, type: 'loop-end' });
    }
  }

  // Template functions
  items.push({ label: 'today()', insertText: 'today() }}', type: 'function' });

  for (const scope of activeScopes) {
    const arrayDef = defs[scope.arrayName];
    if (arrayDef?.type === 'array') {
      for (const propName of Object.keys(arrayDef.properties)) {
        items.push({
          label: `${scope.loopVar}.${propName}`,
          insertText: `${scope.loopVar}.${propName} }}`,
          type: 'property',
          context: scope.arrayName,
        });
      }
    }
  }

  return items;
}

function detectActiveScopes(editor: any): ActiveScope[] {
  try {
    const sfdt = editor.serialize();
    const parsed = JSON.parse(sfdt);
    const cursorOffset: string = editor.selection.startOffset;
    const parts = cursorOffset.split(';').map(Number);
    const cursorSection = parts[0];
    const cursorBlock = parts[1];

    const sections = parsed.sections || parsed.sec;
    if (!sections) return [];

    const scopes: ActiveScope[] = [];
    const eachRe = /\{\{\s*([a-zA-Z_]\w*)\.each(?:\s+as\s+([a-zA-Z_]\w*))?\s*\}\}/g;
    const endRe = /\{\{\s*([a-zA-Z_]\w*)\.end\s*\}\}/g;

    for (let s = 0; s <= cursorSection && s < sections.length; s++) {
      const blocks = sections[s].blocks || sections[s].b;
      if (!blocks) continue;

      const maxB = s === cursorSection ? cursorBlock : blocks.length - 1;
      for (let b = 0; b <= maxB && b < blocks.length; b++) {
        const inlines = blocks[b].inlines || blocks[b].i;
        if (!inlines) continue;

        const text = inlines.map((i: any) => i.text || i.tlp || '').join('');

        eachRe.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = eachRe.exec(text)) !== null) {
          scopes.push({ arrayName: m[1], loopVar: m[2] || 'each' });
        }

        endRe.lastIndex = 0;
        let em: RegExpExecArray | null;
        while ((em = endRe.exec(text)) !== null) {
          const idx = scopes.findIndex((s) => s.arrayName === em![1]);
          if (idx !== -1) scopes.splice(idx, 1);
        }
      }
    }

    return scopes;
  } catch {
    return [];
  }
}

function filterItems(items: AutocompleteItem[], query: string): AutocompleteItem[] {
  const q = query.trim().toLowerCase();
  if (q === '') return items;
  return items.filter((item) => item.label.toLowerCase().includes(q));
}

function getCaretPosition(containerEl: HTMLElement): { top: number; left: number } {
  // Try Syncfusion's cursor element
  const cursor =
    containerEl.querySelector('.e-de-blink-cursor') ||
    containerEl.querySelector('.e-de-cursor') ||
    containerEl.querySelector('[class*="blink-cursor"]') ||
    containerEl.querySelector('[class*="de-cursor"]');
  if (cursor) {
    const rect = cursor.getBoundingClientRect();
    return { top: rect.bottom + 4, left: rect.left };
  }

  // Fallback: browser selection
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return { top: rect.bottom + 4, left: rect.left };
    }
  }

  // Last resort
  const rect = containerEl.getBoundingClientRect();
  return { top: rect.top + 100, left: rect.left + 100 };
}

const DocumentEditorWrapper = forwardRef<DocumentEditorHandle, Props>(
  function DocumentEditorWrapper({ height = '100%', onContentChange, enableVariableAutocomplete = false }, ref) {
    const containerRef = useRef<DocumentEditorContainerComponent | null>(null);
    const containerDivRef = useRef<HTMLDivElement | null>(null);
    const onContentChangeRef = useRef(onContentChange);
    onContentChangeRef.current = onContentChange;

    const [popup, setPopup] = useState<PopupState | null>(null);
    const popupRef = useRef<PopupState | null>(null);
    popupRef.current = popup;

    const { definitions } = useVariables();
    const definitionsRef = useRef(definitions);
    definitionsRef.current = definitions;

    const prevCharRef = useRef('');
    const autocompleteEnabledRef = useRef(enableVariableAutocomplete);
    autocompleteEnabledRef.current = enableVariableAutocomplete;

    useImperativeHandle(ref, () => ({
      serialize() {
        if (containerRef.current?.documentEditor) {
          return containerRef.current.documentEditor.serialize();
        }
        return '';
      },
      open(sfdtContent: string) {
        if (containerRef.current?.documentEditor) {
          containerRef.current.documentEditor.open(sfdtContent);
        }
      },
      async saveAsBlob(format: string): Promise<Blob> {
        if (containerRef.current?.documentEditor) {
          return containerRef.current.documentEditor.saveAsBlob(format as any);
        }
        return new Blob();
      },
      insertText(text: string) {
        if (containerRef.current?.documentEditor) {
          containerRef.current.documentEditor.editor.insertText(text);
        }
      },
    }));

    const insertVariable = useCallback((item: AutocompleteItem, query: string) => {
      const editor = containerRef.current?.documentEditor;
      if (!editor) return;

      // Select backward by query length to delete typed chars
      const endPos = editor.selection.startOffset;
      const offsetParts = endPos.split(';');
      const lastIdx = offsetParts.length - 1;
      const currentOffset = parseInt(offsetParts[lastIdx]);
      offsetParts[lastIdx] = String(Math.max(0, currentOffset - query.length));
      const startPos = offsetParts.join(';');

      editor.selection.select(startPos, endPos);
      editor.editor.insertText(' ' + item.insertText);
    }, []);

    const handleKeyDown = useCallback((args: any) => {
      const key: string = args.event.key;
      const p = popupRef.current;

      if (p) {
        // Autocomplete is open
        if (key === 'ArrowDown') {
          const newIdx = Math.min(p.selectedIndex + 1, p.filteredItems.length - 1);
          const next = { ...p, selectedIndex: newIdx };
          popupRef.current = next;
          setPopup(next);
          args.isHandled = true;
          args.event.preventDefault();
        } else if (key === 'ArrowUp') {
          const newIdx = Math.max(p.selectedIndex - 1, 0);
          const next = { ...p, selectedIndex: newIdx };
          popupRef.current = next;
          setPopup(next);
          args.isHandled = true;
          args.event.preventDefault();
        } else if (key === 'Enter' || key === 'Tab') {
          if (p.filteredItems.length > 0) {
            const selected = p.filteredItems[Math.min(p.selectedIndex, p.filteredItems.length - 1)];
            insertVariable(selected, p.query);
          }
          popupRef.current = null;
          setPopup(null);
          args.isHandled = true;
          args.event.preventDefault();
        } else if (key === 'Escape') {
          popupRef.current = null;
          setPopup(null);
          args.isHandled = true;
          args.event.preventDefault();
        } else if (key === 'Backspace') {
          if (p.query.length === 0) {
            popupRef.current = null;
            setPopup(null);
          } else {
            const newQuery = p.query.slice(0, -1);
            const filtered = filterItems(p.allItems, newQuery);
            const next: PopupState = { ...p, query: newQuery, filteredItems: filtered, selectedIndex: 0 };
            popupRef.current = next;
            setPopup(next);
          }
          // Let backspace go through to the editor
        } else if (key.length === 1 && !args.event.ctrlKey && !args.event.metaKey) {
          // Printable character — append to query
          const newQuery = p.query + key;
          const filtered = filterItems(p.allItems, newQuery);
          const next: PopupState = { ...p, query: newQuery, filteredItems: filtered, selectedIndex: 0 };
          popupRef.current = next;
          setPopup(next);
          // Let the character go through to the editor
        }
      } else {
        // Autocomplete is closed — detect {{ trigger
        if (autocompleteEnabledRef.current && key === '{' && prevCharRef.current === '{') {
          const editor = containerRef.current?.documentEditor;
          if (editor) {
            const scopes = detectActiveScopes(editor);
            const allItems = buildAutocompleteItems(scopes, definitionsRef.current);
            const position = containerDivRef.current
              ? getCaretPosition(containerDivRef.current)
              : { top: 100, left: 100 };
            const state: PopupState = {
              query: '',
              selectedIndex: 0,
              position,
              allItems,
              filteredItems: allItems,
            };
            popupRef.current = state;
            setPopup(state);
          }
        }
      }

      prevCharRef.current = key;
    }, [insertVariable]);

    // Ref for the handler so the created callback always calls the latest version
    const handleKeyDownRef = useRef(handleKeyDown);
    handleKeyDownRef.current = handleKeyDown;

    const handleSelect = useCallback((item: AutocompleteItem) => {
      const p = popupRef.current;
      if (p) {
        insertVariable(item, p.query);
      }
      popupRef.current = null;
      setPopup(null);
    }, [insertVariable]);

    const handleClose = useCallback(() => {
      popupRef.current = null;
      setPopup(null);
    }, []);

    return (
      <div ref={containerDivRef} style={{ height, position: 'relative' }}>
        <DocumentEditorContainerComponent
          ref={containerRef}
          height="100%"
          enableToolbar={true}
          toolbarMode={'Ribbon' as any}
          ribbonLayout={'Simplified' as any}
          showPropertiesPane={false}
          enableAutoFocus={true}
          layoutType={'Pages' as any}
          contentChange={() => onContentChangeRef.current?.()}
          created={() => {
            if (containerRef.current?.documentEditor) {
              (containerRef.current.documentEditor as any).optimizeSfdt = false;
              (containerRef.current.documentEditor as any).showRuler = true;
              // Attach keyDown handler via ref so it always uses the latest closure
              containerRef.current.documentEditor.keyDown = (args: any) => {
                handleKeyDownRef.current(args);
              };
            }
          }}
        />
        {popup && (
          <VariableAutocomplete
            items={popup.filteredItems}
            selectedIndex={popup.selectedIndex}
            position={popup.position}
            onSelect={handleSelect}
            onClose={handleClose}
          />
        )}
      </div>
    );
  }
);

export default DocumentEditorWrapper;
