export interface ChallengeRequest {
    id?: string;
    title: string;
    description: string;
    xp: number;
    course_id: string;
    status: string;
    instructions: string;
    tags: string;
    auto_approve: boolean;
    video_url?: string;
}
export interface GetChallengeAdminRequest {
    id?: string;
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
}
export interface GetChallengeReelsRequest {
    challenge_id?: string;
    page?: number;
    pageSize?: number;
    search?: string;
    reel_type?: string;
    status?: string;
}
export const CHALLENGE_STATUS = {
    ACTIVE: "active",
    INACTIVE: "inactive",
    DELETED: "deleted",
}
export interface UploadChallengeReelSignedUrlArgType {
    file_type: string;
    hash: string;
}
