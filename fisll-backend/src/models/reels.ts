export type UploadVideoSignedUrlArgType = {
    name: string;
    file_type: string;
    hash:string; 
}

export type SaveReelType = {
    id?: string;
    name: string;
    description?: string;
    category?: string;
    videoUrl: string;
    streamingUrl?: string;
    tags?: string;
    duration?: number;
    thumbnail?: string;
    status?: string;
    challenge_id?: string;
    visibility?: string;
    is_challenge?: boolean;
    location?: string;
    has_audio?: boolean;
}
export const REEL_STATUS = ['pending', 'active', 'inactive', 'deleted', 'archived', 'in_review'];
export const REEL_VISIBILITY = ['public', 'private', 'friend'];
export const REELS_STATUS = {
    active: { value: 'active', label: 'Active' },
    inactive: { value: 'inactive', label: 'Inactive' },
    deleted: { value: 'deleted', label: 'Deleted' },
    archived: { value: 'archived', label: 'Archived' },
    processing: { value: 'processing', label: 'Processing' },
    uploaded: { value: 'uploaded', label: 'Uploaded' },
    in_review: { value: 'in_review', label: 'In Review' },
    error: { value: "error", lable: "Error" }
};
export type ReelUser = {
    id: string
    first_name: string
    last_name: string
    email: string
    username: string
    display_name: string
    profile_url: string
    user_profile: string
}
export type GetReelArgType = {
    page: number;
    pageSize: number;
    user_id?: string;
    status?: string;
    category?: string;
    search?: string;
    reel_type?: string;
    is_challenge?: boolean;
}

export type getReelReportRequest = {
    id: string;
    page: number;
    pageSize: number;
}

export const REEL_REPORT_REASONS: { [key: number]: string } = {
    1: "Spam content",
    2: "Content is violent",
    3: "Harassment or bullying",
    4: "Nudity or sexual content",
    5: "Hate speech",
    6: "Other",
};
