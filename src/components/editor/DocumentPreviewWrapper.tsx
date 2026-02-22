'use client';

import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import {
  DocumentEditorContainerComponent,
  Toolbar,
  Ribbon,
} from '@syncfusion/ej2-react-documenteditor';

DocumentEditorContainerComponent.Inject(Toolbar, Ribbon);

export interface DocumentPreviewHandle {
  open(sfdtContent: string): void;
  saveAsBlob(format: string): Promise<Blob>;
}

interface Props {
  height?: string;
}

const DocumentPreviewWrapper = forwardRef<DocumentPreviewHandle, Props>(
  function DocumentPreviewWrapper({ height = '100%' }, ref) {
    const containerRef = useRef<DocumentEditorContainerComponent | null>(null);

    useImperativeHandle(ref, () => ({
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
    }));

    return (
      <DocumentEditorContainerComponent
        ref={containerRef}
        height={height}
        enableToolbar={false}
        showPropertiesPane={false}
        restrictEditing={true}
        enableAutoFocus={false}
        layoutType={'Pages' as any}
        created={() => {
          if (containerRef.current?.documentEditor) {
            (containerRef.current.documentEditor as any).optimizeSfdt = false;
            containerRef.current.documentEditor.isReadOnly = true;
            (containerRef.current.documentEditor as any).showRuler = true;
          }
        }}
      />
    );
  }
);

export default DocumentPreviewWrapper;
