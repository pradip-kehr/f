
export type GetTasksectionsResponse = {
    data: CourseTasksectionsDataType[];
    message: string;
    success: boolean;
    page: number;
    pagesize: number;
    total: number;
}

export type CourseTasksectionsDataType = {
    id:string 
    module_id:string 
    title:string 
    description:string 
    type:string 
    source:string 
    duration:string 
    order:number
    status:string 
    created_by:string 
    createdAt:string 
    updatedAt:string 
    deletedAt:string 
    internal_process_status:string 
    task_type:string 
    task_interval:string 
    task_count:number
    auto_approve_task:boolean
    referral_count:number
    approved_tasks_count:number
    rejected_tasks_count:number
    in_review_tasks_count:number
    course_module:{
        id:string 
        title:string 
        description:string
        course:{
            id:string 
            title:string 
            description:string
            thumbnail:string
        }
    }
}

