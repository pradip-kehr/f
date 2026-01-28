import { toast } from "react-toastify";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUserLevelDetailsQuery, getFriendListQuery, getUserAchievementsFromAdmin, getUserActivityLog, getUserCommentHistory, getUserDetailQuery, getUserEventActivityLogQuery, getUserLikeHistory, getUserListQuery, getUserViewReelsListQuery, getUserXpPointsHistory } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_LONG, REFETCH_INTERVAL_SHORT } from "@/util";
import { CurrentLevelDetail, GetUsersDataType, lastEvaluatedKeyLike, UserActivityLogType, UserCommentHistoryType, UserDataType, UserEventDataResponse, UserXpPointsHistoryType } from "./types";
import { deleteTenantStaff, recoverTenantStaff } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";
import { updateTenantStaffHandler } from "../tenant-staff";

export const useUserLists = ({ page, pageSize, is_deleted, search, sortBy, sortOrder }: { page?: number, pageSize?: number, is_deleted?: boolean, search?: string, sortBy?: string, sortOrder?: string }) => useQuery({
    queryKey: ["useUserLists", { page, pageSize, is_deleted, search, sortBy, sortOrder }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserListQuery,
            variables: { page, pageSize, is_deleted, search, sort_by: sortBy, sort_order: sortOrder }
        })
        const data = (res as { data: { getUserList: GetUsersDataType } })?.data?.getUserList
        return data || [];
    },
    staleTime: REFETCH_INTERVAL_LONG
})

export const useUserDetailsById = (userId?: string) => {
    return useQuery({
        queryKey: ["useUserDetailsById", { userId }],
        queryFn: async () => {
            const res = await apiClient.graphql({
                query: getUserDetailQuery,
                variables: {
                    username: userId
                }
            })
            const userDetail = (res as { data: { getUserDetails: UserDataType } })?.data?.getUserDetails || {};
            return userDetail
        },
        enabled: !!userId,
        staleTime: REFETCH_INTERVAL_LONG,
    })
}

export const useUpdateUserDetails = (onSuccess?: () => void) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ["useUpdateUserDetails"],
        mutationFn: async (newTodo: Partial<UserDataType>) => {
            const { username, ...data } = newTodo;
            const res = await updateTenantStaffHandler(data)
            if (res?.success) {
                queryClient.invalidateQueries({ queryKey: ['useUserDetailsById', { userId: username }] })
                queryClient.invalidateQueries({ queryKey: ['useUserActivityLog', { username: username }] })
                queryClient.invalidateQueries({ queryKey: ['useUserLists'] })
            } else {
                throw new Error("Failed to updated Profile.")
            }
        },
        onSuccess: () => {
            toast.success("Profile updated successfully!");
            onSuccess?.();

        },
        onError: (error) => {
            toast.error(error?.message || "Failed to update profile. Please try again.");
        },
    })
}

export const useDeleteUser = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteUser"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteTenantStaff,
            variables: { id }
        }) as { data: { deleteTenantUser: { message: string, success: boolean } } };
        if (res?.data?.deleteTenantUser?.success) {
            toast.success(res?.data?.deleteTenantUser?.message);
            onSuccess?.()
        } else
            throw new Error(res?.data?.deleteTenantUser?.message || "Fail to delete User. try again")
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useUserLists'] })
    },
    onError: (error) => {
        console.log(error)
        toast.error("Fail to delete User. try again")
    }
})

export const useRestoreUser = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteUser"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: recoverTenantStaff,
            variables: { id }
        }) as { data: { recoverTenantUser: { message: string, success: boolean } } };
        if (res?.data?.recoverTenantUser?.success) {
            toast.success(res?.data?.recoverTenantUser?.message);
            onSuccess?.();
        } else
            throw new Error(res?.data?.recoverTenantUser?.message || "Fail to restore Tenant User. try again")
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['useUserLists'] })
    },
    onError: (error) => {
        console.log(error)
        toast.error("Fail to restore User. try again")
    }
})


export const useUserActivityLog = ({ username }: { username: string }) => useQuery({
    queryKey: ["useUserActivityLog", { username }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserActivityLog,
            variables: {
                username: username
            }
        }) as {
            data: {
                getUserLogs: UserActivityLogType
            }
        };
        const userLogs = res?.data?.getUserLogs;
        if (userLogs) {
            return {
                last_login: (userLogs.last_login ?? []).slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
                profile_update: (userLogs.profile_update ?? []).slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            }
        }
        return {
            last_login: [],
            profile_update: []
        }
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!username
})

export const useUserXpPointsHistory = ({ id, page, pageSize }: { id: string, page?: number, pageSize?: number }) => useQuery({
    queryKey: ["useUserXpPointsHistory", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserXpPointsHistory,
            variables: {
                id: id,
                page: page,
                pageSize: pageSize
            }
        }) as { data: { getUserXpPointsHistoryAdmin: { data: UserXpPointsHistoryType[], message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getUserXpPointsHistoryAdmin)
            return res?.data?.getUserXpPointsHistoryAdmin;
        return {
            data: [] as UserXpPointsHistoryType[],
            message: "failed to fetch User Xp Points History",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id
})

export const useUserCommentHistory = ({ id, exclusive_start_key }: { id: string, exclusive_start_key: lastEvaluatedKeyLike | null }) => useQuery({
    queryKey: ["useUserCommentHistory", { id, exclusive_start_key }],
    queryFn: async () => {
        //  const dispatch = useAppDispatch();
        const res = await apiClient.graphql({
            query: getUserCommentHistory,
            variables: {
                id: id,
                ...(exclusive_start_key && { exclusive_start_key })
            }
        }) as { data: { userCommentHistory: { data: UserCommentHistoryType[], exclusive_start_key: lastEvaluatedKeyLike } } };
        console.log("userCommentHistory 123", res)
        if (res?.data?.userCommentHistory) {
            // dispatch(setUserCommentHistory(res?.data?.userCommentHistory))
            return res?.data?.userCommentHistory;
        }
        return {
            data: [] as UserCommentHistoryType[],
            exclusive_start_key: null
        };
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id
})

export const useUserLikeHistory = ({ id }: { id: string }) => useQuery({
    queryKey: ["useUserLikeHistory", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserLikeHistory,
            variables: {
                id: id,
            }
        }) as { data: { getUserLikeHistory: { 
            data: { 
                likedAt: string,
					description:string,
					name:string,
					reel_id:string,
					total_comments: number,
					total_likes:number,
					total_views:number 
                }[], message: string, success: boolean } } };
        console.log("userLikeHistory 123", res)
        if (res?.data?.getUserLikeHistory?.data)
            return res?.data?.getUserLikeHistory?.data;
        return [];
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id
})
export const useUserFriendList = ({ id, page, pageSize }: { id: string, page?: number, pageSize?: number }) => useQuery({
    queryKey: ["useUserFriendList", { id, page, pageSize }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getFriendListQuery,
            variables: {
                getFriendReq: {
                    id: id,
                    page: page || 1,
                    pageSize: pageSize || 10,
                    search: "",
                }
            }
        }) as { data: { getFriendList: GetUsersDataType } };
        console.log("getFriendList 123", res)
        return res?.data?.getFriendList;
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id
})

export const useUserAchievementsList = ({ id, type, enabled = true }: { id?: string, type: string, enabled?: boolean }) => useQuery({
    queryKey: ["useUserAchievementsList", { id, type }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserAchievementsFromAdmin,
            variables: { user_id: id, type }
        }) as { data: { getUserAchievementsFromAdmin: { data: Badge[], message: string, success: boolean } } };
        console.log("getUserAchievementsFromAdmin 123", res)
        return res?.data?.getUserAchievementsFromAdmin;
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id && enabled
})

export const useUserCurrentLevel = ({ id, enabled = true }: { id?: string, enabled?: boolean }) => useQuery({
    queryKey: ["useUserCurrentLevel", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCurrentUserLevelDetailsQuery,
            variables: { user_id: id }
        }) as { data: { getCurrentUserLevelDetails: { data: CurrentLevelDetail, message: string, success: boolean } } };
        console.log("getCurrentUserBadges 123", res)
        return res?.data?.getCurrentUserLevelDetails;
    },
    staleTime: REFETCH_INTERVAL_LONG,
    enabled: !!id && enabled
})

export const useUserEventActivityLog = ({ id }: { id: string }) => useQuery({
    queryKey: ["useUserEventActivityLog", { id }],
    queryFn: async () => {
        console.log("useUserEventActivityLog1233", id)
        const res = await apiClient.graphql({
            query: getUserEventActivityLogQuery,
            variables: {
                userId: id,
            }
        }) as { data: { getUserEvent: UserEventDataResponse[] } };
        console.log("userEventActivityLog 123", res)
        if (res?.data?.getUserEvent)
            return res?.data?.getUserEvent;
        return [];
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!id
})
export const useUserViewReelsList = ({ id, page, pageSize }: { id: string, page?: number, pageSize?: number }) => useQuery({
    queryKey: ["useUserViewReelsList", { id, page, pageSize }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserViewReelsListQuery,
            variables: {
                id: id,
                page: page || 1,
                pageSize: pageSize || 10,
            }
        }) as {
            data: {
                getUserViewReelsList: {
                    data: {
                        createdAt: string,
                        reel_id: string,
                        watch_time: string,
                        reel: {
                            id: string,
                            name: string,
                            description: string,
                            total_likes: number,
                            total_views: number,
                            total_comments: number
                        }
                    }[], message: string, success: boolean, page: number, pageSize: number, total: number
                }
            }
        };
        console.log("userViewReelsList 123", res)
        if (res?.data?.getUserViewReelsList)
            return res?.data?.getUserViewReelsList;
        return {
            data: [] as { createdAt: string, reel_id: string, watch_time: string }[],
            message: "failed to fetch User View Reels List",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!id
}) 
