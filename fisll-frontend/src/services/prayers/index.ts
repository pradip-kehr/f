import { getPrayerList, getPrayerListForMap } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_SHORT } from "@/util";
import { GetPrayersDataType } from "./type";
import { useQuery } from "@tanstack/react-query";

export const useGetPrayersData = ({ page, limit, search, sortBy, sortOrder, is_deleted }: { page: number, limit: number, search: string; sortBy: string, sortOrder: "asc" | "desc", is_deleted: boolean }) => useQuery({
    queryKey: ['prayers', { page, limit, search, sortBy, sortOrder, is_deleted }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getPrayerList,
            variables: {
                pageSize: limit,
                page,
                search,
                sortBy,
                sortOrder,
            }
        }) as {
            data: {
                getPray: GetPrayersDataType
            }
        };
        if (res?.data?.getPray?.data) {
            return res?.data?.getPray as GetPrayersDataType;
        }
        return {
            data: [],
            page: 0,
            pageSize: limit,
            success: false,
            total: 0
        } as GetPrayersDataType;
    },
    staleTime: REFETCH_INTERVAL_SHORT,

});

export const useGetPrayerForMap = ({ page, pageSize, startDate, search, endDate }: { page: number, pageSize: number, startDate: string, search: string, endDate: string }) => useQuery({
    queryKey: ["useGetPrayerForMap", { page, pageSize, startDate, search, endDate }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getPrayerListForMap,
            variables: {
                startDate,
                search,
                page,
                pageSize,
                endDate
            }
        }) as { data: { getPrayerUsersByDateRange: GetPrayersDataType } };
        if (res?.data?.getPrayerUsersByDateRange?.data) {
            return res?.data?.getPrayerUsersByDateRange;
        }
        return {
            data: [],
            message: "failed to fetch Prayers",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0
        };
    },
    // staleTime: REFETCH_INTERVAL_SHORT
})
