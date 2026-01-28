import { toast } from "react-toastify";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient, REFETCH_INTERVAL_MEDIUM, REFETCH_INTERVAL_SHORT } from "@/util";
import { getChallengeByIdQuery, getChallengeReelStats, getChallengeByUserId, getChallenges, getChallengListStatsQuery, getReelsByChallengeId, getUserCoursesAdmin } from "@/graphql/queries";
import { ChallengeType, CourseDataActivity, CreateChallengeRequest } from "./type";
import { changeChallengeReelStatusMutation, createChallengeMutation, deleteChallengeMutation, getChallengeIntroUploadUrlQuery, updateChallengeMutation } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";
import { ReelDataType } from "../reel/type";

export const useGetChallenges = ({ page, pageSize, search, status }: { page: number, pageSize: number, search: string, status: string }) => useQuery({
    queryKey: ["useGetChallenges", { page, pageSize, search, status }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getChallenges,
            variables: {
                getAllChallengesReq: {
                    page,
                    pageSize,
                    search,
                    status,
                }
            }
        }) as { data: { getAllChallenges: { data: ChallengeType[], message: string, success: boolean, total: number, page: number, pageSize: number } } }
        if (res?.data?.getAllChallenges?.data) {
            return res?.data?.getAllChallenges;
        }
        return {
            data: [] as ChallengeType[],
            message: "failed to fetch Challenges",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_MEDIUM

})

export const useCreateChallenge = (onSuccess?: (data?: ChallengeType) => void) => useMutation({
    mutationKey: ["useCreateChallengeMutation"],
    mutationFn: async (variables: CreateChallengeRequest) => {
        const res = await apiClient.graphql({
            query: createChallengeMutation,
            variables: {
                createChallengeReq: variables
            }
        }) as { data: { createChallenge: { message: string, success: boolean, data: ChallengeType } } }
        if (!res?.data?.createChallenge?.success) {
            throw new Error("Failed to create challenge. please try again")
        }
        queryClient.invalidateQueries({ queryKey: ["useGetChallenges"] });
        queryClient.invalidateQueries({ queryKey: ["useGetChallengeListStats"] });
        return res?.data?.createChallenge;
    },
    onSuccess: (data) => {
        onSuccess?.(data?.data);
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to create challenge. please try again")
    }
})

export const useGetChallengeListStats = () => useQuery({
    queryKey: ["useGetChallengeListStats"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getChallengListStatsQuery,
        }) as { data: { getChallengListStats: { message: string, success: boolean, total: number, total_active: number, total_draft: number } } }
        return res?.data?.getChallengListStats;
    },
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useGetChallengeById = (id?: string) => useQuery({
    queryKey: ["useGetChallengeById", id],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getChallengeByIdQuery,
            variables: {
                id: id
            }
        }) as { data: { getChallengeById: { message: string, success: boolean, data: ChallengeType } } }
        return res?.data?.getChallengeById;
    },
    enabled: !!id,
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useUpdateChallenge = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUpdateChallenge"],
    mutationFn: async (variables: Partial<ChallengeType>) => {
        const res = await apiClient.graphql({
            query: updateChallengeMutation,
            variables: {
                createChallengeReq: variables
            }
        }) as { data: { updateChallenge: { message: string, success: boolean } } }
        if (!res?.data?.updateChallenge?.success) {
            throw new Error("Failed to update challenge. please try again")
        }
        queryClient.invalidateQueries({ queryKey: ["useGetChallenges"] });
        queryClient.invalidateQueries({ queryKey: ["useGetChallengeListStats"] });
        queryClient.invalidateQueries({ queryKey: ["useGetChallengeById", variables.id] });
        return res?.data?.updateChallenge;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to update challenge. please try again")
    }
});
export const useUserChallengeActivities = (page: number, limit: number, user_id?: string, is_challenge?: boolean) => useQuery({
    queryKey: ["useUserChallengeActivities", { user_id, is_challenge }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getChallengeByUserId,
            variables: {
                user_id: user_id,
                is_challenge: is_challenge,
                page: page,
                limit: limit
            }
        }) as { data: { getChallengeByUserId: { message: string, success: boolean, data: ReelDataType[], page: number, pageSize: number, total: number } } }
        if (res?.data?.getChallengeByUserId?.data) {
            console.log("res?.data?.getChallengeByUserId", res?.data?.getChallengeByUserId)
            return res?.data?.getChallengeByUserId;
        }
        return {
            data: [] as ReelDataType[],
            message: "failed to fetch user challenge activities",
            success: false,
            page: page,
            pageSize: limit,
            total: 0,
        };
    },
    enabled: !!user_id,
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useUserCourseActivities = (user_id?: string, page?: number, pageSize?: number) => useQuery({
    queryKey: ["useUserCourseActivities", user_id],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserCoursesAdmin,
            variables: {
                getCoursesUserReq: {
                    user_id: user_id,
                    is_starter: false
                }
            }
        }) as { data: { getUserCoursesAdmin: { message: string, success: boolean, data: CourseDataActivity[], page: number, pageSize: number, total: number } } }
        if (res?.data?.getUserCoursesAdmin?.data) {
            return res?.data?.getUserCoursesAdmin;
        }
        return {
            data: [] as CourseDataActivity[],
            message: "failed to fetch user reels activities",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    enabled: !!user_id,
    staleTime: REFETCH_INTERVAL_MEDIUM
});


export const useGetReelByChallengeId = ({ page, pageSize, search, status, reel_type, challenge_id }: { page: number, pageSize: number, status: string, search: string, reel_type: string, challenge_id: string }) => useQuery({
    queryKey: ["useGetReelByChallengeId", { page, pageSize, search, status, reel_type, challenge_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelsByChallengeId,
            variables: {
                getReelsByChallengeIdReq: {
                    challenge_id,
                    page,
                    pageSize,
                    status,
                    search,
                    reel_type,
                }
            }
        }) as { data: { getReelsByChallengeId: { data: ReelDataType[]; total_active: string; total_likes: string; page: number; pageSize: number; total: number; message: string, success: boolean } } };
        if (res?.data?.getReelsByChallengeId?.data) {
            return res?.data?.getReelsByChallengeId;
        }
        return {
            data: [] as ReelDataType[],
            message: "failed to fetch Reels",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    enabled: !!challenge_id,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useGetChallengeReelStats = (id?: string) => useQuery({
    queryKey: ["useGetChallengeReelStats", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getChallengeReelStats,
            variables: {
                id: id
            }
        }) as { data: { getChallengeReelStats: { admin_reels: number, message: string, none_admin_reels: number, success: boolean, total_reels: number } } }
        if (res?.data?.getChallengeReelStats) {
            return res?.data?.getChallengeReelStats;
        }
        return {
            admin_reels: 0,
            message: "failed to fetch reel stats",
            none_admin_reels: 0,
            success: false,
            total_reels: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!id,
});

export const useChangeChallengeReelStatus = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useChangeChallengeReelStatus"],
    mutationFn: async ({ reelId, userId, status, reel_type, challenge_id }: { reelId: string, userId: string, status: string, reel_type: string, challenge_id: string }) => {
        const res = await apiClient.graphql({
            query: changeChallengeReelStatusMutation,
            variables: {
                changeChallengeReelStatusReq: {
                    reelId,
                    userId,
                    status,
                    challenge_id
                }
            }
        }) as { data: { changeChallengeReelStatus: { message: string, success: boolean } } }
        if (!res?.data?.changeChallengeReelStatus?.success) {
            throw new Error("Failed to change reel status. please try again");

        }
        toast.success("Reel status updated successfully.")
        queryClient.invalidateQueries({ queryKey: ["useGetReelByChallengeId", { page: 1, pageSize: 10, search: "", status: "", reel_type, challenge_id }] })
        return res?.data?.changeChallengeReelStatus
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to change reel status. please try again")
    }
})
export const useGenerateChallengeIntroVideoUploadUrl = (onSuccess?: ({ file_path }: { file_path: string }) => void) => useMutation({
    mutationKey: ["useGenerateChallengeIntroVideoUploadUrl"],
    mutationFn: async ({ content_type, file_type }: { content_type?: string, file_type?: string }) => {
        const res = await apiClient.graphql({
            query: changeChallengeReelStatusMutation,
            variables: {
                uploadDocSignArgs: {
                    file_type,
                    content_type,
                }
            }
        }) as { data: { generateUploadDocumentSignedUrl: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.generateUploadDocumentSignedUrl?.signedUrl || res?.data?.generateUploadDocumentSignedUrl?.file_path === "") {
            toast.error("Failed to process the file. please upload again")
            return undefined;
        }
        return res.data?.generateUploadDocumentSignedUrl
    },
    onSuccess: (data) => {
        onSuccess?.({ file_path: data?.file_path || "" });
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the file. please upload again")
    }
})
export const useGenerateChallengeIntroUploadUrl = (onSuccess?: ({ file_path }: { file_path: string }) => void) => useMutation({
    mutationKey: ["useGenerateChallengeIntroUploadUrl"],
    mutationFn: async ({ file_type, hash }: { name?: string, file_type?: string, hash?: string }) => {
        const res = await apiClient.graphql({
            query: getChallengeIntroUploadUrlQuery,
            variables: {
                uploadChallengeIntroVideoReq: {
                    file_extension: file_type,
                    hash
                }
            }
        }) as { data: { uploadChallengeIntroVideo: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.uploadChallengeIntroVideo?.signedUrl || res?.data?.uploadChallengeIntroVideo?.file_path === "") {
            toast.error("Failed to process the the video. please upload again")
            return undefined;
        }
        return res.data?.uploadChallengeIntroVideo
    },
    onSuccess: (data) => {
        onSuccess?.({ file_path: data?.file_path || "" });
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the video. please upload again")
    }
});
export const useDeleteChallenge = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteChallenge"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteChallengeMutation,
            variables: {
                id: id
            }
        }) as { data: { deleteChallenge: { message: string, success: boolean } } }
        if (!res?.data?.deleteChallenge?.success) {
            throw new Error("Failed to delete challenge. please try again")
        }
        queryClient.invalidateQueries({ queryKey: ["useGetChallenges"] });
        queryClient.invalidateQueries({ queryKey: ["useGetChallengeListStats"] });
        return res?.data?.deleteChallenge;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to delete challenge. please try again")
    }
});




