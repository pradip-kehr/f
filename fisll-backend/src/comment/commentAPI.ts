import { col, fn, literal, Op, Sequelize, where } from "sequelize";
// import { Users, Comments, Reels } from "../../models"
import { Comments } from "../../db/models/Comments";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import { CommentReq, GetCommentsRequest, UpdateCommentReq, GetRepliesRequest, GetCommentsDataReq, DeleteCommentReq, GetCommentRepliesDataReq, CommentLikeReq, lastEvaluatedKeyLike } from "../models/comment"
import path from "path";
import { getOptimizedImage, getSignedUrlFunction, maskBadWord, SHORT_CACHE_TIME } from "../helper";
// import AWS from 'aws-sdk';
import { setCache } from "../cache";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { BatchGetCommand, BatchWriteCommand, DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { addCustomLog } from "../helper/addCustomeLog";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { CommentLike } from "../../db/models/CommnetLike";
import { STATUS } from "../comman/constance";
import { Roles } from "../../db/models/Role";

const COMMENT_TABLE = process.env.COMMENT_TABLE!;
const COMMENT_LIKE_TABLE = process.env.COMMENT_LIKE_TABLE!;
const client = new DynamoDBClient({ region: process.env.AWS_REGION! });
const docClient = DynamoDBDocumentClient.from(client);
const sqsClient = new SQSClient({});

export const getComments = async ({ reel_id, page = 1, pageSize = 10, search = "" }: GetCommentsRequest, username: string) => {
    try {
        let searchLower = search?.toLowerCase() || "";

        const comments = await Comments.findAndCountAll({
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
                        "profile_url"
                    ],
                    required: false
                },
                {
                    model: Comments,
                    as: "replies",
                    attributes: [],
                    required: false
                },
            ],
            where: {
                status: {
                    [Op.ne]: "deleted"
                },
                reel_id: reel_id,
                parent_id: null,
                ...(searchLower ? {
                    [Op.or]: [
                        where(fn("LOWER", col("Comments.comment")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                        where(
                            fn("LOWER", fn("concat", col("creator.first_name"), " ", col("creator.last_name"))),
                            {
                                [Op.like]: `%${searchLower}%`,
                            }
                        ),
                        where(fn("LOWER", col("creator.display_name")), {
                            [Op.like]: `%${searchLower}%`
                        }),
                    ]
                } : {})
            },

            attributes: {
                include: [
                    [Sequelize.fn('COUNT', Sequelize.col('replies.id')), 'reply_count']
                ]
            },
            group: ['Comments.id', "creator.id"],
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            nest: true,
            // raw: true,
            subQuery: false
        })
        const data = await Promise.all([...comments?.rows?.map(async (commentInstance) => {
            const value = commentInstance.get({ plain: true })
            let profile = ""
            if (value?.creator?.profile_url) {
                let key = decodeURIComponent(value?.creator?.profile_url.replace(/\+/g, ' '));
                const ext = path.extname(key);
                let profile_url = `resolution-${key?.replace(ext, "")}_200${ext}`;
                profile = await getSignedUrlFunction({
                    Bucket: process.env.FISLL_ASSETS_BUCKET,
                    Key: profile_url,
                    Expires: 3600,
                });
            }
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
            }
        })])

        return {
            data: data,
            page: page,
            total: comments?.count?.length || 0,
            pageSize: pageSize,
            message: "comments fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getComment Error", error);

        const customLogData = {
            service_type: "fetchComment",
            type: "comment_fetch_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            data: [],
            page: page,
            total: 0,
            pageSize: pageSize,
            message: "There was some problem while fetching Comments.",
            success: false
        };
    }
}

export const getCommentsData = async ({ reel_id, pageSize = 100, search = "", exclusive_start_key }: GetCommentsDataReq, username: string) => {
    try {
        const user = await Users.findOne({ where: { username: username } });
        const searchLower = search?.toLowerCase() || "";
        const offset = ((exclusive_start_key?.comment_id || 1) - 1) * pageSize;
        const commentLikeTable = CommentLike.getTableName();
        const commentProP = await Comments.findAll({
            where: {
                reel_id,
                parent_id: null,
                [Op.or]: [
                    where(
                        fn("LOWER", fn("concat", col("creator.first_name"), " ", col("creator.last_name"))),
                        {
                            [Op.like]: `%${searchLower}%`,
                        }
                    ),
                    where(fn("LOWER", col("creator.display_name")), {
                        [Op.like]: `%${searchLower}%`,
                    }),
                    where(fn("LOWER", col("Comments.comment")), {
                        [Op.like]: `%${searchLower}%`,
                    }),
                ],
            },
            include: [
                {
                    model: Users,
                    as: "creator",
                },
                {
                    model: Comments,
                    as: "replies",
                    attributes: [],
                    required: false,
                },
                {
                    model: CommentLike,
                    as: "commentLikes",
                    attributes: [],
                    required: false,
                },
            ],
            attributes: {
                include: [
                    [
                        fn("COUNT", col("replies.id")), "reply_count",],

                    [
                        fn("COUNT", col("commentLikes.id")), "like_count",
                    ],
                    [
                        literal(`EXISTS (
                              SELECT 1
                              FROM ${commentLikeTable} cl
                              WHERE cl.comment_id = "Comments"."id"
                                AND cl.user_id = '${user?.id}'
                            )`),
                        "is_liked",
                    ],
                ],
            },
            group: [
                "Comments.id",
                "creator.id",
            ],
            subQuery: false,
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: offset
        });
        let [result,] = await Promise.all([commentProP,]);
        const data = [];
        if (result?.length > 0 && user?.id) {
            for (let i = 0; i < result?.length; i++) {
                let value = result?.[i].get({ plain: true });
                value = { ...value?.creator, ...value, user_id: value?.creator?.id }
                const profile = getOptimizedImage(value?.profile_url);
                data.push({
                    comment_id: value?.id,
                    ...value,
                    profile_url: profile,
                });

            }
        }
        console.info("getCommentRepliesData", JSON.stringify(data));
        return {
            data: data,
            pageSize: pageSize,
            message: `comments fetch successfully.`,
            exclusive_start_key: { comment_id: +(exclusive_start_key?.comment_id || 1) + 1 },
            success: true
        };
    } catch (e) {
        console.error("error getcomment data", e);
        const customLogData = {
            service_type: "fetchComment",
            type: "comment_fetch_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            pageSize: pageSize,
            message: "There was some problem while fetching Comments.",
            success: false
        };
    }
}

export const getCommentRepliesData = async ({ reel_id, comment_id, pageSize = 10, search = "", exclusive_start_key }: GetCommentRepliesDataReq, username: string) => {
    try {
        const user = await Users.findOne({ where: { username: username } });
        const searchLower = search?.toLowerCase() || "";
        const offset = ((exclusive_start_key?.comment_id || 1) - 1) * pageSize;
        const commentProP = await Comments.findAll({
            where: {
                reel_id,
                parent_id: comment_id,
                [Op.or]: [
                    where(
                        fn("LOWER", fn("concat", col("creator.first_name"), " ", col("creator.last_name"))),
                        {
                            [Op.like]: `%${searchLower}%`,
                        }
                    ),
                    where(fn("LOWER", col("creator.display_name")), {
                        [Op.like]: `%${searchLower}%`,
                    }),
                    where(fn("LOWER", col("Comments.comment")), {
                        [Op.like]: `%${searchLower}%`,
                    }),
                ],
            },

            include: [
                {
                    model: Users,
                    as: "creator",
                },
                {
                    model: Comments,
                    as: "replies",
                    attributes: [],
                    required: false,
                },
                {
                    model: CommentLike,
                    as: "commentLikes",
                    attributes: [],
                    required: false,
                },
            ],
            attributes: {
                include: [
                    [
                        fn("COUNT", col("replies.id")), "reply_count",],

                    [
                        fn("COUNT", col("commentLikes.id")), "like_count",
                    ],
                    [
                        literal(`EXISTS (
                              SELECT 1
                              FROM app_schema.comment_likes cl
                              WHERE cl.comment_id = "Comments"."id"
                                AND cl.user_id = '${user?.id}'
                            )`),
                        "is_liked",
                    ],
                ],
            },
            group: [
                "Comments.id",
                "creator.id",
            ],
            subQuery: false,
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: offset
        });
        const [result] = await Promise.all([commentProP]);
        const data = [];
        if (result?.length > 0 && user?.id) {
            for (let i = 0; i < result?.length; i++) {
                let value = result?.[i].get({ plain: true });
                value = { ...value?.creator, ...value, user_id: value?.creator?.id }
                const profile = getOptimizedImage(value?.profile_url);
                data.push({
                    ...value,
                    comment_id: value?.id,
                    profile_url: profile,
                });

            }
        }
        return {
            data: data,
            pageSize: pageSize,
            message: "comment Replies fetch successfully",
            exclusive_start_key: { comment_id: (exclusive_start_key?.comment_id || 0) + 1 },
            success: true
        };
    } catch (e) {
        console.error("error getcommentReply data", e);
        const customLogData = {
            service_type: "fetchCommentReply",
            type: "comment_reply_fetch_failed",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            pageSize: pageSize,
            message: "There was some problem while fetching Comments replies.",
            success: false
        };
    }
}

export const createComment = async (req: CommentReq, username: string) => {
    try {
        if (!req?.comment) {
            return {
                message: "Please enter comment.",
                success: false
            }
        }
        const userData = await Users.findOne({
            where: {
                username: username
            },
        });
        const user = userData?.toJSON();
        const isReply = !!req?.comment_id;
        const createCommentPro = Comments.create({
            reel_id: req.reel_id,
            comment: maskBadWord(req.comment),
            ...(isReply ? { parent_id: req.comment_id } : {}),
            created_by: user?.id,
            updated_by: user?.id,
            user_id: user?.id,
            status: STATUS.active.value,
        }, { returning: true });
        const reelCommentCountPro = Reels.increment("total_comments", {
            by: 1,
            where: { id: req?.reel_id },

        });
        const [createComment] = await Promise.all([
            createCommentPro,
            reelCommentCountPro
        ]);
        const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
        const command = new SendMessageCommand({
            MessageBody: JSON.stringify({
                event: "REEL_COMMENT",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                reel_id: req?.reel_id,
                user_id: user?.id,
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.reels.key,
                metric: MODULE_METRICS.reels.metrics.comments.key,
            }),
            QueueUrl: gamificationLevelQueueUrl!,
        });
        await sqsClient.send(command);
        console.info("commentReel gamificationLevelQueueUrl", gamificationLevelQueueUrl);
        const newComment = {
            comment_id: createComment.id,
            createdAt: createComment.createdAt,
            display_name: user.display_name,
            last_name: user.last_name,
            profile_url: getOptimizedImage(user.profile_url),
            updatedAt: createComment.updatedAt,
            first_name: user.first_name,
            comment: createComment.comment,
            parent_id: createComment.parent_id,
            reel_id: req.reel_id,
        }
        return {
            data: newComment,
            message: "Comment is added",
            success: true,
        }
    } catch (error) {
        console.error("Comment create error", error)
        const customLogData = {
            service_type: "createComment",
            type: "failed_to_create_comment",
            data: req,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: null,
            message: "Comment is not registered. please try again",
            success: false
        }
    }
}

export const updateComment = async (req: UpdateCommentReq, username: string) => {
    try {
        if (!req?.comment) {
            return {
                message: "please enter comment.",
                success: false
            }
        }
        const userData = await Users.findOne({
            where: {
                username: username
            },
        });
        const user = userData?.toJSON();
        await Comments.update({
            comment: maskBadWord(req.comment),
            updated_by: user?.id,
        },
            {
                where: {
                    id: req?.reel_id || req?.comment_id,
                    created_by: user?.id,
                }
            }
        );
        return {
            message: "Comment is updated.",
            success: true,
        }
    } catch (error) {
        console.error("Comment update error", error)
        const customLogData = {
            service_type: "updateComment",
            type: "failed_to_update_comment",
            data: req,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };

        await addCustomLog(customLogData);
        return {
            message: "Comment is not updated. please try again",
            success: false
        }
    }
}

export const getCommentReplies = async ({ commentId, page = 1, pageSize = 10, search = "" }: GetRepliesRequest, username: string) => {
    try {
        let searchLower = search?.toLowerCase() || "";
        const comments = await Comments.findAndCountAll({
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
                        "profile_url"
                    ],
                    required: false
                }
            ],
            where: {
                status: {
                    [Op.ne]: "deleted"

                },
                parent_id: commentId,
                [Op.or]: [
                    where(fn("LOWER", col("Comments.comment")), {
                        [Op.like]: `%${searchLower}%`
                    }),
                    where(
                        fn("LOWER", fn("concat", col("creator.first_name"), " ", col("creator.last_name"))),
                        {
                            [Op.like]: `%${searchLower}%`,
                        }
                    ),
                    where(fn("LOWER", col("creator.display_name")), {
                        [Op.like]: `%${searchLower}%`
                    }),
                ]
            },
            order: [["createdAt", "ASC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            nest: true,
            // raw: true
        })
        const data = await Promise.all([...comments?.rows?.map(async (commentInstance) => {
            const value = commentInstance.get({ plain: true })
            let profile = ""
            if (value?.creator?.profile_url) {
                let key = decodeURIComponent(value?.creator?.profile_url.replace(/\+/g, ' '));
                const ext = path.extname(key);
                let profile_url = `resolution-${key?.replace(ext, "")}_200${ext}`;
                profile = await getSignedUrlFunction({
                    Bucket: process.env.FISLL_ASSETS_BUCKET,
                    Key: profile_url,
                    Expires: 3600,
                });
            }
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
            }
        })])

        return {
            data: data,
            page: page,
            total: comments?.count,
            pageSize: pageSize,
            message: "Reels fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getCommentReplay", error);
        const customLogData = {
            service_type: "fetchCommentReply",
            type: "comment_replies_fetch_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            page: page,
            total: 0,
            pageSize: pageSize,
            message: "There was some problem while fetching Reel.",
            success: false
        };
    }
}

export const deleteComment = async (req: DeleteCommentReq, username: string) => {
    try {
        const userData = await Users.findOne({
            where: {
                username: username
            },
            include: [
                {
                    model: Roles,
                    as: 'role',
                    attributes: ['role_name'],
                    required: false
                },
            ],
        });
        const user = userData?.toJSON();
        const deleteCommentPro = Comments.update({
            status: STATUS.deleted.value,
            updated_by: user?.id,
            deletedAt: new Date(),
        },
            {
                where: {
                    id: req?.reply_id || req?.comment_id,
                    ...(user?.role?.role_name === "admin" ? {} : { user_id: user?.id }),
                }
            }
        );
        const reelCommentCountPro = Reels.decrement("total_comments", {
            by: 1,
            where: { id: req?.reel_id },

        });
        await Promise.all([
            deleteCommentPro,
            reelCommentCountPro
        ]);
        return {
            message: "Comment is deleted.",
            success: true
        }
    } catch (error) {
        console.error("comment delete error", error);
        const customLogData = {
            service_type: "deleteComment",
            type: "failed_to_delete_comment",
            data: req,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Comment is not deleted. please try again",
            success: false
        }
    }
}

export const commentLike = async (req: CommentLikeReq, username: string) => {
    try {
        console.info("commentLike", req);
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) throw new Error("User not found");

        const commentLike = await CommentLike.destroy({
            where: {
                comment_id: req?.comment_id,
                user_id: user?.id,
            },
            force: true,
        });
        console.info("commentLike", commentLike);
        if (!commentLike) {
            await CommentLike.create({
                comment_id: req?.comment_id,
                user_id: user?.id,
                createdAt: new Date().toISOString(),
            });
            console.info("commentLike created");
        }

        return {
            message: "like updated successfully",
            success: true,
        };
    } catch (e) {
        console.error("commentLike Error", e, req);
        const customLogData = {
            service_type: "commentLike",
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

async function fetchUserLikesForComments(comments: { comment_id: string }[], userId: string) {
    try {
        const keys = comments.map(comment => ({
            comment_id: comment?.comment_id,
            like_id: `user#${userId}`,
        }));

        const params = {
            RequestItems: {
                [COMMENT_LIKE_TABLE]: {
                    Keys: keys,
                },
            },
        };
        console.info("fetchUserLikesForComments params", params);
        // const result = await dynamo.batchGet(params).promise();
        const result = await docClient.send(new BatchGetCommand(params));
        console.info("fetchUserLikesForComments result", result);
        const likedItems = result.Responses?.[COMMENT_LIKE_TABLE] ?? [];
        const likedReelIds: string[] = [];
        for (const item of likedItems) {
            likedReelIds.push(item.comment_id);
        }
        console.info("fetchUserLikesForComments likedReelIds", likedReelIds);
        return likedReelIds;
    } catch (error) {
        console.error("fetchUserLikesForComments error", error);
        return [];
    }
}

// Static user data
const staticUser = {
    id: "user-123",
    first_name: "John",
    last_name: "Doe",
    display_name: "Johnny",
    profile_url: "resolution-profile-images/04685498-10e1-70b6-871d-5c567793dc3e_1753182087755_200.jpeg"
};
const chunkArray = (array: any[], size: number) =>
    Array.from({ length: Math.ceil(array.length / size) }, (_, i) =>
        array.slice(i * size, i * size + size)
    );

export const insertBatchComments = async (reel_id: string, count: number) => {
    const timestamp = Date.now();
    const items = [];

    for (let i = 0; i < count; i++) {
        const comment_id = `${timestamp + i}`;
        const now = new Date().toISOString();

        const item = {
            reel_id,
            comment_id,
            comment: maskBadWord(`This is a test comment #${i}`),
            created_by: staticUser.id,
            updated_by: staticUser.id,
            first_name: staticUser.first_name,
            last_name: staticUser.last_name,
            user_id: staticUser.id,
            display_name: staticUser.display_name,
            profile_url: getOptimizedImage(staticUser.profile_url),
            status: "active",
            createdAt: now,
            updatedAt: now
        };

        items.push(item);
    }

    const chunks = chunkArray(items, 25);
    console.info(`Writing ${count} items in ${chunks.length} batches...`);

    for (let i = 0; i < chunks.length; i++) {
        const batch = chunks[i];
        const params = {
            RequestItems: {
                [COMMENT_TABLE]: batch.map((item) => ({
                    PutRequest: { Item: item }
                }))
            }
        };

        try {
            // const res = await dynamo.batchWrite(params).promise();
            const res = await docClient.send(new BatchWriteCommand(params));
            if (res.UnprocessedItems && Object.keys(res.UnprocessedItems).length > 0) {
                console.warn(`Batch ${i + 1} has unprocessed items:`, res.UnprocessedItems);
            } else {
                console.info(`✅ Batch ${i + 1}/${chunks.length} inserted.`);
            }
        } catch (err) {
            console.error(`❌ Error in batch ${i + 1}:`, err);
        }
    }
};

export const userCommentHistory = async (user_id: string, lastEvaluatedKeyFromFrontend: lastEvaluatedKeyLike, username: string) => {
    try {
        console.info("userCommentHistory Params", { user_id, lastEvaluatedKeyFromFrontend });
        let lastEvaluatedKey;
        if (!!lastEvaluatedKeyFromFrontend) {
            lastEvaluatedKey = {
                comment_id: lastEvaluatedKeyFromFrontend.comment_id,
                reel_id: lastEvaluatedKeyFromFrontend.reel_id,
                user_id: lastEvaluatedKeyFromFrontend.user_id,
            };
        }
        let allItems: any[] = [];
        let scannedCount = 0;
        do {
            const result: any = await ddbDocClient.send(
                new QueryCommand({
                    TableName: process.env.COMMENT_TABLE!,
                    IndexName: "user_id-comment_id-index",
                    Select: "SPECIFIC_ATTRIBUTES",
                    ProjectionExpression: "reel_id,comment_id,#comment,createdAt",
                    KeyConditionExpression: 'user_id = :user_id',
                    ExpressionAttributeValues: {
                        ":user_id": user_id
                    },
                    ExpressionAttributeNames: {
                        "#comment": "comment"  // map the alias to actual attribute
                    },
                    ScanIndexForward: false,
                    Limit: 10,
                    ExclusiveStartKey: lastEvaluatedKey, // pagination
                })
            );
            allItems = allItems.concat(result.Items || []);
            lastEvaluatedKey = result.LastEvaluatedKey;
            scannedCount = result.ScannedCount;
            console.info("userCommentHistory lastEvaluatedKey 1", JSON.stringify(lastEvaluatedKey));
            console.info("userCommentHistory scannedCount 1", scannedCount);
        } while ((allItems.length === 0 && lastEvaluatedKey !== null && scannedCount > 1));
        console.info("userCommentHistory 2", JSON.stringify(allItems));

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
        const reelsMap = new Map(
            reels.map(reel => [reel.id, reel])
        );
        const mergedResponse = allItems.map(item => {
            const reel = reelsMap.get(item.reel_id);
            if (!reel) return null;
            return {
                reel_id: item.reel_id,
                comment_id: item.comment_id,
                comment: item.comment,
                commentAt: item.createdAt,
                ...reel,
            };
        }).filter(Boolean);

        if (mergedResponse.length > 0) {
            return {
                data: mergedResponse,
                exclusive_start_key: lastEvaluatedKey
            }
        }


        return {
            data: [],
            exclusive_start_key: lastEvaluatedKey
        };
    } catch (e) {
        console.error("get user like history Error:", e)
        const customLogData = {
            service_type: "userCommentHistory",
            type: "failed_to_fetch_user_comment_history",
            data: [],
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: [],
            exclusive_start_key: lastEvaluatedKeyFromFrontend
        }
    }
}
