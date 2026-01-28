export type RolesRequest = {
    id?: string;
    role_name: string;
    display_name: string;
    description: string;
    status: string;
    Permissions: PermissionRequest[];
}

export type PermissionRequest = {
    id?: string;
    module_id: string;
    role_id: string;
    can_view: boolean;
    can_create: boolean;
    can_update: boolean;
    can_delete: boolean;
}


export const ROLES = {
    ADMIN: 'admin',
    INSTRUCTOR: 'instructor'
}
