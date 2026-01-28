export type reelsWatchRequest = {
    user_id: string;
    reel_id: string;
    watch_time: number;
    repeat_again: boolean;
};

export type previouslyWatchedReelsRequest = {
    page: number;
    pageSize: number;
}