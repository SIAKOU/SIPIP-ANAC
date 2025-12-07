import {
  useQuery,
  useMutation,
  QueryKey,
  UseQueryOptions,
  UseMutationOptions,
  InfiniteData,
  useInfiniteQuery,
  UseInfiniteQueryOptions,
  QueryFunctionContext,
} from '@tanstack/react-query';
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools'; // Can be included in App.tsx or main.tsx

/**
 * Custom hook for making API GET requests using React Query.
 * Provides a flexible wrapper around `useQuery`.
 *
 * @param queryKey A unique key for caching this query's data.
 * @param queryFn The async function that fetches the data.
 * @param options React Query options for this specific query.
 * @returns The result of the useQuery hook.
 */
export function useApiQuery<TQueryFnData = unknown, TError = unknown, TData = TQueryFnData, TQueryKey extends QueryKey = QueryKey>(
  queryKey: TQueryKey,
  queryFn: () => Promise<TQueryFnData>,
  options?: Omit<UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>, 'queryKey' | 'queryFn'>
) {
  return useQuery<TQueryFnData, TError, TData, TQueryKey>({
    queryKey,
    queryFn,
    ...options,
  });
}

/**
 * Custom hook for making API POST, PUT, DELETE requests using React Query.
 * Provides a flexible wrapper around `useMutation`.
 *
 * @param mutationFn The async function that performs the mutation.
 * @param options React Query options for this specific mutation.
 * @returns The result of the useMutation hook.
 */
export function useApiMutation<TData = unknown, TError = unknown, TVariables = void, TContext = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, TError, TVariables, TContext>, 'mutationFn'>
) {
  // const _queryClient = useQueryClient(); // Commented out as it's not currently used
  return useMutation<TData, TError, TVariables, TContext>({
    mutationFn,
    ...options,
    onSuccess: (_data, _variables, _context) => {
      // Example: A generic onSuccess can be defined here, or left to specific mutations.
      // options?.onSuccess?.(data, variables, context);
    },
    onError: (_error, _variables, _context) => {
      // Example: A generic onError for logging or showing a toast
      // console.error('Mutation error:', error);
      // options?.onError?.(error, variables, context);
    },
    onSettled: (_data, _error, _variables, _context) => {
      // A generic onSettled might invalidate queries related to the entity
      // _queryClient.invalidateQueries({ queryKey: [entityName] }); // This would need entityName in options
      // options?.onSettled?.(data, error, variables, context);
    },
  });
}

/**
 * Custom hook for making API GET requests that support infinite scrolling/pagination.
 * Provides a flexible wrapper around `useInfiniteQuery`.
 *
 * @param queryKey A unique key for caching this infinite query's data.
 * @param queryFn The async function that fetches a page of data.
 * @param options React Query options for this specific infinite query.
 * @returns The result of the useInfiniteQuery hook.
 */
export function useApiInfiniteQuery<
  TQueryFnData = unknown,
  TError = unknown,
  TData = InfiniteData<TQueryFnData>,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
>(
  queryKey: TQueryKey,
  queryFn: (context: QueryFunctionContext<TQueryKey, TPageParam>) => Promise<TQueryFnData>,
  options: Omit<UseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>, 'queryKey' | 'queryFn'> & {
    getNextPageParam: (lastPage: TQueryFnData, allPages: TQueryFnData[]) => TPageParam | undefined;
    initialPageParam: TPageParam;
  }
) {
  return useInfiniteQuery<TQueryFnData, TError, TData, TQueryKey, TPageParam>({
    queryKey,
    queryFn,
    ...options,
  });
}