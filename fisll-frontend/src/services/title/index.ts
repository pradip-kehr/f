import { getAllTitles } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { useQuery } from "@tanstack/react-query";
import { getTitleResponse } from "./type";

export const useGetTitleList = () => useQuery({
    queryKey: ["useGetTitleList"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getAllTitles,
        }) as { data: { getAllTitles: getTitleResponse } };
        if (res?.data?.getAllTitles?.data) {
            return res?.data?.getAllTitles;
        }
        return {
            data: [],
            message: "failed to fetch Titles",
            success: false,
        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
})