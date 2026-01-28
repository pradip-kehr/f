
export const CourseModuleStatus={
    ACTIVE:'active',
    INACTIVE:'inactive',
}

export type CourseModuleUser= {
	id: string
	first_name: string
	last_name: string
	email: string
	username: string
	display_name: string
	profile_url: string
	user_profile: string
}
export type CourseModuleRequest = {
    id?: string;
    course_id: string;
    title: string;
    description: string;
    xp: number;
    order?: number;
    status?: string;
    min_required_sections?: number;
    learning_objective?: string[];
    key_takeaways?: string[];
}
export type GetCourseModuleRequest={
    page: number;
    pageSize: number;
    search: string;
    course_id: string;
}
export type ModuleSectionData= {
    id?: string;
    module_id: string;
    title: string;
    description: string;
    source: string;
    type: string;
    duration: number;
    order?: number;
    status?: string;
    internal_process_status?: string;
}
