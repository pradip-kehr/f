export type GetUserMatrixRequest = {
    userId: string;
    start: string;
    end: string;
}
export type GetUserMatrixResponse = {
    data: GetUserMatrixResponseData[];
    message: string;
    success: boolean;
}
export type GetUserMatrixResponseData = {
    event_type: string;
    count: number;    
}
