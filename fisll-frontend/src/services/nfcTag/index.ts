import { createNfcTag, deleteNfcTag, updateNfcTag, validateNfcTag } from "@/graphql/mutation";
import { apiClient } from "@/util";
import { useMutation, useQuery } from "@tanstack/react-query";
import { NfcTagRequest } from "./nfcTagType";
import { toast } from "react-toastify"
import { getNfcTag, getNfcTags } from "@/graphql/queries";
import { queryClient } from "@/hooks/queryClient";

export const useGetNfcTags = ({ page, pageSize }: { page: number, pageSize: number}) => useQuery({
    queryKey: ["useGetNfcTags", { page, pageSize }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getNfcTags,
            variables: {
                getNfcTagsRequest: {
                    page,
                    pageSize
                }
            }
        }) as { data: { getNfcTags: { success: boolean; message: string; data: any[], total: number, page: number, pageSize: number } } }
        
        console.log("res", res)

        if (res?.data?.getNfcTags?.success) {
            return res?.data?.getNfcTags;
        }

        return {
            data: [] as any[],
            message: "failed to fetch tags",
            success: false,
            page,
            pageSize,
            total: 0
        };
    },
});

export const useGetNfcTag = (id: string) => useQuery({
    queryKey: ["useGetNfcTag", id],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getNfcTag,
            variables: {
                id: id
            }
        }) as { data: { getNfcTagDetail: { success: boolean; message: string; data: any } } }
        
        console.log("res", res)

        if (res?.data?.getNfcTagDetail?.success) {
            return res?.data?.getNfcTagDetail;
        }

        return {
            data: {} as any,
            message: "failed to fetch tag details",
            success: false
        };
    },
});

export const useCreateNfcTag = ({ onSuccess }: { onSuccess?: (data: any) => void }) => useMutation({
    mutationKey: ["createNfcTag"],
    mutationFn: async (payload: Partial<NfcTagRequest>) => {
        const res = await apiClient.graphql({
            query: createNfcTag,
            variables: {
                nfcTagRequest: payload
            }
        }) as { data: { createNfcTag: { success: boolean; message: string; } } }

        const responseData = res?.data?.createNfcTag;
        if (!responseData?.success) {
            throw new Error(responseData?.message || "Failed to create tag.");
        }
        return responseData;
    },
    onSuccess: (data) => {
        toast.success(data.message || "Tag created successfully.");
        queryClient.invalidateQueries({ queryKey: ["useGetNfcTags"] });
        onSuccess?.(data);
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to create tag. Please try again.");
    },
});

export const useUpdateNfcTag = ({ onSuccess, onError }: { onSuccess?: (data: any) => void, onError?: (error: Error) => void}) => useMutation({
    mutationKey: ["updateNfcTag"],
    mutationFn: async (payload: Partial<NfcTagRequest>) => {
        const res = await apiClient.graphql({
            query: updateNfcTag,
            variables: {
                nfcTagRequest: payload
            }
        }) as { data: { updateNfcTag: { success: boolean; message: string } } }
        
        const responseData = res?.data?.updateNfcTag;
        if (!responseData?.success) {
            throw new Error(responseData?.message || "Failed to update tag.");
        }
        return responseData;
    },
    onSuccess: (data) => {
        toast.success(data.message || "Tag updated successfully.");
        queryClient.invalidateQueries({ queryKey: ["useGetNfcTags"] });
        onSuccess?.(data);
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to update tag. Please try again.");
        onError?.(error);
    }
});

export const useDeleteNfcTag = ({ onSuccess, onError }: { onSuccess?: (data: any) => void, onError?: (error: Error) => void}) => useMutation({
    mutationKey: ["deleteNfcTag"],
    mutationFn: async (ids: string[]) => {
        const res = await apiClient.graphql({
            query: deleteNfcTag,
            variables: {
                ids: ids
            }
        }) as { data: { deleteNfcTag: { success: boolean; message: string } } }
        
        const responseData = res?.data?.deleteNfcTag;
        if (!responseData?.success) {
            throw new Error(responseData?.message || "Failed to delete tag.");
        }
        return responseData;
    },
    onSuccess: (data) => {
        toast.success(data.message || "Tag deleted successfully.");
        queryClient.invalidateQueries({ queryKey: ["useGetNfcTags"] });
        onSuccess?.(data);
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete tag. Please try again.");
        onError?.(error);
    }
})

export const useValidateNfcTag = ({ onSuccess, onError }: { onSuccess?: (data: any) => void, onError?: (error: Error) => void }) => useMutation({
    mutationKey: ["validateNfcTag"],
    mutationFn: async (payload: any) => {
        const res = await apiClient.graphql({
            query: validateNfcTag,
            variables: {
                validateNfcTagRequest: payload
            },
            authToken: "1234",
            authMode: "lambda",
        }) as { data: { validateNfcTag: { success: boolean; message: string; data: any } } }

        const responseData = res?.data?.validateNfcTag;
        if (!responseData?.success) {
            throw new Error(responseData?.message || "Failed to validate tag.");
        }
        return responseData;
    },
    onSuccess: (data) => {
        toast.success(data.message || "Tag validated successfully.");
        onSuccess?.(data);
    },
    onError: (error) => {
        onError?.(error);
    }
});