import { toast } from "react-toastify"
import { useMutation, useQuery } from "@tanstack/react-query"
import { NotificationRuleType } from "./type"
import { addSystemSettingsLevelMutation } from "@/graphql/mutation"
import { apiClient, REFETCH_INTERVAL_MEDIUM } from "@/util"
import { deleteNotificationRuleQuery, getNotificationRulesQuery } from "@/graphql/queries"
import { queryClient } from "@/hooks/queryClient"

export const useAddNotificationRules = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useAddNotificationRules"],
    mutationFn: async (notification: Partial<NotificationRuleType>) => {                
        const res = await apiClient.graphql({
            query: addSystemSettingsLevelMutation,
            variables: {
                notificationRuleReq: notification
            }
        }) as { data: { AddNotificationRules: { success: boolean, message: string } } }
        if (res?.data?.AddNotificationRules?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetNotificationRules"] })
            toast.success("Notification rule added successfully!")
            return res.data.AddNotificationRules
        } else {
            throw new Error("Failed to add notification rule.")
        }                   
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {                
        toast.error(error?.message || "Failed to add notification rule. Please try again.");
    },
})
export const useGetNotificationRules = (page:number,pageSize:number) => useQuery({
    queryKey: ["useGetNotificationRules",{page,pageSize}],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getNotificationRulesQuery,
            variables: {
                page,
                pageSize
            }
        }) as { data: { getNotificationRules:{data: NotificationRuleType[], page: number, pageSize: number, total: number } } }
        console.log("res.data.getNotificationRules", res.data.getNotificationRules);
        if(res.data.getNotificationRules){
            return res.data.getNotificationRules
        }
        return {
            data:[],
            page:page,
            pageSize:pageSize,
            total:0
        }
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const DeleteNotificationRules = async (pk:string,sk:string,) => {
    const res = await apiClient.graphql({
        query: deleteNotificationRuleQuery,
        variables: { pk,sk }
    }) as { data: { deleteNotificationRule: { message: string, success: boolean } } };
    if (res?.data?.deleteNotificationRule?.success) {
        return res?.data?.deleteNotificationRule;
    }
    throw new Error(res?.data?.deleteNotificationRule?.message || "Fail to delete Tenant. try again")
}

