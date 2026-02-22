import dynamic from 'next/dynamic';

export const DynamicDocumentEditor = dynamic(
  () => import('@/components/editor/DocumentEditorWrapper'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-gray-400">Loading editor...</div>
      </div>
    ),
  }
);
