import { toast } from "react-toastify";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getTenantStaff } from "@/graphql/queries"
import { apiClient } from "@/util"
import { GetTenantStaffsDataType, TenantStaffDataType } from "./types";
import { createTenantStaff, deleteTenantStaff, recoverTenantStaff, updateTenantStaff } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";


export const getTenantStaffData = async ({ page, limit, search, sortBy, sortOrder, is_deleted }: { page: number, limit: number, search: string; sortBy: string, sortOrder: "asc" | "desc", is_deleted: boolean }) => {
    console.log(page, limit, search, sortBy, sortOrder, is_deleted, 'getTenantStaffStaffData params');
    const res = await apiClient.graphql({
        query: getTenantStaff,
        variables: {
            is_deleted,
            // search
            pageSize: limit,
            page,
        }
    }) as {
        data: {
            getTenantUser: GetTenantStaffsDataType
        }
    };
    if (res?.data?.getTenantUser?.data) {
        return res?.data?.getTenantUser as GetTenantStaffsDataType;
    }
    return {
        data: [],
        page: 0,
        pageSize: limit,
        success: false,
        total: 0
    } as GetTenantStaffsDataType;
}

export const createTenantStaffHandler = async (tenantStaff: Partial<TenantStaffDataType>) => {
    const res = await apiClient.graphql({
        query: createTenantStaff,
        variables: { tenantUserReq: tenantStaff }
    }) as { data: { createTenantUser: { message: string, success: boolean } } };
    if (res?.data?.createTenantUser?.success) {
        queryClient.invalidateQueries({ queryKey: ['getInstructors'] });
        return res?.data?.createTenantUser;
    }
    throw new Error(res?.data?.createTenantUser?.message || "Fail to create Tenant User. try again")
}

export const updateTenantStaffHandler = async (tenantStaff: Partial<TenantStaffDataType>) => {
    const res = await apiClient.graphql({
        query: updateTenantStaff,
        variables: { tenantUserReq: tenantStaff }
    }) as { data: { updateTenantUser: { message: string, success: boolean } } };
    if (res?.data?.updateTenantUser?.success) {
        return res?.data?.updateTenantUser;
    }
    throw new Error(res?.data?.updateTenantUser?.message || "Fail to update Tenant User. try again")
}

export const deleteTenantStaffHandler = async (id: string) => {
    const res = await apiClient.graphql({
        query: deleteTenantStaff,
        variables: { id }
    }) as { data: { deleteTenantUser: { message: string, success: boolean } } };
    if (res?.data?.deleteTenantUser?.success) {
        queryClient.invalidateQueries({ queryKey: ['getInstructors'] });
        return res?.data?.deleteTenantUser;
    }
    throw new Error(res?.data?.deleteTenantUser?.message || "Fail to delete Tenant User. try again")
}

export const restoreTenantStaffHandler = async (id?: string) => {
    const res = await apiClient.graphql({
        query: recoverTenantStaff,
        variables: { id }
    }) as { data: { recoverTenantUser: { message: string, success: boolean } } };
    if (res?.data?.recoverTenantUser?.success) {
        return res?.data?.recoverTenantUser;
    }
    throw new Error(res?.data?.recoverTenantUser?.message || "Fail to restore Tenant User. try again")
}

export const useEnableMFA = (onSuccess?: () => void) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (newTodo: Partial<TenantStaffDataType>) => {
            return await updateTenantStaffHandler({ id: newTodo?.id, enable_mfa: newTodo?.enable_mfa })
        },
        onSuccess: () => {
            toast.success("MFA enabled successfully!");
            onSuccess?.();
            queryClient.invalidateQueries({ queryKey: ['getTenantStaff'] })
        },
        onError: (error) => {
            toast.error(error?.message || "Failed to enable MFA. Please try again.");
        },
    })
}


