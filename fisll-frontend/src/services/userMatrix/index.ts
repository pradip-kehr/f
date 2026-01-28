import { useQuery } from "@tanstack/react-query";
import { GetUserMatrixRequest, GetUserMatrixResponse, GetUserMatrixResponseData } from "./type";
import { apiClient, REFETCH_INTERVAL_SHORT } from "@/util";
import { getUserMatrixByUserId } from "@/graphql/queries";

export const useGetUserMatrixByUserId = ({ userId, start,end }: GetUserMatrixRequest) => useQuery({
    queryKey: ["useGetUserMatrixByUserId", { userId, start, end }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserMatrixByUserId,
            variables: { userId, start, end}
        }) as { data: { getUserMatrixByUserId: GetUserMatrixResponse } };
        console.log("getUserMatrixByUserId Response", res?.data?.getUserMatrixByUserId);
        if (res?.data?.getUserMatrixByUserId.data) {
            return res?.data?.getUserMatrixByUserId;
        }
        return {
            data: [] as GetUserMatrixResponseData[],
            message: "failed to fetch Games",
            success: false,        
        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_SHORT
})
