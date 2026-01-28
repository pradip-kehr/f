export type ChatUserRequest = {	
	receiver_id: string
	room_id: string	
}
export type getChatUsersRequest = {
    page?: number;
    pageSize?: number;
    search?: string;
}
export type uploadChatImageRequest ={
    chat_id:string
    file_type:string;
    file_extension:string;
}
export type challengeUser = {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    username: string;
    display_name: string;
    profile_url: string;
}
