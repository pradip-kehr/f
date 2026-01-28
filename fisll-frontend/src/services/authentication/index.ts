import { getS3UploadUrlForProfile } from "@/graphql/mutation"
import { getUserDetailQuery } from "@/graphql/queries"
import { apiClient, REFETCH_INTERVAL_LONG } from "@/util"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { updatePassword } from "aws-amplify/auth"
import { toast } from "react-toastify"
import { S3ProfileUrlResType } from "./types"
import axios from "axios"
import { useAppDispatch } from "@/hooks/reduxHooks"
import { setUserDetails } from "@/store/user"
import { updateTenantStaffHandler } from "../tenant-staff"
import { TenantStaffDataType } from "../tenant-staff/types"
interface ChangePasswordInput {
    currentPassword: string
    newPassword: string
}

export const useChangePasswordMutation = (onSuccess?: () => void) => useMutation({
    mutationFn: async (data: ChangePasswordInput) => {
        await updatePassword({
            oldPassword: data.currentPassword,
            newPassword: data.newPassword,
        })
    },
    onSuccess: () => {
        toast.success("Password changed successfully.")
        onSuccess?.()
    },
    onError: (error: any) => {
        toast.error(mapChangePasswordError(error))
    },
})

export const useUserDetails = (userId?: string, storeInRedux: boolean = true) => {
    const dispatch = useAppDispatch();
    return useQuery({
        queryKey: ["userProfileDetails", { userId }],
        queryFn: async () => {
            const res = await apiClient.graphql({
                query: getUserDetailQuery,
                variables: {
                    username: userId
                }
            })
            const userDetail = (res as { data: { getUserDetails: TenantStaffDataType } })?.data?.getUserDetails || {};
            if (storeInRedux)
                dispatch(setUserDetails(userDetail))
            return userDetail
        },
        enabled: !!userId,
        staleTime: REFETCH_INTERVAL_LONG,
    })
}

export const useGenerateProfileS3UploadUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["profileS3UploadUrl"],
    mutationFn: async ({ username, file_type, hash }: { username: string, file_type: string, hash: string }) => {
        const res = await apiClient.graphql({
            query: getS3UploadUrlForProfile,
            variables: {
                uploadUserProfileImageReq: {
                    username,
                    file_type,
                    hash
                }
            }
        })
        return res as { data: S3ProfileUrlResType }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.log(error, "generate S3 Upload URL Error")
    }
})

export const useUploadProfile = (onSuccess?: () => void) => {
    return useMutation({
        mutationKey: ["profileS3UploadUrl"],
        mutationFn: async ({ uploadUrl, file, hash }: { uploadUrl: string, file: File, hash: string }) => {
            await axios.put(uploadUrl, file, {
                headers: {
                    "Content-Type": file.type,
                    "Content-MD5": hash
                }
            })
        },
        onSuccess: () => {
            onSuccess?.();
        },
        onError: (error) => {
            console.log(error, "upload Profile Error")
            toast.error(error?.message || "Failed to update profile. Please try again.");
        }
    })
}

export const useUpdateProfile = (onSuccess?: () => void) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (newTodo: Partial<TenantStaffDataType>) => {
            const { username, ...data } = newTodo;
            const res = await updateTenantStaffHandler(data)
            if (res?.success) {
                queryClient.invalidateQueries({ queryKey: ['userProfileDetails', { userId: username }] })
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

const mapChangePasswordError = (error: any): string => {
    if (error?.name === "NotAuthorizedException") return "Current password is incorrect."
    if (error?.name === "InvalidPasswordException") return "New password must meet complexity requirements."
    if (error?.name === "LimitExceededException") return "Too many attempts. Please try again later."
    if (error?.name === "PasswordResetRequiredException") return "You must reset your password before logging in."
    if (error?.name === "UserNotFoundException") return "User not found. Please re-authenticate."
    return "Failed to change password. Please try again."
}
