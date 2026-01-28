import { QuestionSubmit } from "../quiz/type";

export type GetCoursesReq = {
    status: string;
    page: number;
    limit: number;
    search: string;
    category: string
    onSuccess?: (data?: CourseDataType[]) => void;
}

export type CourseDataType = {
    category: CategoryType;
    creator: CreatorType;
    category_id: string;
    createdAt: string;
    created_by: string;
    deletedAt?: string;
    description: string;
    id: string;
    is_active: string;
    level_id: string;
    badge_id: string;
    title_id: string;
    module_count: number;
    subscriber_count: number;
    thumbnail: string;
    video_url: string;
    internal_process_status: string;
    title: string;
    updatedAt: string;
    xp_required: number;
    parent_id?: string;
    level?: string;
    required_order?: number;
    gamification_badge?: Badge
    gamification_title?: Title
    gamification_level?: Level
    completion_message:string;
    instructor_ids?: string[];
};
export type CreatorType = {
    display_name: string;
    email: string;
    first_name: string;
    id: string;
    last_name: string;
    profile_url: string;
    username: string;
    user_profile: string;
};
export type GetCoursesResponse = {
    data: CourseDataType[];
    course_stats?: {
        active_count: number;
        draft_count: number;
        total_subscribers: number;
    }
    message: string;
    page: number;
    total: number;
    pageSize: number;
    success: boolean;
};

export type CategoryType = {
    id: string;
    title: string;
    description: string;
};

export type GetCategoryListResponse = {
    data: CategoryType[];
    message: string;
    success: boolean;
}

export type CourseModuleDataType = {
    course_id: string;
    createdAt: string;
    deletedAt?: string;
    description: string;
    id: string;
    title: string;
    updatedAt: string;
    xp: number;
    status: string;
    section_count: number;
    order: number;
    min_required_sections?: number;
    sections: ModuleSectionDataType[];
    learning_objective?: string[];
    key_takeaways?: string[];
    course: Partial<CourseDataType>
}
export type GetCourseModuleResponse = {
    data: CourseModuleDataType[];
    message: string;
    page: number;
    pageSize: number;
    total: number;
    success: boolean;
}
export type ModuleSectionDataType = {
    createdAt: string;
    description: string;
    duration: string;
    id: string;
    module_id: string;
    order: number;
    source: string;
    title: string;
    type: string;
    updatedAt: string;
    status: string;
    task_type?: string;
    task_interval?: number;
    task_count?: number;
    referral_count?: number;
    auto_approve_task?: boolean;
}
export type GetModuleSectionResponse = {
    data: ModuleSectionDataType[];
    message: string;
    page: number;
    pageSize: number;
    success: boolean;
}
export type CreateModuleSectionReq = {
    id?: string
    module_id: string
    title: string
    description: string
    type: string
    source: string
    order: number
    questions?: Partial<(Omit<QuestionSubmit, "question_options"> & { question_options: string })>[]
    status: string
    task_type?: string;
    task_interval?: number;
    task_count?: number;
    referral_count?: number;
}

export type CourseSUbscriberUserType = {
    id: string
    user_id: string;
    course_id: string;
    status: string;
    first_name: string;
    last_name: string;
    email: string;
    username: string;
    display_name: string;
    profile_url: string;
};

export type UserWithSectionTask = {
    id: string;
    status: string;
    first_name: string;
    last_name: string;
    email: string;
    username: string;
    display_name: string;
    profile_url: string;
    course_tasks: [CourseTaskType]
}

export type CourseTaskType = {
    id: string;
    course_id: string;
    module_id: string;
    section_id: string;
    user_id: string;
    status: string;
    content_file_type: string;
    source: string;
    thumbnail: string;
    tags: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string;
    comment?: string;
    auto_approved?: boolean;
}

export type SectionDataTypeRes = {
    course_name: string;
    createdBy: string;
    description: string;
    duration: string;
    id: string;
    module_id: string;
    module_name: string;
    order: number;
    source: string;
    status: string;
    title: string;
    type: string;
    updatedBy: string;
    task_type: string;
    task_interval: number;
    task_count: number;
    referral_count: number;
    auto_approve_task: boolean;
}

export const CATEGORY = [
    { name: "Faith", value: "faith" },
    { name: "Integrity", value: "integrity" },
    { name: "Sacrifice", value: "sacrifice" },
    { name: "Leadership", value: "leadership" },
    { name: "Legacy", value: "legacy" }
]
export const COURSE_STATUS = {
    active: "Active",
    draft: "Draft",
    archived: "Archived"
}
export const COURSE_STATUS_VALUES = {
    active: { value: 'active', label: 'Active' },
    inactive: { value: 'inactive', label: 'Inactive' },
    deleted: { value: 'deleted', label: 'Deleted' },
    archived: { value: 'archived', label: 'Archived' },
    processing: { value: 'processing', label: 'Processing' },
    uploading: { value: 'uploading', label: 'Uploading' },
};

export const COURSE_CONTENT_TYPES = {
    video: { value: 'video', label: 'Video', color: "#ef4444" },
    audio: { value: 'audio', label: 'Audio', color: "#8b5cf6" },
    image: { value: 'image', label: 'Image', color: "#8b5cf6" },
    pdf: { value: 'pdf', label: 'PDF', color: "#10b981" },
    text: { value: 'text', label: 'Text', color: "#8042da" },
    quiz: { value: 'quiz', label: 'Quiz', color: "#f59e0b" },
    survey: { value: 'survey', label: 'Survey', color: "#054faf" },
    task: { value: 'task', label: 'Task', color: "#aa3200" },
    meeting: { value: 'meeting', label: 'Meeting', color: "#ec4899" },
    activity: { value: 'activity', label: 'Activity', color: "#34d399" }
}

export const TASK_TYPES = {
    single_time: { value: "single-time", label: "Single-Time" },
    multi_day: { value: "multi-day", label: "Multi-Day" },
    referral: { value: "referral", label: "Referral" },
}

export type CourseSubscribersDataType = {
    id: string
    course_id: string
    user_id: string
    status: string
    createdAt: string
    updatedAt: string
    deletedAt: string
    first_name: string
    last_name: string
    email: string
    username: string
    display_name: string
    profile_url: string
    completion_ratio?: string
    phone: string
}
export type CourseModuleReviewDataType = {
    id: string
    parent_id: string
    module_id: string
    user_id: string
    content: string
    createdAt: string
    updatedAt: string
    deletedAt: string
    created_by: string
    updated_by: string
    reply_count: number
    creator: {
        id: string
        first_name: string
        last_name: string
        email: string
        username: string
        display_name: string
        profile_url: string
        about: string
    }
}
