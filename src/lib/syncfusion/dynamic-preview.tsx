import dynamic from 'next/dynamic';

export const DynamicDocumentPreview = dynamic(
  () => import('@/components/editor/DocumentPreviewWrapper'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-gray-400">Loading preview...</div>
      </div>
    ),
  }
);
