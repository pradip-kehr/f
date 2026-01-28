import { SIDEBAR_DETAILS } from "@/util";

export type RoleDataType = {
    id?: string;
    display_name: string;
    role_name: string;
    description: string;
    status?: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string;
    userCount?: number;
    Permissions?: PermissionsDataType[]
}
export type PermissionsDataType = {
    id?: string;
    can_create?: boolean;
    can_delete?: boolean;
    can_update?: boolean;
    can_view?: boolean;
    module_id?: string;
    role_id?: string;
}

export type ModuleDataType = {
    id: string;
    label: string;
    parent?: string | null;
    slug: keyof typeof SIDEBAR_DETAILS;
    path?: string | null;
    dynamic_path?: string | null;
    status: string;
}
export type SaveRoleRequest = Omit<RoleDataType, "createdAt" | "updatedAt" | "deletedAt" | "status" | "role_name">

export type InstructorDataType = {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    display_name: string;
    profile_url: string;
}
