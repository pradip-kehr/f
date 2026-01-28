export const categories = ["Nature", "Food", "Entertainment", "Technology", "Sports", "Music", "Education", "Travel"]
export const REEL_STATUS = {
    active: { value: 'active', label: 'Active' },
    inactive: { value: 'inactive', label: 'Inactive' },
    deleted: { value: 'deleted', label: 'Deleted' },
    archived: { value: 'archived', label: 'Archived' },
    processing: { value: 'processing', label: 'Processing' },
    uploading: { value: 'uploading', label: 'Uploading' },
};
export const REEL_VISIBILITY = {
    public: { value: 'public', label: 'Public' },
    private: { value: 'private', label: 'Private' },
    friend: { value: 'friend', label: 'Friend' },
}
export const SYSTEM_REEL_STATUS: string[] = [REEL_STATUS?.processing.value]
export type ReelStatus = keyof typeof REEL_STATUS;

export type ReelUploadStatus = "uploading" | "paused" | "cancelled" | "completed" | "error"
export interface UploadState {
    id: string
    name: string
    description?: string;
    videoUrl: string;
    videoUploadUrl: string;
    category?: string;
    tags?: string;
    status: ReelUploadStatus
    file: File
    duration?: number;
    thumbnail?: string;
    progress: number
    speed: number
    timeRemaining: number // seconds
    error?: string
    has_audio?: boolean
    hash?: string;
    video_sign_url?: string;
    visibility?: string
}

export interface SaveReelType {
    id?: string
    name: string
    description?: string
    videoUrl: string
    tags?: string
    status?: ReelStatus
    category?: string
    duration?: number;
    thumbnail?: string;
    challenge_id?: string
    is_challenge?: boolean
    has_audio?: boolean
    visibility?: string
}
export interface UpdateReelType {
    id?: string
    name: string
    description?: string
    tags?: string
    visibility?: string
}

export type ReelDataType = {
    id: string,
    category: string;
    created_by: string;
    createdAt: string;
    creator: ReelUser,
    deletedAt: string;
    description: string;
    name: string;
    status: string;
    tags: string;
    updatedAt: string;
    updated_by: string;
    videoUrl: string;
    streamingUrl?: string;
    has_audio?: boolean;
    video_sign_url: string;
    duration?: number
    total_views?: number
    total_comments?: number;
    total_likes?: number;
    total_reports?: number;
    is_challenge?: boolean;
    challenge_reels_count?: number;
    thumbnail?: string;
    visibility: string;
    file?: File;
    hash?: string;
    videoUploadUrl?: string;
}
export type ReelUser = {
    display_name: string;
    user_profile: string;
    email: string;
    first_name: string;
    id: string;
    last_name: string;
    profile_url: string;
    username: string;
    followers?: number
}

export type GetReelRequestType = {
    page: number
    pageSize: number
    status?: string
    category?: string
    search?: string
    reelType?: string;
}

export type CommentExclusiveStartKey = { reel_id: string; comment_id: string }

export type GetCommentRequest = {
    reel_id: string
    exclusive_start_key?: null | CommentExclusiveStartKey
    pageSize: number
    search?: string

}
export type GetCommentRepliesRequest = {
    comment_id: string
    pageSize: number
    search?: string
    exclusive_start_key?: null | ExclusiveStartKey
    reel_id: string

}

export type ExclusiveStartKey = { reel_id: string; like_id: string }

export type GetReelLikesReq = {
    reel_id: string
    pageSize: number
    search?: string
    exclusive_start_key?: null | ExclusiveStartKey

}
export type CommentDataType = {
    comment_id: string
    reel_id: string
    parent_id: string
    comment: string
    created_by: string
    updated_by: string
    status: string
    createdAt: string
    updatedAt: string
    deletedAt: string
    reply_count: number
    // creator: ReelUser
    display_name: string;
    user_profile: string;
    email: string;
    first_name: string;
    last_name: string;
    profile_url: string;
    username: string;
    followers?: number;
    like_count: string | null
}

export type LikeDataType = {
    createdAt: string
    created_by: string
    display_name: string
    email: string
    user_profile: string
    username: string
    reel_id: string
    profile_url: string
    last_name: string
    like_id: string
    first_name: string
}

export type GetReelView = {
    id: string
}

export type GetReelReport = {
    id: string;
    page: number;
    pageSize: number;
}

export type userView = {
    first_name: string
    last_name: string
    display_name: string
    id: string
    profile_url: string
    email: string
}
export type ViewDataType = {
    user_id: string
    watch_time: number
    createdAt: string
    user: userView
}

export type ReportDataType = {
    createdAt: string;
    id: string;
    reason: string;
    reel_id: string;
    user_id: string;
    user: {
        username: string;
        profile_url: string;
        notification: boolean;
        longitude?: string;
        latitude?: string;
        last_name: string;
        id: string;
        first_name: string;
        fcm_token: string;
        enable_mfa: boolean;
        email?: string;
        display_name: string;
        current_sub_title?: string;
        country_code?: string;
        about?: string;
    }
}
