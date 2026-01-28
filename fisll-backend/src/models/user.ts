// lambda-fns/Tenant.ts
type UserRequest = {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    about: string;
    username: string;
    country_code: string;
    group: string;
    enable_mfa: boolean;
    display_name: string;
    profile_url: string;
    notification: boolean;
    referral_by: string;
    latitude: string;
    longitude: string;
    current_sub_title: string;
}

type TenantUserRequest = {
    id: string;
    first_name: string;
    last_name: string;
    profile_url: string;
    email: string;
    display_name: string;
    notification: boolean;
    enable_mfa: boolean;
    about: string;
    status: string;
    group: string;
    phone: string;
    image_proccess?: string;
}
export const USER_STATUS = {
    active: "active",
    inactive: "inactive",
}
type AddUserSandBoxRequest = {
    user_id:[string]
}
export { UserRequest, TenantUserRequest,AddUserSandBoxRequest };
