import { SendMessageCommand } from "@aws-sdk/client-sqs";
// import { Reels, ReelsWatch, Users } from "../../models";
import { Reels } from "../../db/models/Reels";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { Users } from "../../db/models/Users";
import { reelsWatchRequest } from "./reelManagementType";
import { SQSClient } from "@aws-sdk/client-sqs";
import { getOptimizedImage } from "../helper";
import { STATUS } from "../comman/constance";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { BatchGetCommand } from "@aws-sdk/lib-dynamodb";
import { addCustomLog } from "../helper/addCustomeLog";

const client = new SQSClient({});
const queueUrl = process.env.REELS_WATCH_BACKGROUND_QUEUE_URL!;
const REEL_LIKE_TABLE = process.env.REEL_LIKE_TABLE!;
const REEL_SAVE_TABLE = process.env.REEL_SAVE_TABLE!;

export const reelsWatch = async (reelsWatchRequest: reelsWatchRequest, username: string) => {
    try {
        const { user_id, reel_id, watch_time, repeat_again } = reelsWatchRequest;
        const command = new SendMessageCommand({
            QueueUrl: queueUrl,
            MessageBody: JSON.stringify({ data: reelsWatchRequest, functionName: "reelsWatch" }),
        });
        await client.send(command);
        return { success: true, message: "Reels Watched successfully" }
    } catch (error) {
        console.error("Error in reelsWatch", error);

        const customLogData = {
            service_type: "reelsWatch",
            type: "reelsWatch_failed",
            data: reelsWatchRequest,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return { success: false, message: "Unable to watch Reels" }
    }
}

export const getPreviouslyWatchedReels = async ({ page, pageSize }: { page: number, pageSize: number }, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found", data: [] }
        }

        const user_id = user?.id;

        const reels = await ReelsWatch.findAndCountAll({
            where: { user_id },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            include: [
                {
                    model: Reels,
                    as: "reel",
                    required: true,
                    include: [
                        {
                            model: Users,
                            as: "creator",
                            attributes: [
                                "id",
                                "first_name",
                                "last_name",
                                "email",
                                "username",
                                "display_name",
                                "profile_url",
                                "about"
                            ],
                            required: true,
                        }
                    ]
                }
            ]
        });
        console.info(reels, "REELS -->");
        const final_result = reels?.rows?.map(val => val.get({ plain: true }).reel);
        console.info(final_result, "REELS FORMATED -->")
        const data: any[] = [];

        if (reels && user?.id) {
            const likedReelIds = await fetchUserLikesForReels(final_result, user.id);
            const savedReelIds = await fetchUserSavedReels(final_result, user.id);
            console.info("fetchUserLikesForReels likedReelIds", likedReelIds);
            console.info("fetchUsersaveReels savedReelIds", savedReelIds);
            await Promise.all(final_result?.map(async (value) => {
                const profile = getOptimizedImage(value?.creator?.profile_url);
                data.push({
                    ...value,
                    is_liked: likedReelIds.includes(value?.id),
                    is_saved: savedReelIds.includes(value?.id),
                    creator: {
                        ...value?.creator,
                        profile_url: profile,
                    },
                    video_sign_url: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.streamingUrl}`,
                    thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.thumbnail}`,
                    ...(value?.challenge_id && value?.challenge?.status !== STATUS.active.value ? {
                        challenge_id: null,
                        is_challenge: false,
                    } : {}),
                });
            }));
        }

        return {
            data,
            page,
            total: reels?.count,
            pageSize,
            message: "Previously watched reels fetched successfully",
            success: true
        }
    } catch (error) {
        console.error("Error in getPreviouslyWatchedReels", error);

        const customLogData = {
            service_type: "getPreviouslyWatchedReels",
            type: "getPreviouslyWatchedReels_failed",
            data: { page, pageSize },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return { success: false, message: "Unable to fetch previously watched Reels", data: [], page: page, total: 0, pageSize: pageSize }
    }
}

export async function fetchUserLikesForReels(reels: Reels[], userId: string) {
    try {
        const keys = reels.map(reel => ({
            reel_id: reel?.id,
            like_id: `user#${userId}`,
        }));

        const params = {
            RequestItems: {
                [REEL_LIKE_TABLE]: {
                    Keys: keys,
                },
            },
        };
        const result = await ddbDocClient.send(new BatchGetCommand(params));
        const likedItems = result.Responses?.[REEL_LIKE_TABLE] ?? [];
        const likedReelIds: string[] = [];
        for (const item of likedItems) {
            likedReelIds.push(item.reel_id);
        }
        return likedReelIds;
    } catch (error) {
        console.error("fetchUserLikesForReels error", error);
        return [];
    }
}

export async function fetchUserSavedReels(reels: Reels[], userId: string) {
    if (!reels || reels.length === 0) {
        return [];
    }
    try {
        const keys = reels.map(reel => ({
            pk: reel?.id,
            sk: `user#${userId}`,
        }));

        const result = await ddbDocClient.send(new BatchGetCommand({
            RequestItems: {
                [REEL_SAVE_TABLE]: {
                    Keys: keys,
                    ConsistentRead: true,
                },
            },
        }));
        const savedItems = result.Responses?.[REEL_SAVE_TABLE] ?? [];
        const savedReelIds: string[] = [];
        for (const item of savedItems) {
            savedReelIds.push(item.reel_id);
        }
        return savedReelIds;
    } catch (error) {
        console.error("fetchUserSavesForReels error", error);
        return [];
    }
}
