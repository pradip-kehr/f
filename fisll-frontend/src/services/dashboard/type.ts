export type GetUsersCountsResponse = {
  getUsersCounts: UsersCounts;
};

type UsersCounts = {
  starter_user_count: string;
  new_signup_users_count: string;
  member_user_count: string;
  daily_active_users_count: string;
  active_users_count: string;
};

export type GetDailyActiveUsersResponse = {
  getDailyActiveUsers: {
    name: string;
    data: { x: string | number; y: number }[];
  };
};

// ------------------- Reels Views -------------------
export type GetReelsViewsResponse = {
  getReelsViews: {
    name: string;
    data: { x: string | number; y: number }[];
  };
};

// ------------------- Reels Likes -------------------
export type GetReelsLikesResponse = {
  getReelsLike: {
    name: string;
    data: { x: string | number; y: number }[];
  };
};

// ------------------- New Reels -------------------
export type GetNewReelsResponse = {
  getNewReels: {
    name: string;
    data: { x: string | number; y: number }[];
  };
};

export type GetTopCourseSubscribersResponse = {
  getTopCourseSubscribers: {
    title: string;
    subscribe_count: number;
    course_id: string;
  }[];
};

export type GetTopHashtagResponse = {
  getTopHashtag: {
    tag_name: string;
    tag_id: string;
    tag_count: number;
  }[];
};
