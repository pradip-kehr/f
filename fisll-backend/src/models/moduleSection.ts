import { CreateQuestionnaireReq } from "./questionnaire"

export const ModuleSectionStatus={
    ACTIVE:'active',
    INACTIVE:'inactive',
}

export type ModuleSectionUser= {
	id: string
	first_name: string
	last_name: string
	email: string
	username: string
	display_name: string
	profile_url: string
	user_profile: string
}
export type ModuleSectionRequest = {
    id?: string;
    module_id: string;
    title: string;
    description: string;
    type: string;
    source: string;
    duration: number;
    order: number;
    status: string;
    task_type:string;
    task_interval:number;
    task_count:number;
    referral_count:number;
    questions?: CreateQuestionnaireReq[];
    auto_approve_task: boolean;
}
export type GetModuleSectionRequest={
    page: number;
    pageSize: number;
    search?: string;
    module_id: string;
}
export type UploadDocumentSignedUrlArgType={
    file_type: string;
    content_type:string;
    hash:string;
}
export type SectionTasksDataRequest={
    page: number;
	pageSize: number;
	search: string;
    section_id: string;
    status: string;
}
export type AllCourseSubmittedTasksRequest={
    page: number;
	pageSize: number;
	search: string;
    status: string;
}
export type TaskSectionsRequest={
    page: number;
	pageSize: number;
	search: string;
    status: string;
    auto_approve_task: string;
}
export type ApproveCourseTaskReq={
    user_id: string;
    task_id?: string;
    section_id: string;
    status: string;
    comment?:string;
}
export const VIDEO_TYPE=["mp4"];

export type CourseModuleReviewType = {
    id?: string;
    parent_id?: string;
    module_id: string;
    content:string;
}
export type GetCourseModuleReviewRequest={
    page: number;
    pageSize: number;
    search: string;
    module_id: string;
    parent_id: string;
    order: string;
}


