import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function useValues() {
  const { data, error, isLoading, mutate } = useSWR<Record<string, unknown>>(
    '/api/values',
    fetcher
  );

  return {
    values: data || {},
    isLoading,
    isError: !!error,
    mutate,
  };
}
