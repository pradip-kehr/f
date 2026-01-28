
export type CommentUser = {
	id: string
	first_name: string
	last_name: string
	email: string
	username: string
	display_name: string
	profile_url: string
	user_profile: string
}

export type CommentReq = {
	comment_id: string;
	comment: string;
	reel_id: string;
}

export type UpdateCommentReq = {
	reel_id: string;
    comment_id: string;
	comment: string;
}
export type GetRepliesRequest = {
	commentId: string;
	page: number;
	pageSize: number;
	search: string
}
export type GetCommentsRequest = {
	reel_id: string;
	page: number;
	pageSize: number;
	search: string
}
export type GetCommentsDataReq = {
	reel_id: string;
	pageSize: number;
	search: string
	exclusive_start_key?: Record<string, any> | undefined
}
export type GetCommentRepliesDataReq={
    reel_id: string;
    comment_id: string;
	pageSize: number;
	search: string
	exclusive_start_key?: Record<string, any> | undefined
}
export type DeleteCommentReq ={
    reel_id: string;
    reply_id?: string;
    comment_id: string;
}
export type CommentLikeReq ={
    comment_id: string;
    reel_id: string;
}
export type lastEvaluatedKeyLike={
    comment_id:string;
    reel_id:string;
    user_id:string
}
