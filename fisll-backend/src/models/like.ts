
import { NativeAttributeValue } from "@aws-sdk/util-dynamodb";
export type LikeReelReq = {
    reel_id: string;
}

export type GetReelLikeType = {
    reel_id: string;
    pageSize?: number;
    search?: string;
    exclusive_start_key?: Record<string, NativeAttributeValue> | undefined
}
export type LikeUsers = {
    reel_id: string
    user_id: string
    last_name: string
    first_name: string
    user_profile: string
    display_name: string
    profile_url: string
    createdAt: string
}
