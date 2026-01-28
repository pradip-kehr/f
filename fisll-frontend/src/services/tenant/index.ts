import { getTenants } from "@/graphql/queries"
import { apiClient, REFETCH_INTERVAL_SHORT } from "@/util"
import { GetTenantsDataType, TenantDataType } from "./types";
import { createTenant, deleteTenant, restoreTenantMutation, updateTenant } from "@/graphql/mutation";
import { useQuery } from "@tanstack/react-query";


export const useGetTenantsData = ({ page, limit, search, sortBy, sortOrder, is_deleted }: { page: number, limit: number, search: string; sortBy: string, sortOrder: "asc" | "desc", is_deleted: boolean }) => useQuery({
    queryKey: ['tenants', { page, limit, search, sortBy, sortOrder, is_deleted }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getTenants,
            variables: {
                is_deleted,
                pageSize: limit,
                page,
                search
            }
        }) as {
            data: {
                getTenants: GetTenantsDataType
            }
        };
        if (res?.data?.getTenants?.data) {
            return res?.data?.getTenants as GetTenantsDataType;
        }
        return {
            data: [],
            page: 0,
            pageSize: limit,
            success: false,
            total: 0
        } as GetTenantsDataType;
    },
    staleTime: REFETCH_INTERVAL_SHORT,
    // enabled:true

});

export const createTenantHandler = async (tenant: Partial<TenantDataType>) => {
    const res = await apiClient.graphql({
        query: createTenant,
        variables: { tenantReq: tenant }
    }) as { data: { createTenant: { message: string, success: boolean } } };
    if (res?.data?.createTenant?.success) {
        return res?.data?.createTenant;
    }
    throw new Error(res?.data?.createTenant?.message || "Fail to create Tenant. try again")
}

export const updateTenantHandler = async (tenant: Partial<TenantDataType>) => {
    const res = await apiClient.graphql({
        query: updateTenant,
        variables: { tenantReq: tenant }
    }) as { data: { updateTenant: { message: string, success: boolean } } };
    if (res?.data?.updateTenant?.success) {
        return res?.data?.updateTenant;
    }
    throw new Error(res?.data?.updateTenant?.message || "Fail to update Tenant. try again")
}

export const deleteTenantHandler = async (tenantId: string) => {
    const res = await apiClient.graphql({
        query: deleteTenant,
        variables: { tenantId }
    }) as { data: { deleteTenant: { message: string, success: boolean } } };
    if (res?.data?.deleteTenant?.success) {
        return res?.data?.deleteTenant;
    }
    throw new Error(res?.data?.deleteTenant?.message || "Fail to delete Tenant. try again")
}

export const restoreTenantHandler = async (tenantId?: string) => {
    const res = await apiClient.graphql({
        query: restoreTenantMutation,
        variables: { tenantId }
    }) as { data: { recoverTenant: { message: string, success: boolean } } };
    if (res?.data?.recoverTenant?.success) {
        return res?.data?.recoverTenant;
    }
    throw new Error(res?.data?.recoverTenant?.message || "Fail to restore Tenant. try again")
}

