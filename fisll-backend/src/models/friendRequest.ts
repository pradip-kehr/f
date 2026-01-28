export type SendFrendRequest = {
    sender_id: string;
    receiver_id: string;
    is_cancelled?: boolean;
}
export type getFriendRequest = {
    id: string;    
    page?: number;
    pageSize?: number;
    search?: string;
}
 export type blockFriendRequest = {
    user_id?:string;
    blocked_user_id?:string;
 }
 export type getBlockUserRequest = {
    user_id?:string;
    page?: number; 
    pageSize?: number; 
    search?: string
 }

 export interface FriendRequestLogData {
    type: string;
    data: any;
    created_at: string;
}

export const FRIEND_REQUEST_STATUS = ['pending', 'accepted', 'rejected'];