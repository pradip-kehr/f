export const STARTER_LEVEL = {
    "starter": "starter",
    "member": "member",
    "premier": "premier"    
}
export type uploadCourseTaskFromUserRequest = {    
    content_type:string
    file_type:string
    hash:string
}
export type submitCourseTaskRequest = {    
    course_id:string
    module_id:string
    section_id:string    
    content_file_type:string
    source:string  
    tags:string 
}
export const TASK_TYPES = {
    single_time: { value: "single-time", label: "Single-Time" },
    multi_day: { value: "multi-day", label: "Multi-Day" },
    referral: { value: "referral", label: "Referral" },
}
export type getSectionTasksRequest = {
    section_id:string
}
export type submitReferralEvidenceRequest = {
    course_id:string
    module_id:string
    section_id:string   
    type:string 
    content_file_type:string
    source:string  
    tags:string 
}
export const uploadCourseTaskFileTypes=["mp4","jpg","jpeg","png","webp","mov","avi","mkv",'gif','svg','bmp'];
