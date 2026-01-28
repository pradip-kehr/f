
export type CreateCourseRequest = {
    id?: string;
    title: string;
    description: string;
    category_id: string;
    is_active: string;
    level_id: string;
    badge_id: string;
    title_id: string;
    thumbnail: string;
    created_by: string;
    video_url?: string;
    completion_message?: string;
    instructor_ids?: string[];
}
export const SUBSCRIBE_COURSE_STATUS = {
    ACTIVE: "active",
    INACTIVE: "inactive",
};

export type GenerateSignedUrlRequest = {
    file_type: string;
    hash: string;
};

export type GetCourseAdminRequest = {
    page: number;
    pageSize: number;
    search?: string;
    category?: string;
    id?: string;
    status?: string;    
}
export type GetCourseRequest = {
    page: number;
    pageSize: number;
    search?: string;
    category?: string[];
    id?: string;
    is_starter?: boolean;
    is_completed?: boolean;
    status?: string;
    xp_start?: number;
    xp_end?: number;
}
export type GetCourseUserRequest = {    
    is_starter?: boolean;      
    user_id?: string;
}
export const COURSE_STATUS = {
    active: "active",
    inactive: "inactive",
    deleted: "deleted",
    draft: "draft",
    archived: "archived",
    processing: "processing",
}

export const COURSE_STATUS_VALUES = {
    active: { value: 'active', label: 'Active' },
    inactive: { value: 'inactive', label: 'Inactive' },
    deleted: { value: 'deleted', label: 'Deleted' },
    archived: { value: 'archived', label: 'Archived' },
    processing: { value: 'processing', label: 'Processing' },
    uploading: { value: 'uploading', label: 'Uploading' },
};
export type Subscribers = {
    id: string;
    course_id: string;
    user_id: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
}
export type CategoryType = {
    id: string;
    title: string;
    description: string;
    status: string;
    created_by: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date;
}

export type GetCourseSubscribers = {
    page: number;
    pageSize: number;
    search?: string;
    course_id: string;
}

export type saveGameShareCountReq = {
    gameId: string;
    userId: string;
}
