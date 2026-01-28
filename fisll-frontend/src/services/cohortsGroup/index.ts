import { getBranchDataQuery, getCohortGroupLeaveRequestQuery, getForumsList, getGroupCountQuery, getGroupDetailsForAdminQuery, getGroupsListQuery, getUserTokenQuery, generateForumImageUploadUrlQuery, getForumDetailByIdQuery, getGroupReportsQuery, getUploadForumCommentImageSignUrl } from "@/graphql/queries";
import { apiClient, getMimeType, REFETCH_INTERVAL_LONG, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { addRemoveGroupMemberRequest, createGroupRequests, getCohortGroupLeaveRequestResponse, ForumType, getGroupCountResponse, GroupDetails, GroupsList, updateGroupRequest } from "./cohortsGroupType";
import { useMutation, useQuery } from "@tanstack/react-query";
import { addGroupMembersMutation, createForumCommentMutation, createGroupForumMutation, createGroupMutation, deleteGroupForumMutation, generateCohortAvatarUploadUrlMutation, likeForumCommentMutation, likeForumMutation, removeGroupMembersMutation, sendNotificationMutation, updateGroupForumMutation, updateGroupLeaveRequestMutation, updateGroupMutation } from "@/graphql/mutation";
import { toast } from "react-toastify";
import { queryClient } from "@/hooks/queryClient";
import axios from "axios";
import { getFileExtension } from "@thirteen-13/string-utility";
import AC, { AgoraChat } from "agora-chat";

export const useGetGroupsListStats = ({ page, pageSize, search, type }: { page: number, pageSize: number, search: string, type: string }) => useQuery({
    queryKey: ["useGetGroupsListStats", { page, pageSize, search, type }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getGroupsListQuery,
            variables: {
                getGroupsListRequest: {
                    page,
                    pageSize,
                    search,
                    type,
                }
            }
        }) as { data: { getGroupsList: { data: GroupsList[], message: string, success: boolean, total: number, page: number, pageSize: number } } }
        if (res?.data?.getGroupsList?.data) {
            return res?.data?.getGroupsList;
        }
        return {
            data: [] as GroupsList[],
            message: "failed to fetch groups",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_MEDIUM

})

export const useGenerateCohortAvatarUploadUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["generateCohortAvatarUploadUrl"],
    mutationFn: async ({ file_type, hash }: { file_type: string, hash: string }) => {
        const res = await apiClient.graphql({
            query: generateCohortAvatarUploadUrlMutation,
            variables: {
                uploadGroupImageReq: {
                    file_type: file_type,
                    group_id: "",
                    hash: hash
                }
            }
        }) as { data: { uploadGroupProfileImage: { file_path: string, signedUrl: string, } } }

        if (!res?.data?.uploadGroupProfileImage?.signedUrl) {
            toast.error("Failed to process the image. please upload again")
            return undefined;
        }
        return res.data?.uploadGroupProfileImage
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the doc. please upload again")
    }
})

export const useCreateCohortGroup = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["createCohortGroup"],
    mutationFn: async (payload: Partial<createGroupRequests>) => {
        const res = await apiClient.graphql({
            query: createGroupMutation,
            variables: {
                createGroupRequests: payload
            }
        }) as { data: { createCohortGroup: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.createCohortGroup?.success) {
            toast.success(res?.data?.createCohortGroup?.message || "Group created successfully.");
            queryClient.invalidateQueries({ queryKey: ["useGetGroupsListStats"] })
        } else {
            throw new Error(res?.data?.createCohortGroup?.message || "Failed to create group. Please try again.");
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to create group. Please try again.");
    },
})

export const useUploadCohortAvatarImage = (onSuccess?: () => void) => {
    return useMutation({
        mutationKey: ["useUploadThumbnail"],
        mutationFn: async ({ uploadUrl, file, hash }: { uploadUrl: string, file: File, hash: string }) => {
            await axios.put(uploadUrl, file, {
                headers: {
                    "Content-Type": `image/${getMimeType(getFileExtension(file.name))}`,
                    "Content-MD5": hash
                }
            })
        },
        onSuccess: () => {
            onSuccess?.();
        },
        onError: (error) => {
            console.log(error, "Upload Cohort Avatar Image Error")
            toast.error("Failed to update cohort avatar image. Please try again.");
        }
    })
}


export const useUpdateCohortGroup = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["uodateCohortGroup"],
    mutationFn: async (payload: Partial<updateGroupRequest>) => {
        const res = await apiClient.graphql({
            query: updateGroupMutation,
            variables: {
                updateGroupRequest: payload,
            }
        }) as { data: { updateGroup: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.updateGroup?.success) {
            toast.success(res?.data?.updateGroup?.message || "Group updated successfully.");
            queryClient.invalidateQueries({ queryKey: ["useGetGroupsListStats"] })
            queryClient.invalidateQueries({ queryKey: ["useFetGroupDetailsForAdmin", { group_id: payload.group_id }] })
        } else {
            toast.error(res?.data?.updateGroup?.message || "Failed to update group. Please try again.");
        }

    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to create group. Please try again.");
    },
})

export const useAddGroupMembers = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["addGroupMembers"],
    mutationFn: async (payload: Partial<addRemoveGroupMemberRequest>) => {
        const res = await apiClient.graphql({
            query: addGroupMembersMutation,
            variables: {
                addRemoveGroupMemberRequest: payload,
            }
        }) as { data: { addGroupMembers: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.addGroupMembers?.success) {
            toast.success(res?.data?.addGroupMembers?.message || "Group members added successfully.");
        }
        queryClient.invalidateQueries({ queryKey: ["useGetGroupsListStats"] })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to add group members. Please try again.");
    },
})

export const useRemoveGroupMembers = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["removeGroupMembers"],
    mutationFn: async (payload: Partial<addRemoveGroupMemberRequest>) => {
        const res = await apiClient.graphql({
            query: removeGroupMembersMutation,
            variables: {
                addRemoveGroupMemberRequest: payload,
            }
        }) as { data: { removeGroupMembers: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.removeGroupMembers?.success) {
            toast.success(res?.data?.removeGroupMembers?.message || "Group members removed successfully.");
        }
        queryClient.invalidateQueries({ queryKey: ["useGetGroupsListStats"] })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to remove group members. Please try again.");
    },
})

export const useGetGroupCount = () => useQuery({
    queryKey: ["getGroupCount"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getGroupCountQuery,
        }) as { data: { getGroupCount: { data: getGroupCountResponse, success: boolean, message: string } } }
        if (res?.data?.getGroupCount?.success) {
            return res?.data?.getGroupCount?.data;
        }
        return {
            public_count: 0,
            cohort_count: 0,
            total_count: 0,
        };
    },
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGetUserToken = () => useQuery({
    queryKey: ["getUserToken"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserTokenQuery,
        }) as { data: { getUserChatToken: { token: string } } }
        return res?.data?.getUserChatToken?.token;
    },
    staleTime: REFETCH_INTERVAL_LONG
})

export const useSendMessageReaction = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useSendMessageReaction"],
    mutationFn: async ({ client, options }: { options: { messageId: string, reaction: string }, client: AgoraChat.Connection }) => {
        const reaction = await client.addReaction({
            reaction: options.reaction || "",
            messageId: options.messageId || "",
        });
        console.log("reaction12", reaction);
        return reaction;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error, "useSendMessageReaction error")
        toast.error(error?.message || "Please try again.");
    },
});
export const useRemoveMessageReaction = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useSendMessageReaction"],
    mutationFn: async ({ client, options }: { options: { messageId: string, reaction: string }, client: AgoraChat.Connection }) => {
        const reaction = await client.deleteReaction({
            reaction: options.reaction || "",
            messageId: options.messageId || "",
        });
        console.log("removeReaction", reaction);
        return reaction;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error, "useSendMessageReaction error")
        toast.error(error?.message || "Please try again.");
    },
});

export const useSendAgoraMessage = (onSuccess?: (data: AgoraChat.SendMsgResult) => void) => useMutation({
    mutationKey: ["sendAgoraMessage"],
    mutationFn: async ({ client, options }: { options: AgoraChat.CreateMsgType, client: AgoraChat.Connection }) => {
        const message = AC.message.create(options);
        const res = await client.send(message);
        return res;
    },
    onSuccess: (data) => {
        onSuccess?.(data);
    },
    onError: (error) => {
        console.error(error, "sendAgoraMessage error")
        toast.error(error?.message || "Failed to add group members. Please try again.");
    },
});
export const useGetGroupMessages = (client: AgoraChat.Connection | null, groupId: string, limit: number = 20, cursor?: string | null) => useQuery({
    queryKey: ["useGetGroupMessages", { groupId, limit, cursor }],
    queryFn: async () => {
        try {
            if (!client) {
                return { messages: [], cursor: null };
            }
            const result = await client.getHistoryMessages({
                targetId: groupId,
                chatType: "groupChat",
                cursor: cursor,
                pageSize: limit,
            });
            return {
                messages: result?.messages || [],
                cursor: result?.cursor || null,
            };
        } catch (e) {
            return { messages: [], cursor: null };
        }
    },
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    enabled: !!client,
});
export const useSendNotification = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useSendNotification"],
    mutationFn: async (data: { groups: { id: string; group_name: string; group_id: string; conversationType: string }[], members: string[], body: string, extra: string }) => {
        const res = await apiClient.graphql({
            query: sendNotificationMutation,
            variables: {
                sendNotificationToUserOrGroupRequest: data
            }
        }) as {
            data: {
                sendNotificationToUserOrGroup: { message: string, success: boolean }
            }
        };
        console.log("res", res)
        if (res?.data?.sendNotificationToUserOrGroup?.success) {
            return res?.data?.sendNotificationToUserOrGroup;
        } else {
            throw new Error(res?.data?.sendNotificationToUserOrGroup?.message || "Failed to send Notificaion. Please try again.");
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error, "sendAgoraMessage error")
        // toast.error(error?.message || "Failed to send Notificaion. Please try again.");
    },
});

// export const useClearGroupMessages = (onSuccess?: () => void) => useMutation({
//     mutationKey: ["sendAgoraMessage"],
//     mutationFn: async ({ client, groupId }: { groupId: string, client: AgoraChat.Connection }) => {
//         const data=new Connection
//         client.
//             .clearConversationUnreadCount({
//                 chatType: "groupChat",
//                 targetId: groupId,
//             });
//     },
//     onSuccess: () => {
//         onSuccess?.();
//     },
//     onError: (error) => {
//         toast.error(error?.message || "Failed to add group members. Please try again.");
//     },
// });

export const useGetLeaveRequestApprovedReject = (group_id: string) => useQuery({
    queryKey: ["useLeaveRequestApprovedReject", group_id],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCohortGroupLeaveRequestQuery,
            variables: {
                group_id: group_id
            }
        }) as { data: { getCohortGroupLeaveRequest: { data: getCohortGroupLeaveRequestResponse[], success: boolean, message: string } } }
        if (res?.data?.getCohortGroupLeaveRequest?.success) {
            return res?.data?.getCohortGroupLeaveRequest;
        }
        return {
            data: [] as getCohortGroupLeaveRequestResponse[],
            success: false,
            message: "failed to fetch Leave Request"
        }
    },
    gcTime: 0,
    staleTime: 0
})

export const useUpdateGroupLeaveRequestMutation = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useUpdateGroupLeaveRequestMutation"],
    mutationFn: async (data: { group_id: string, user_id: string, status: string }) => {
        const res = await apiClient.graphql({
            query: updateGroupLeaveRequestMutation,
            variables: {
                leaveGroupRequest: data
            }
        }) as {
            data: {
                leaveRequestApprovedReject: { message: string, success: boolean }
            }
        };
        console.log("res", res)
        if (res?.data?.leaveRequestApprovedReject?.success) {
            toast.success(res?.data?.leaveRequestApprovedReject?.message);
            queryClient.invalidateQueries({ queryKey: ["useGetGroupsListStats"] })
            queryClient.invalidateQueries({ queryKey: ["useLeaveRequestApprovedReject", data.group_id] })
        } else {
            toast.error(res?.data?.leaveRequestApprovedReject?.message);
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error, "updateGroupLeaveRequestMutation error")
        toast.error(error?.message || "Failed to update Leave Request. Please try again.");
    },
})
export const useGetBranchData = (url: string) => useQuery({
    queryKey: ["useGetBranchData", url],
    queryFn: async () => {
        if (!url.includes(import.meta.env.VITE_BRANCH_DOMAIN)) {
            return url;
        }
        const res = await apiClient.graphql({
            query: getBranchDataQuery,
            variables: {
                url: url
            }
        }) as { data: { getBranchIoMetaData: { data: string, success: boolean, message: string } } };
        if (res?.data?.getBranchIoMetaData?.success) {
            return JSON.parse(res?.data?.getBranchIoMetaData?.data) || {};
        }
        return {
            data: {},
            success: false,
            message: "failed to fetch Leave Request"
        }
    },
    enabled: !!url,
    staleTime: REFETCH_INTERVAL_LONG,
});

export const useGetForumsList = (req: { groupId?: string, courseId?: string }) => useQuery({
    queryKey: ["useGetForumsList", req],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getForumsList,
            variables: {
                getForumsReq: req
            }
        }) as { data: { getForums: { data: ForumType[], success: boolean, message: string } } };
        if (res?.data?.getForums?.success) {
            return res?.data?.getForums?.data || [];
        }
        return [] as ForumType[]
    },
    enabled: !!(req.groupId || req.courseId),
    staleTime: REFETCH_INTERVAL_MEDIUM,
});

export const useGetForumDetailById = (req: { forumId: string }) => useQuery({
    queryKey: ["useGetForumDetailById", req],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getForumDetailByIdQuery,
            variables: {
                getForumDetailByIdReq: req
            }
        }) as { data: { getForumDetailById: { data: ForumType, success: boolean, message: string } } };
        if (res?.data?.getForumDetailById?.success) {
            return res?.data?.getForumDetailById;
        }
        return {
            data: {} as ForumType,
            success: false,
            message: "failed to fetch Forum Detail"
        }
    },
    enabled: !!(req.forumId),
    staleTime: REFETCH_INTERVAL_MEDIUM,
});

export const useLikeForum = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useLikeForum"],
    mutationFn: async (data: { forumId: string, userId: string }) => {
        const res = await apiClient.graphql({
            query: likeForumMutation,
            variables: {
                createForumLikeReq: data
            }
        }) as { data: { createForumLike: { message: string, success: boolean } } };
        if (res?.data?.createForumLike?.success) {
            onSuccess?.();
            return res?.data?.createForumLike?.success;
            // queryClient.invalidateQueries({ queryKey: ["useGetForumDetailById", { forumId: data.forumId }] })
        } else {
            toast.error(res?.data?.createForumLike?.message || "Failed to like. Please try again.");
        }
        return false;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to like. Please try again.");
    },
});

export const useGenerateForumCommentImageSignUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUploadForumCommentImageSignUrl"],
    mutationFn: async ({ user_id, file_type, content_type, hash }: { user_id: string, file_type: string, content_type: string, hash: string }) => {
        const res = await apiClient.graphql({
            query: getUploadForumCommentImageSignUrl,
            variables: {
                uploadForumReplyImageSignURLReq: {
                    user_id,
                    file_type,
                    content_type,
                    hash
                }
            }
        }) as { data: { uploadForumReplyImageSignURL: { file_path: string, message: string, signedUrl: string } } };
        if (res?.data?.uploadForumReplyImageSignURL?.signedUrl) {
            return res?.data?.uploadForumReplyImageSignURL;
        }
        return {
            file_path: "",
            message: "failed to upload image",
            signedUrl: "",
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error, "useUploadForumCommentImageSignUrl error")
        toast.error("Failed to generate signed url. Please try again.");
    },
})

export const useUploadForumCommentImage = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUploadForumCommentImage"],
    mutationFn: async ({ uploadUrl, file, content_type, hash }: { uploadUrl: string, file: File, content_type: string, hash: string }) => {
        await axios.put(uploadUrl, file, {
            headers: {
                "Content-Type": content_type,
                "Content-MD5": hash
            }
        })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.log(error, "Upload comment Image Error")
        toast.error("Failed to upload image. Please try again.");
    }
})
export const useCreateForumComment = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useCreateForumComment"],
    mutationFn: async (payload: { forumId: string, comment: string, source: string, userId: string }) => {
        const res = await apiClient.graphql({
            query: createForumCommentMutation,
            variables: {
                createForumReplyReq: payload
            }
        }) as { data: { createForumReply: { message: string, success: boolean } } }
        if (!res?.data?.createForumReply?.success) {
            throw new Error("Failed to create comment. please try again")
        }
        queryClient.invalidateQueries({ queryKey: ["useGetForumDetailById", { forumId: payload.forumId }] })
        return res?.data?.createForumReply;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to create comment. please try again")
    }
});

export const useLikeForumComment = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useLikeForumComment"],
    mutationFn: async (payload: { replyId: string, userId: string }) => {
        const res = await apiClient.graphql({
            query: likeForumCommentMutation,
            variables: {
                createForumReplyLikeReq: payload
            }
        }) as { data: { createForumReplyLike: { message: string, success: boolean } } }
        if (!res?.data?.createForumReplyLike?.success) {
            throw new Error("Failed to like comment. please try again")
        }
        // queryClient.invalidateQueries({ queryKey: ["useGetForumDetailById", { forumId: payload.forumId }] })
        return res?.data?.createForumReplyLike?.success;
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to like comment. please try again")
    }
});

export const useFetGroupDetailsForAdmin = (group_id: string) => useQuery({
    queryKey: ["useFetGroupDetailsForAdmin", { group_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getGroupDetailsForAdminQuery,
            variables: {
                group_id: group_id
            }
        }) as { data: { getGroupDetailsForAdmin: { data: GroupDetails, success: boolean, message: string } } };
        if (res?.data?.getGroupDetailsForAdmin?.success) {
            return res?.data?.getGroupDetailsForAdmin || {};
        }
        return {
            data: {} as GroupDetails,
            success: false,
            message: "failed to fetch Groups Forums"
        }
    },
    staleTime: REFETCH_INTERVAL_MEDIUM,
});

export const useGenerateForumImageUploadUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["generateForumImageUploadUrl"],
    mutationFn: async ({ file_type, user_id, hash }: { file_type: string, user_id: string, hash: string }) => {
        const res = await apiClient.graphql({
            query: generateForumImageUploadUrlQuery,
            variables: {
                uploadForumImageSignURLReq: {
                    file_type: file_type,
                    user_id: user_id,
                    content_type: "image/jpeg",
                    hash: hash
                }
            }
        }) as { data: { uploadForumImageSignURL: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.uploadForumImageSignURL?.signedUrl) {
            toast.error("Failed to process the image. please upload again")
            return undefined;
        }
        return res.data?.uploadForumImageSignURL
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the doc. please upload again")
    }
})

export const useCreateGroupForum = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["createGroupForum"],
    mutationFn: async (data: { title: string, postDescription: string, userId: string, courseId: string, groupId: string, source: string, category: string }) => {
        const res = await apiClient.graphql({
            query: createGroupForumMutation,
            variables: {
                createForumReq: data
            }
        }) as { data: { createForum: { success: boolean, message: string } } };
        if (res?.data?.createForum?.success) {
            toast.success(res?.data?.createForum?.message);
            queryClient.invalidateQueries({ queryKey: ["useGetForumsList", { groupId: data.groupId }] })
        } else {
            toast.error(res?.data?.createForum?.message);
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to create Group Forum. please try again")
    }
})
export const useUpdateGroupForum = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useUpdateGroupForum"],
    mutationFn: async (data: { title: string, postDescription: string, userId: string, courseId: string, groupId: string, forumId: string, source: string, category: string }) => {
        const res = await apiClient.graphql({
            query: updateGroupForumMutation,
            variables: {
                updateForumReq: data
            }
        }) as { data: { updateForum: { success: boolean, message: string } } };
        if (res?.data?.updateForum?.success) {
            toast.success(res?.data?.updateForum?.message);
            queryClient.invalidateQueries({ queryKey: ["useGetForumsList", { groupId: data.groupId }] })
            queryClient.invalidateQueries({ queryKey: ["useGetForumDetailById", { forumId: data.forumId }] })
        } else {
            toast.error(res?.data?.updateForum?.message);
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to create Group Forum. please try again")
    }
})
export const useDeleteGroupForum = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useDeleteGroupForum"],
    mutationFn: async (data: { forumId: string, groupId: string }) => {
        const res = await apiClient.graphql({
            query: deleteGroupForumMutation,
            variables: {
                forumId: data.forumId
            }
        }) as { data: { deleteForum: { success: boolean, message: string } } };
        if (res?.data?.deleteForum?.success) {
            toast.success(res?.data?.deleteForum?.message);
            queryClient.invalidateQueries({ queryKey: ["useGetForumsList", { groupId: data.groupId }] })
        } else {
            toast.error(res?.data?.deleteForum?.message);
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to create Group Forum. please try again")
    }
})

export const useGetGroupReports = (group_id: string, page: number, pageSize: number) => useQuery({
    queryKey: ["useGetGroupReports", { group_id, page, pageSize }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getGroupReportsQuery,
            variables: {
                getGroupReportsRequest: {
                    group_id,
                    page,
                    pageSize
                }
            }
        }) as { data: { getGroupReports: { data: any[], success: boolean, message: string, total: number, page: number, pageSize: number } } };
        console.log(res, "RES");
        if (res?.data?.getGroupReports?.success) {
            return res?.data?.getGroupReports;
        }
        return {
            data: [] as any[],
            success: false,
            message: "failed to fetch Group Reports",
            total: 0,
            page,
            pageSize
        }
    },
    // staleTime: REFETCH_INTERVAL_MEDIUM,
});
