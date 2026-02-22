import useSWR from 'swr';
import { DocumentMetadata } from '@/lib/types/document';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useDocuments() {
  const { data, error, isLoading, mutate } = useSWR<DocumentMetadata[]>(
    '/api/documents',
    fetcher
  );

  return {
    documents: data || [],
    isLoading,
    isError: !!error,
    mutate,
  };
}
