import { toast } from "react-toastify";
import { useMutation, useQuery } from "@tanstack/react-query";

import { deleteUserToSandBoxQuery, getAllUserListQuery, getSandBoxStatusQuery, getUserToSandBoxQuery, updateSandBoxStatusQuery } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_SHORT } from "@/util";
import { UserDataType } from "../user/types";
import { addUserSandBoxMutation } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";

export const useGetAllUsersList = () => useQuery({
    queryKey: ["getAllUsersList"],
    queryFn: async () => {

        const res = await apiClient.graphql({
            query: getAllUserListQuery,
        })
        const data = (res as { data: { getAllUserList: UserDataType[] } })
        return data?.data?.getAllUserList || [];
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const AddUserSandBox = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["AddUserSandBox"],
    mutationFn: async (usersId: string[]) => {
        const res = await apiClient.graphql({
            query: addUserSandBoxMutation,
            variables: {
                addUserSandBoxReq: {
                    user_id: usersId
                }
            }
        }) as { data: { addUserSandBox: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.addUserSandBox?.success) {
            toast.success(res?.data?.addUserSandBox?.message || "User added to sandbox successfully.");
        }
        queryClient.invalidateQueries({ queryKey: ["getUserToSandBox"] })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to add user to sandbox. Please try again.");
    },
})

export const DeleteUserSandBox = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["DeleteUserSandBox"],
    mutationFn: async (user_id: string) => {
        const res = await apiClient.graphql({
            query: deleteUserToSandBoxQuery,
            variables: {
                user_id: user_id
            }
        }) as { data: { deleteUserToSandBox: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.deleteUserToSandBox?.success) {
            toast.success(res?.data?.deleteUserToSandBox?.message || "User deleted from sandbox successfully.");
        }
        queryClient.invalidateQueries({ queryKey: ["getUserToSandBox"] })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete user from sandbox. Please try again.");
    },
})

export const useGetUserToSandBox = ({ page, pageSize }: { page: number; pageSize: number }) => useQuery({
    queryKey: ["getUserToSandBox",{page,pageSize}],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserToSandBoxQuery,
            variables: {
                page: page,
                pageSize: pageSize
            }
        })
        const data = (res as { data: { getUserToSandBox: { data: UserDataType[], page: number, pageSize: number, total: number } } })
        console.log("datassdsdsdd", data)
        return data?.data?.getUserToSandBox || [];
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_SHORT
})
export const useGetSandBoxStatus = () => useQuery({
    queryKey: ["getSandBoxStatus"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getSandBoxStatusQuery,
            variables: {}
        })
        const data = (res as { data: { getSandBoxStatus: { data: {pk:string,sk:string,view:string }, status: boolean , message: string } } })
        return data?.data?.getSandBoxStatus.data || [];
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useUpdateSandBoxStatus = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["updateSandBoxStatus"],
    mutationFn: async (view: string) => {
        const res = await apiClient.graphql({
            query: updateSandBoxStatusQuery,
            variables: {
                view: view
            }
        }) as { data: { updateSandBoxStatus: { success: boolean; message: string } } }
        console.log("res", res)
        if (res?.data?.updateSandBoxStatus?.success) {
            toast.success(res?.data?.updateSandBoxStatus?.message || "User added to sandbox successfully.");
        }
        queryClient.invalidateQueries({ queryKey: ["getSandBoxStatus"] })
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to add user to sandbox. Please try again.");
    },
})

