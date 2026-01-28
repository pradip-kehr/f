import { useQuery } from "@tanstack/react-query";
import { getTaskSectionsQuery } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { CourseTasksectionsDataType, GetTasksectionsResponse } from "./type";


export const useGetTaskSections = ({ page, pageSize, search, status, }: { page: number, pageSize: number, search: string, status: string, }) => useQuery({
    queryKey: ['getTaskSections', { page, pageSize, search, status, }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getTaskSectionsQuery,
            variables: {
                taskSectionsRequest: {
                    page,
                    pageSize,
                    search,
                    status: ['all', 'auto_approved', 'manual_approved'].includes(status) ? '' : status,
                    auto_approve_task: ['auto_approved', 'manual_approved'].includes(status) ? `${status === 'auto_approved'}` : "",
                }
            }
        }) as { data: { getTaskSections: GetTasksectionsResponse } };
        if (res?.data?.getTaskSections?.data) {
            return res?.data?.getTaskSections;
        }
        return {
            data: [] as CourseTasksectionsDataType[],
            message: "failed to fetch Task Sections",
            success: false,
            page,
            pageSize,
            total: 0,
        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
});
