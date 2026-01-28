import { ModuleDataType, PermissionsDataType } from "../role/types"

export type TenantStaffDataType = {
    id?: string
    first_name: string
    last_name: string
    about: string | null
    email: string
    group: string
    phone: string
    status: string
    createdAt: string
    deletedAt: string
    updatedAt: string
    title?: string
    role: RoleType
    notification: boolean
    profile_url?: string;
    enable_mfa?: boolean;
    username?: string
    display_name?: string
    modules?: ModuleWithPermissionType[]
    gamification_sub_title?: {
        id: string
        title: string
    }
    agora_user_id?: string
}
export type ModuleWithPermissionType = (ModuleDataType & { permission: PermissionsDataType })

export type ModuleItemWithChildrenType = ModuleWithPermissionType & {
    children?: ModuleItemWithChildrenType[]
}

export type RoleType = {
    description: string
    display_name: string
    role_name: string
}

export type GetTenantStaffsDataType = {
    data: TenantStaffDataType[]
    success: boolean
    page: number
    pageSize: number
    total: number
}
export type SaveTenantStaffType = Omit<TenantStaffDataType, "about" | "status" | "createdAt" | "updatedAt" | "deletedAt" | "role">