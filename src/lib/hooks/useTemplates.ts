import useSWR from 'swr';
import { TemplateMetadata } from '@/lib/types/template';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useTemplates() {
  const { data, error, isLoading, mutate } = useSWR<TemplateMetadata[]>(
    '/api/templates',
    fetcher
  );

  return {
    templates: data || [],
    isLoading,
    isError: !!error,
    mutate,
  };
}
