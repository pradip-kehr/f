export type CreateForumRequest = {
  title: string;
  postDescription: string;
  userId: string;
  courseId: string;
  groupId: string;
  source:string
  category?: string
};

export interface UpdateForumRequest extends CreateForumRequest {
  forumId: string;
}

export type GetForumsRequest = {
  courseId?: string;
  groupId?: string;
};

export type CreateForumReplyRequest = {
  comment: string;
  userId: string;
  forumId: string;
  source:string
};

export type CreateForumReplyLikeRequest = {
  userId: string;
  replyId: string;
};

export type CreateForumLikeRequest = {
  userId: string;
  forumId: string;
};

export type CreateForumFavouriteRequest = {
  userId: string;
  forumId: string;
};

export type GetForumDetailByIdRequest = {
  forumId: string;
};

export type uploadForumImageSignURLRequest = {
    user_id: string;
    file_type: string;
    content_type: string;
    hash:string;
};
