'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

export interface AutocompleteItem {
  label: string;
  insertText: string;
  type: 'string' | 'loop-start' | 'loop-end' | 'property' | 'function';
  context?: string;
}

interface Props {
  items: AutocompleteItem[];
  selectedIndex: number;
  position: { top: number; left: number };
  onSelect: (item: AutocompleteItem) => void;
  onClose: () => void;
}

export function VariableAutocomplete({ items, selectedIndex, position, onSelect, onClose }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const updateScrollIndicators = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 4);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const el = list.children[selectedIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
    // Update indicators after scroll settles
    requestAnimationFrame(updateScrollIndicators);
  }, [selectedIndex, updateScrollIndicators]);

  useEffect(() => {
    updateScrollIndicators();
  }, [items, updateScrollIndicators]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (listRef.current && !listRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  if (items.length === 0) {
    return (
      <div
        style={{ position: 'fixed', top: position.top, left: position.left, zIndex: 10000 }}
        className="bg-white border border-gray-300 rounded-lg shadow-lg p-2 text-sm text-gray-400"
      >
        No matches
      </div>
    );
  }

  const typeColor = (type: AutocompleteItem['type']) => {
    switch (type) {
      case 'string': return 'bg-blue-400';
      case 'property': return 'bg-purple-400';
      case 'loop-start': return 'bg-green-400';
      case 'loop-end': return 'bg-orange-400';
      case 'function': return 'bg-yellow-400';
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        zIndex: 10000,
      }}
      className="bg-white border border-gray-300 rounded-lg shadow-xl min-w-[220px] flex flex-col"
    >
      {/* Top scroll fade */}
      {canScrollUp && (
        <div className="h-5 bg-gradient-to-b from-white to-transparent absolute top-0 left-0 right-0 rounded-t-lg pointer-events-none z-10 flex items-center justify-center">
          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </div>
      )}

      <div
        ref={listRef}
        style={{ maxHeight: 220, overflowY: 'auto' }}
        className="py-1"
        onScroll={updateScrollIndicators}
      >
        {items.map((item, i) => (
          <div
            key={item.label}
            className={`px-3 py-1.5 cursor-pointer flex items-center gap-2 text-sm ${
              i === selectedIndex ? 'bg-blue-100 text-blue-900' : 'hover:bg-gray-50 text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
          >
            <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${typeColor(item.type)}`} />
            <code className="text-xs font-mono">{`{{ ${item.label} }}`}</code>
            {item.context && (
              <span className="text-[10px] text-gray-400 ml-auto">{item.context}</span>
            )}
          </div>
        ))}
      </div>

      {/* Bottom scroll fade */}
      {canScrollDown && (
        <div className="h-5 bg-gradient-to-t from-white to-transparent absolute bottom-6 left-0 right-0 pointer-events-none z-10 flex items-center justify-center">
          <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      )}

      {/* Footer showing count */}
      <div className="border-t border-gray-100 px-3 py-1 text-[10px] text-gray-400 flex justify-between">
        <span>{selectedIndex + 1} / {items.length}</span>
        <span>Enter to insert</span>
      </div>
    </div>
  );
}
