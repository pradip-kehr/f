export type TenantDataType = {
    id?: string
    name?: string
    email?: string
    address?: string
    phone?: string
    username?: string
    status?: string
    created_at?: string
    updated_at?: string
    deleted_at?: string
}

export type GetTenantsDataType = {
    data: TenantDataType[]
    success: boolean
    page: number
    pageSize: number
    total: number
}