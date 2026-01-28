import { TenantStaffDataType } from "../tenant-staff/types";

export type UserDataType = TenantStaffDataType;

export type GetUsersDataType = {
    data: UserDataType[]
    page: number
    pageSize: number
    total: number
}

export type UserActivityLogType = {
    last_login: LoginActivityType[],
    profile_update: ProfileUpdateActivityType[]
}
export type CommentActivityType = {
    created_at: string;
    data: string;
    type: string;
}
export type LoginActivityType = {
    clientType?: string,
    created_at: string,
    type: string
}

export type ProfileUpdateActivityType = {
    created_at: string;
    data: string;
    type: string;
}

export type UserXpPointsHistoryType = {
    module_title: string;
    earned_xp: number;
    createdAt: string;
}
export type lastEvaluatedKeyLike = {
    comment_id: string;
    reel_id: string;
    user_id: string;
}

export type UserCommentHistoryType = {
    commentAt: string;
    description: string;
    comment_id: string;
    comment: string;
    reel_id: string;
    id: string;
    name: string;
    total_views: number;
    total_likes: number;
    total_comments: number
}
export type UserCommentHistoryDataType = {
    data: UserCommentHistoryType[]
    exclusive_start_key: lastEvaluatedKeyLike
}

export type UserEventDataResponse = {
    app: number
    event_id: number
    session_id: number
    amplitude_event_type: string
    device_brand: string
    device_manufacturer: string
    device_model: string
    location_lat: string
    location_lng: string
    amplitude_id: number
    paying: string
    user_creation_time: string
    sample_rate: string
    is_attribution_event: string
    partner_id: string
    source_id: string
    device_id: string
    user_id: string
    client_event_time: string
    event_type: string
    version_name: string
    platform: string
    os_name: string
    os_version: string
    data_type: string
    device_family: string
    device_type: string
    device_carrier: string
    ip_address: string
    country: string
    language: string
    library: string
    city: string
    region: string
    event_time: string
    client_upload_time: string
    server_upload_time: string
    server_received_time: string
    start_version: string
    uuid: string
    raw_event_type: string
    os: string
}

export type CurrentLevelDetail = {
    current_level: string,
    progress?: number,
    logic_type: string,
    conditions: {
        is_completed: boolean,
        message: string
    }[]
}

export type GroupMembers = {
    id?: string
    user_id: string
    display_name: string
    first_name: string
    last_name: string
    email: string
    role: string
    profile_url?: string;
    agora_user_id?: string
}
