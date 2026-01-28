import { createRoleMutation, deleteRoleMutation, updateRoleMutation } from "@/graphql/mutation";
import { getInstructorsQuery, getModulesQuery, getRoleQuery } from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { InstructorDataType, ModuleDataType, RoleDataType, SaveRoleRequest } from "./types";
import { useQuery } from "@tanstack/react-query";

export const getRoles = async () => {
    try {
        const res = await apiClient.graphql({
            query: getRoleQuery,
            variables: {
                is_deleted: false,
                search: ""
            }
        }) as {
            data: {
                getRoles: { data: RoleDataType[], message: string, success: boolean }
            }
        };

        if (res?.data?.getRoles?.data) {
            return res?.data?.getRoles?.data;
        }
        return [] as RoleDataType[];
    } catch (error) {
        console.log(error)
        return [] as RoleDataType[];
    }
}

export const getModules = async () => {
    try {
        const res = await apiClient.graphql({
            query: getModulesQuery,
        }) as { data: { getRoleModulesList: ModuleDataType[] } };
        if (res?.data?.getRoleModulesList) {
            return res?.data?.getRoleModulesList;
        }
        console.error(res);
        return [];
    } catch (error) {
        console.error(error)
        return [];
    }
}

export const createRole = async (req: SaveRoleRequest) => {
    const res = await apiClient.graphql({
        query: createRoleMutation,
        variables: {
            roleReq: req
        }
    }) as { data: { createRole: { message: string; success: boolean } } };
    if (res?.data?.createRole?.success) {
        return res?.data?.createRole;
    }
    throw new Error(res?.data?.createRole?.message || "Fail to create Role. try again")
}

export const updateRole = async (req: SaveRoleRequest) => {
    const res = await apiClient.graphql({
        query: updateRoleMutation,
        variables: {
            roleReq: req
        }
    }) as { data: { updateRole: { message: string; success: boolean } } };
    if (res?.data?.updateRole?.success) {
        return res?.data?.updateRole;
    }
    throw new Error(res?.data?.updateRole?.message || "Fail to create Role. try again")
}

export const deleteRole = async (roleId: string) => {
    const res = await apiClient.graphql({
        query: deleteRoleMutation,
        variables: {
            roleId: roleId
        }
    }) as { data: { deleteRole: { message: string; success: boolean } } };
    if (res?.data?.deleteRole?.success) {
        return res?.data?.deleteRole;
    }
    throw new Error(res?.data?.deleteRole?.message || "Fail to delete Role. try again")
}

export const useGetInstructors = () => useQuery({
    queryKey: ["getInstructors"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getInstructorsQuery,
        }) as { data: { getInstructorData: { data: InstructorDataType[], message: string, success: boolean } } };
        if (res?.data?.getInstructorData?.data) {
            return res?.data?.getInstructorData?.data;
        }
        return [] as { id: string, first_name: string, last_name: string, email: string, display_name: string, profile_url: string }[];
    },
    staleTime: REFETCH_INTERVAL_MEDIUM
})



