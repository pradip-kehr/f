
export type ChallengeType = {
    id: string;
    title: string;
    description: string;
    xp?: number;
    created_by: string;
    instructions?: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    tags?: string;
    category?: string;
    course_id?: string;
    total_tag_reels?: number;
    creator?: ChallangeUserType;
    course?: ChallengeCourseType;
    auto_approve?: boolean;
    video_url?: string;
    internal_status?: string;
    thumbnail?: string;
}

export type ChallangeUserType = {
    id: string;
    first_name: string;
    last_name: string;
    profile_url: string;
    username: string;
    display_name: string;
}

export type ChallengeCourseType = {
    id: string;
    title: string;
    thumbnail: string;
    description: string;
}

export type CreateChallengeRequest = {
    title: string;
    description: string;
    category: string;
    xp: number;
    status: string;
    course_id: string;
    tags: string
}

export type UpdateChallengeRequest = {
    id: string;
    title?: string;
    description?: string;
    category?: string;
    xp?: number;
    status?: string;
    course_id?: string;
    tags?: string
    video_url?: string
}

export type CourseDataActivity = {
    id: string
    title: string
    description: string
    course_progress: string
    earned_xp: number
    thumbnail: string
    video_url: string
    createdAt: string
    updatedAt: string
}

export type ChallengeIntroVideoUploadState = {
    id: string
    file: File
    status: string
    videoUploadUrl: string
    file_path: string
    hash:string
}
