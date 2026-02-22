import useSWR from 'swr';
import { VariableDef } from '@/lib/variables/definitions';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useVariables() {
  const { data, error, isLoading, mutate } = useSWR<Record<string, VariableDef>>(
    '/api/variables',
    fetcher
  );

  return {
    definitions: data || {},
    isLoading,
    isError: !!error,
    mutate,
  };
}
