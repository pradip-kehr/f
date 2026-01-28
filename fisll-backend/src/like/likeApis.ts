import { DeleteCommand, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
// import { Users, Reels } from "../../models";
import { Users } from "../../db/models/Users";
import { Reels } from "../../db/models/Reels";
import { setCache } from "../cache";
import { getOptimizedImage, SHORT_CACHE_TIME } from "../helper";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { GetReelLikeType, LikeReelReq } from "../models/like";
import { addCustomLog } from "../helper/addCustomeLog";
import { ERROR_LOG } from "../comman/constance";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { Op } from "sequelize";

const client = new SQSClient({});

const REEL_LIKE_TABLE = process.env.REEL_LIKE_TABLE!;

export const likeReel = async (req: LikeReelReq, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");

        const key = {
            reel_id: req?.reel_id,
            like_id: `user#${user?.id}`
        };
        const existingLike = await ddbDocClient.send(new GetCommand({
            TableName: REEL_LIKE_TABLE,
            Key: key,
        }));
        if (existingLike.Item) {
            const deleteLikePro = ddbDocClient.send(new DeleteCommand({
                TableName: REEL_LIKE_TABLE,
                Key: key,
            }));
            const reelLikeDecreasePro = Reels.decrement("total_likes", {
                by: 1,
                where: { id: req?.reel_id },
            });
            const [deleteLike, reelLikeDecrease] = await Promise.all([
                deleteLikePro,
                reelLikeDecreasePro
            ]);
        } else {
            const createLikePro = ddbDocClient.send(new PutCommand({
                TableName: REEL_LIKE_TABLE,
                Item: {
                    ...key,
                    first_name: user?.first_name,
                    last_name: user?.last_name,
                    username: user?.username,
                    display_name: user?.display_name,
                    profile_url: user?.profile_url ? getOptimizedImage(user?.profile_url) : "",
                    user_id: user?.id,
                    createdAt: new Date().toISOString(),
                },
            }));
            const reelLikeIncreasePro = Reels.increment("total_likes", {
                by: 1,
                where: { id: req?.reel_id },
            });
            const [createdLike, reelLikeIncrease] = await Promise.all([
                createLikePro,
                reelLikeIncreasePro
            ]);
        }
        const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
        const params = {
            MessageBody: JSON.stringify({
                reel_id: req?.reel_id,
                event: "REEL_LIKED",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                user_id: user?.id,
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.reels.key,
                metric: MODULE_METRICS.reels.metrics.liked.key,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        await client.send(new SendMessageCommand(params));
        console.info("likeReel gamificationLevelQueueUrl", gamificationLevelQueueUrl);
        const reel = await Reels.findOne({
            where: { id: req?.reel_id },
            attributes: ["total_likes", "total_comments", "total_views"],
            raw: true,

        });
        await setCache('reel:stats', req?.reel_id, reel, SHORT_CACHE_TIME);
        return {
            message: "like updated successfully",
            success: true,
        };
    } catch (e) {
        console.error("LikeReel Error", e);
        const customLogData = {
            service_type: "likeReel",
            type: "failed_to_update_like",
            data: req,
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "failed to update like",
            success: false
        };
    }
}

export const getReelLikes = async ({ reel_id, exclusive_start_key, pageSize = 10, search = "" }: GetReelLikeType, username: string) => {
    try {
        const likesData = await ddbDocClient.send(new QueryCommand({
            TableName: REEL_LIKE_TABLE,
            KeyConditionExpression: 'reel_id = :reel_id AND  begins_with(like_id, :like_id)',
            FilterExpression: 'contains(#display_name, :search)',
            ExpressionAttributeNames: {
                '#display_name': 'display_name'
            },
            ExpressionAttributeValues: {
                ':reel_id': reel_id,
                ':search': search,
                ':like_id': "user#"
            },
            Limit: pageSize,
            ...(exclusive_start_key ? { ExclusiveStartKey: exclusive_start_key } : {}),
            ScanIndexForward: false,
        }));
        let data = likesData?.Items || [];
        for (const item of data) {
            item.profile_url = getOptimizedImage(item?.profile_url)
        }
        console.info("getlikes", JSON.stringify(data));
        return {
            data: data,
            pageSize: pageSize,
            exclusive_start_key: likesData?.LastEvaluatedKey,
            message: "likes fetch successfully",
            success: true
        };
    } catch (e) {
        console.error("get reel like Error:", e)
        const customLogData = {
            service_type: "getReelLikes",
            type: "getReelLikes_failed",
            data: { reel_id, exclusive_start_key, pageSize, search },
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            data: [],
            pageSize: pageSize,
            message: "There was some problem while fetching likes.",
            success: false
        };
    }
}

export const getUserLikeHistory = async (user_id: string, username: string) => {
    try {
        let lastEvaluatedKey;
        let allItems: any[] = [];
        do {
            const result: any = await ddbDocClient.send(
                new QueryCommand({
                    TableName: process.env.REEL_LIKE_TABLE!,
                    IndexName: "user_id-createdAt-index",
                    Select: "SPECIFIC_ATTRIBUTES",
                    ProjectionExpression: "reel_id, createdAt",
                    KeyConditionExpression: 'user_id = :user_id',
                    ExpressionAttributeValues: {
                        ":user_id": user_id
                    },
                    ScanIndexForward: false,
                    ExclusiveStartKey: lastEvaluatedKey, // pagination
                })
            );
            allItems = allItems.concat(result.Items || []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);

        console.info("getUserLikeHistory", JSON.stringify(allItems));
        const reelIds = allItems.map(item => item.reel_id);
        const reels = await Reels.findAll({
            where: {
                id: {
                    [Op.in]: reelIds,
                },
            },
            attributes: ["id", "name", "description", "total_likes", "total_comments", "total_views"],
            raw: true,
        });
        console.info("getUserLikeHistory reels", JSON.stringify(reels));
        const reelsMap = new Map(
            reels.map(reel => [reel.id, reel])
        );
        const mergedResponse = allItems.map(item => {
            const reel = reelsMap.get(item.reel_id);
            if (!reel) return null;
            return {
                reel_id: item.reel_id,
                likedAt: item.createdAt,
                ...reel,
            };
        }).filter(Boolean);
        console.info("getUserLikeHistory mergedResponse", JSON.stringify(mergedResponse));
        return {
            data: mergedResponse,
            message: "likes fetch successfully",
            success: true
        };
    } catch (e) {
        console.error("get user like history Error:", e)

        const customLogData = {
            service_type: "getUserLikeHistory",
            type: "getUserLikeHistory_failed",
            data: { user_id },
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            data: [],
            message: "There was some problem while fetching likes.",
            success: false
        };
    }
}

