export type uploadCourseImageReqest = {    
    file_category:string
    file_extension:string
    hash:string
}
export type UpdateRequiredCoursesAdminRequest = {
    id: string;
    level: string;
    required_order: number;
    parent_id: string;
}

export type UploadCourseVideoReq = {
    file_extension: string;
    hash: string;
}
