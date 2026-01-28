import { toast } from "react-toastify";
import { useMutation, useQuery } from "@tanstack/react-query";
import { generateReelUploadUrl, getCommentReplies, getComments, getReelDetailById, getReelLikes, getReelReport, getReelsByTag, getReelsDataAdmin, getReelsWithoutChallengeQuery, getReelViews } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_MEDIUM, REFETCH_INTERVAL_SHORT } from "@/util";
import { CommentDataType, CommentExclusiveStartKey, ExclusiveStartKey, GetCommentRepliesRequest, GetCommentRequest, GetReelLikesReq, GetReelReport, GetReelRequestType, GetReelView, LikeDataType, ReelDataType, ReportDataType, SaveReelType, UpdateReelType, ViewDataType } from "./type";
import { deleteReelData, saveReelData, updateReelData, deleteCommentData, updateReelChallengeMutation } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";
import FamilyRestroomOutlinedIcon from "@mui/icons-material/FamilyRestroomOutlined";

export const useGenerateReelUploadUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useGenerateReelUploadUrl"],
    mutationFn: async ({ name, file_type, hash }: { name?: string, file_type?: string, content_type?: string, hash?: string }) => {
        const res = await apiClient.graphql({
            query: generateReelUploadUrl,
            variables: {
                uploadVideoSignedUrlReq: {
                    name, file_type, hash
                }
            }
        }) as { data: { generateUploadVideoSignedUrl: { file_path: string, signedUrl: string } } }
        if (!res?.data?.generateUploadVideoSignedUrl?.signedUrl) {
            toast.error("Failed to process the video. please upload again")
            return undefined;
        }
        return res.data?.generateUploadVideoSignedUrl
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the video. please upload again")
    }
})

export const useGetReels = ({ page, pageSize, reelType, category, search, status }: GetReelRequestType) => useQuery({
    queryKey: ["useGetReels", { page, pageSize, category, search, status, reelType }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelsDataAdmin,
            variables: {
                getReelDataAdminRequest: {
                    page,
                    pageSize,
                    status,
                    category,
                    search,
                    reel_type: reelType
                }
            }
        }) as { data: { getReelsDataAdmin: { data: ReelDataType[]; total_reels: string, total_active: string; total_likes: string; page: number; pageSize: number; total: number; message: string, success: boolean } } };
        if (res?.data?.getReelsDataAdmin?.data) {
            return res?.data?.getReelsDataAdmin;
        }
        return {
            data: [] as ReelDataType[],
            message: "failed to fetch Reels",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
            total_reels: 0,
            total_active: 0,
            total_likes: 0
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useGetReelById = (id: string) => useQuery({
    queryKey: ["useGetReelById", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelDetailById,
            variables: {
                id: id
            }
        }) as { data: { getReelDetailById: { data: ReelDataType, message: string, success: boolean } } };
        if (res?.data?.getReelDetailById?.data) {
            return res?.data?.getReelDetailById;
        }
        return {
            data: {} as ReelDataType,
            message: "failed to fetch Reels",
            success: FamilyRestroomOutlinedIcon
        };
    },
    enabled: !!id,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useSaveReelData = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useSaveReelData"],
    mutationFn: async (data: SaveReelType) => {
        const res = await apiClient.graphql({
            query: saveReelData,
            variables: {
                createReelReq: data
            }
        }) as { data: { createReel: { message: string, success: string } } }
        if (!res?.data?.createReel?.success) {
            throw new Error("Failed to to upload reel. please try again ")
        }
        toast.success("Reel uploaded successfully.")
        queryClient.invalidateQueries({ queryKey: ["useGetReels"] });
        if (data?.is_challenge) {
            queryClient.invalidateQueries({ queryKey: ["useGetReelByChallengeId", { page: 1, pageSize: 10, search: "", reel_type: "all", challenge_id: data?.challenge_id }] })
        }

        return res.data?.createReel
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to to upload reel. please try again")
    }
})

export const useUpdateReelData = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUpdateReelData"],
    mutationFn: async (data: UpdateReelType) => {
        const res = await apiClient.graphql({
            query: updateReelData,
            variables: {
                updateReelReq: data
            }
        }) as { data: { updateReelData: { message: string, success: string } } }
        if (!res?.data?.updateReelData?.success) {
            toast.error("Failed to to update reel details. please try again ")
            return undefined;
        }
        toast.success("Reel Details updated successfully.")
        queryClient.invalidateQueries({ queryKey: ["useGetReels"] })
        queryClient.invalidateQueries({ queryKey: ["useGetReelById", { id: data?.id }] })
        return res.data?.updateReelData
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to to update reel details. please try again")
    }
})

export const useDeleteReel = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteReel"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteReelData,
            variables: {
                id: id
            }
        }) as { data: { deleteReelData: { message: string, success: string } } }
        if (!res?.data?.deleteReelData?.success) {
            toast.error("Failed to to delete reel. please try again ")
            return undefined;
        }
        toast.success("Reel deleted successfully.")
        queryClient.invalidateQueries({ queryKey: ["useGetReels"] })
        return res.data?.deleteReelData
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to to delete reel. please try again")
    }
})

export const useGetComments = ({ reel_id, exclusive_start_key, pageSize, search }: GetCommentRequest) => useQuery({
    queryKey: ["useGetComments", { reel_id, exclusive_start_key, pageSize, search, }],
    queryFn: async () => {
        const getCommentsDataReq: GetCommentRequest = {
            reel_id,
            pageSize,
            search
        }
        if (exclusive_start_key) {
            getCommentsDataReq.exclusive_start_key = exclusive_start_key
        }
        const res = await apiClient.graphql({
            query: getComments,
            variables: {
                getCommentsDataReq
            }
        }) as { data: { getCommentsData: { data: CommentDataType[]; page: number; pageSize: number; total: number; message: string, success: boolean, exclusive_start_key: CommentExclusiveStartKey } } };
        if (res?.data?.getCommentsData?.data) {
            return res?.data?.getCommentsData;
        }
        return {
            data: [] as CommentDataType[],
            message: "Comment fetch failed",
            success: false,
            exclusive_start_key,
            pageSize: pageSize,
            total: 0
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useGetCommentReplies = ({ comment_id, reel_id, pageSize, search, exclusive_start_key }: GetCommentRepliesRequest) => useQuery({
    queryKey: ["useGetCommentReplies", { comment_id, reel_id, pageSize, search, exclusive_start_key }],
    queryFn: async () => {
        const getCommentRepliesDataReq: GetCommentRepliesRequest = {
            comment_id,
            pageSize,
            search,
            reel_id
        }
        if (exclusive_start_key) {
            getCommentRepliesDataReq.exclusive_start_key = exclusive_start_key
        }
        const res = await apiClient.graphql({
            query: getCommentReplies,
            variables: {
                getCommentRepliesDataReq
            }
        }) as { data: { getCommentRepliesData: { data: CommentDataType[]; page: number; pageSize: number; total: number; message: string, success: boolean, exclusive_start_key: ExclusiveStartKey } } };
        if (res?.data?.getCommentRepliesData?.data) {
            return res?.data?.getCommentRepliesData;
        }
        return {
            data: [] as CommentDataType[],
            message: "Comment fetch failed",
            success: false,
            exclusive_start_key,
            pageSize: pageSize,
            total: 0
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!comment_id
})

export const useDeleteCommit = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteCommit"],
    mutationFn: async ({ parent_id, reel_id, comment_id, reply_id }: { parent_id?: string, reel_id: string, comment_id?: string, reply_id?: string }) => {
        const res = await apiClient.graphql({
            query: deleteCommentData,
            variables: {
                deleteCommentReq: {
                    reel_id,
                    comment_id,
                    reply_id
                }
            }
        }) as { data: { deleteComment: { message: string, success: string } } }
        if (!res?.data?.deleteComment?.success) {
            toast.error("Failed to to delete Commit. please try again ")
            return undefined;
        }
        // toast.success("Commit deleted successfully.")
        if (!parent_id) {
            queryClient.invalidateQueries({ queryKey: ["useGetReelById", { id: reel_id }] })
            queryClient.invalidateQueries({ queryKey: ["useGetReels"] })
        } else {
            queryClient.invalidateQueries({ queryKey: ["useGetComments",] })
            queryClient.invalidateQueries({ queryKey: ["useGetCommentReplies"] })
        }
        queryClient.invalidateQueries({ queryKey: ["useGetComments",] })
        return res.data?.deleteComment
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to to delete Commit. please try again")
    }
})

export const useGetReelLikes = ({ reel_id, pageSize, search, exclusive_start_key }: GetReelLikesReq) => useQuery({
    queryKey: ["useGetReelLikes", { reel_id, pageSize, search, exclusive_start_key }],
    queryFn: async () => {
        const getReelLikesReq: GetReelLikesReq = {
            reel_id,
            pageSize,
            search,
        }
        if (exclusive_start_key) {
            getReelLikesReq.exclusive_start_key = exclusive_start_key
        }
        const res = await apiClient.graphql({
            query: getReelLikes,
            variables: {
                getReelLikesReq
            }
        }) as { data: { getReelLikes: { data: LikeDataType[]; page: number; pageSize: number; total: number; message: string, success: boolean, exclusive_start_key: ExclusiveStartKey } } };
        if (res?.data?.getReelLikes?.data) {
            return res?.data?.getReelLikes;
        }
        return {
            data: [] as LikeDataType[],
            message: "Comment fetch failed",
            success: false,
            pageSize: pageSize,
            total: 0,
            exclusive_start_key
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!reel_id,
})

export const useUpdateReelChallenge = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUpdateReelChallenge"],
    mutationFn: async ({ reel_id, challenge_id, challenge_tag }: { reel_id: string, challenge_id: string, challenge_tag: string }) => {
        const res = await apiClient.graphql({
            query: updateReelChallengeMutation,
            variables: {
                updateReelChallengeReq: {
                    id: reel_id,
                    challenge_id,
                    challenge_tag: challenge_tag
                }
            }
        }) as { data: { updateReelChallenge: { message: string, success: boolean } } }
        console.log(res)
        if (!res?.data?.updateReelChallenge?.success) {
            toast.error("Failed to add reel to challenge. please try again")
            return undefined;
        }
        toast.success("Reel added to challenge successfully!")
        queryClient.invalidateQueries({ queryKey: ["useGetReelsWithoutChallenge"] })
        queryClient.invalidateQueries({ queryKey: ["useGetChallenges", { page: 1, pageSize: 12, search: "", status: "" }] })
        queryClient.invalidateQueries({ queryKey: ["useGetReelByChallengeId", { page: 1, pageSize: 10, search: "", status: "", reel_type: "all", challenge_id }] })
        return res?.data?.updateReelChallenge;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to add reel to challenge. please try again")
    }
})

export const useGetReelsWithoutChallenge = ({ page, pageSize, status, search }: { page: number, pageSize: number, status: string, search: string }) => useQuery({
    queryKey: ["useGetReelsWithoutChallenge", { page, pageSize, status, search }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelsWithoutChallengeQuery,
            variables: {
                getReelDataAdminRequest: {
                    page,
                    pageSize,
                    status,
                    search,
                }
            }
        }) as { data: { getReelsWithoutChallenge: { data: ReelDataType[], message: string, success: boolean, page: number, pageSize: number, total: number } } };
        console.log(res);
        if (res?.data?.getReelsWithoutChallenge?.data) {
            return res?.data?.getReelsWithoutChallenge;
        }
        return {
            data: [] as ReelDataType[],
            message: "failed to fetch Reels",
            success: false,
            page: 1,
            pageSize: 10,
            total: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_MEDIUM,
})

export const useGetReelViews = ({ id }: GetReelView) => useQuery({
    queryKey: ["useGetReelViews", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelViews,
            variables: { id }
        }) as { data: { getUserReelView: { data: ViewDataType[]; message: string, success: boolean } } };
        if (res?.data?.getUserReelView?.data) {
            return res?.data?.getUserReelView;
        }
        return {
            data: [] as ViewDataType[],
            message: "Reel View fetch failed",
            success: false,
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!id,
})

export const useGetReelReports = ({ id, page, pageSize }: GetReelReport) => useQuery({
    queryKey: ["useGetReelReports", { id, page, pageSize }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelReport,
            variables: {
                getReelReportRequest: {
                    id,
                    page,
                    pageSize
                }
            }
        }) as { data: { getReelReport: { data: ReportDataType[]; message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getReelReport?.data) {
            return res?.data?.getReelReport;
        }
        return {
            data: [] as ReportDataType[],
            message: "Reel Report fetch failed",
            success: false,
            total: 0,
            page,
            pageSize
        };
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    enabled: !!id,
})

export const useGetReelsByTag = ({ page, pageSize, search, }: GetReelRequestType) => useQuery({
    queryKey: ["useGetReelsByTag", { page, pageSize, search, }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getReelsByTag,
            variables: {
                getReelsByTagReq: {
                    page,
                    pageSize,
                    search,
                }
            }
        }) as { data: { getReelsByTags: { data: ReelDataType[], message: string, success: boolean, page: number, pageSize: number, total: number } } };
        if (res?.data?.getReelsByTags?.data) {
            return res?.data?.getReelsByTags;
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
    enabled: !!search,
    staleTime: REFETCH_INTERVAL_MEDIUM,
})
