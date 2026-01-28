import { useMutation, useQuery } from "@tanstack/react-query";
import { SystemSettingDataType } from "./type";
import { apiClient, getMimeType, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { createLevelMutation as createSystemSettingMutation, deleteLevelMutation as deleteSystemSettingMutation, generateUploadBadgeUrlMutation, updateLevelMutation as updateSystemSettingMutation } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";
import { toast } from "react-toastify";
import { getLevelSelectOptionsQuery, getSystemSettingsQuery } from "@/graphql/queries";
import axios from "axios";
import { getFileExtension } from "@thirteen-13/string-utility";

export const useCreateSystemSetting = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useCreateSystemSetting"],
    mutationFn: async (newLevel: Partial<SystemSettingDataType> & { prev_display_order?: number | null, next_display_order?: number | null, type: string, image?: string }) => {
        const res = await apiClient.graphql({
            query: createSystemSettingMutation,
            variables: {
                addSystemSettingsLevelRequest: newLevel
            }
        }) as { data: { addSystemSettingsLevel: { message: string, success: boolean } } }
        if (res?.data?.addSystemSettingsLevel?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettings", { page: 1, pageSize: 20, search: "", type: newLevel.type }] })
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettingsSelectOptions", { page: 1, pageSize: 20, search: "", type: newLevel.type }] })
            toast.success(`created successfully!`)
        } else {
            throw new Error(res?.data?.addSystemSettingsLevel?.message || "Failed to save details. Please try again.");
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save details. Please try again.");
    },
});

export const useUpdateSystemSetting = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUpdateLevel"],
    mutationFn: async (level: Partial<SystemSettingDataType> & { prev_display_order?: number | null, next_display_order?: number | null, type: string, image?: string }) => {
        const res = await apiClient.graphql({
            query: updateSystemSettingMutation,
            variables: {
                updateSystemSettingsLevelRequest: level
            }
        }) as { data: { updateSystemSettingsLevels: { message: string, success: boolean } } }
        if (res?.data?.updateSystemSettingsLevels?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettings", { page: 1, pageSize: 20, search: "", type: level.type }] })
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettingsSelectOptions", { page: 1, pageSize: 20, search: "", type: level.type }] })
            toast.success(`Updated successfully!`)
        } else {
            throw new Error(res?.data?.updateSystemSettingsLevels?.message || "Failed to save details. Please try again.");
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.log(error);
        toast.error(error?.message || "Failed to save details. Please try again.");
    },
});

export const useDeleteSystemSetting = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteLevel"],
    mutationFn: async ({ id, type }: { id: string, type: string }) => {
        const res = await apiClient.graphql({
            query: deleteSystemSettingMutation,
            variables: {
                id,
                type
            }
        }) as { data: { deleteSystemSettingsLevels: { message: string, success: boolean } } }
        if (res?.data?.deleteSystemSettingsLevels?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettings", { page: 1, pageSize: 20, search: "", type: type }] })
            queryClient.invalidateQueries({ queryKey: ["useGetSystemSettingsSelectOptions", { page: 1, pageSize: 20, search: "", type: type }] })
            toast.success(`deleted successfully!`)
        } else {
            throw new Error("Failed to delete details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete details. Please try again.");
    },
});

export const useGetSystemSettings = ({ page, pageSize, search, type }: { page: number, pageSize: number, search: string, type: string }) => useQuery({
    queryKey: ["useGetSystemSettings", { page, pageSize, search, type }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getSystemSettingsQuery,
            variables: {
                page,
                pageSize,
                search,
                type
            }
        }) as { data: { getSystemSettingsLevels: { data: SystemSettingDataType[], message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getSystemSettingsLevels?.data) {
            return res?.data?.getSystemSettingsLevels;
        }
        return {
            data: [] as SystemSettingDataType[],
            message: "failed to fetch list",
            success: false,
            page: 0,
            pageSize: 10,
            total: 0
        };
    },
    retry: 1,
    enabled: !!type,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGetSystemSettingSelectOptions = ({ page, pageSize, search, type }: { page: number, pageSize: number, search: string, type: string }) => useQuery({
    queryKey: ["useGetSystemSettingSelectOptions", { page, pageSize, search, type }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getLevelSelectOptionsQuery,
            variables: {
                page,
                pageSize,
                search,
                type
            }
        }) as { data: { getSystemSettingsLevels: { data: SystemSettingDataType[], message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getSystemSettingsLevels?.data) {
            return res?.data?.getSystemSettingsLevels;
        }
        return {
            data: [] as SystemSettingDataType[],
            message: "failed to fetch system settings",
            success: false,
            page,
            pageSize,
            total: 0
        };
    },
    retry: 1,
    enabled: !!type,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGenerateBadgeUploadUrl = (onSuccess?: ({ file_path }: { file_path: string }) => void) => useMutation({
    mutationKey: ["useGenerateCourseUploadUrl"],
    mutationFn: async ({ content_type, hash }: { content_type?: string, hash?: string }) => {
        const res = await apiClient.graphql({
            query: generateUploadBadgeUrlMutation,
            variables: {
                upaloadBageImageRequest: {
                    hash: hash,
                    file_extension: content_type,
                }
            }
        }) as { data: { uploadSystemSettingsImages: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.uploadSystemSettingsImages?.signedUrl || res?.data?.uploadSystemSettingsImages?.file_path === "") {
            toast.error("Failed to process the file. please upload again")
            return undefined;
        }
        return res.data?.uploadSystemSettingsImages
    },
    onSuccess: (data) => {
        onSuccess?.({ file_path: data?.file_path || "" });
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the file. please upload again")
    }
})
export const useUploadBadgeImage = (onSuccess?: () => void) => {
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
            console.log(error, "upload Badge Image Error")
            toast.error("Failed to update badge image. Please try again.");
        }
    })
}

