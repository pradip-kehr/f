import { getSearchHashTagsQuery } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_SHORT } from "@/util";
import { useQuery } from "@tanstack/react-query";

export type HashTagType = {
  id: string;
  tag_name: string;
};

export const getSearchHashTags = async (search: string) => {
  const res = await apiClient.graphql({
    query: getSearchHashTagsQuery,
    variables: { searchText: search },
  }) as { data: { getSearchHashtags: HashTagType[] } };
  return (res?.data?.getSearchHashtags as HashTagType[]) || [];
};

export const useGetSearchHashTags = (search: string) =>
  useQuery({
    queryKey: ["getSearchHashTags", search],
    queryFn: async () => {
      const res = await apiClient.graphql({
        query: getSearchHashTagsQuery,
        variables: { searchText: search },
      }) as { data: { getSearchHashtags: HashTagType[] } };
      return (res?.data?.getSearchHashtags as HashTagType[]) || [];
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_SHORT,
  });