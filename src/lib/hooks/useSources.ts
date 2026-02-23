import useSWR from 'swr';
import { SourceMetadata } from '@/lib/types/source';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useSources() {
  const { data, error, isLoading, mutate } = useSWR<SourceMetadata[]>(
    '/api/sources',
    fetcher
  );

  return {
    sources: data || [],
    isLoading,
    isError: !!error,
    mutate,
  };
}
