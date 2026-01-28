import { col, fn, literal, Op, Sequelize, where } from "sequelize";
// import { Challenges, FriendRequest, HashTags, ReelReport, Reels, ReelsHashtags, ReelsWatch, Users } from "../../models";
import { Challenges } from "../../db/models/Challenges";
import { FriendRequest } from "../../db/models/FriendRequest";
import { HashTags } from "../../db/models/HashTags";
import { ReelReport } from "../../db/models/ReelReport";
import { Reels } from "../../db/models/Reels";
import { ReelsHashtags } from "../../db/models/ReelsHashtags";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { Users } from "../../db/models/Users";
import { getOptimizedImage, PutSignedUrlFunction, SHORT_CACHE_TIME } from "../helper";
import { getReelReportRequest, REEL_REPORT_REASONS, REEL_VISIBILITY, REELS_STATUS, SaveReelType, UploadVideoSignedUrlArgType } from "../models/reels";
import { REEL_STATUS, GetReelArgType } from "../models/reels";
import { getCache, setCache, } from "../cache";
import { ERROR_LOG, STATUS, VISIBILITY } from "../comman/constance";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { addCustomLog } from "../helper/addCustomeLog";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { BatchGetCommand, DeleteCommand, GetCommand, PutCommand, PutCommandInput, QueryCommand } from "@aws-sdk/lib-dynamodb";

import { DynamoDBClient, DescribeTableCommand } from "@aws-sdk/client-dynamodb";
import { Comments } from "../../db/models/Comments";

// const dynamo = new AWS.DynamoDB.DocumentClient();
const REEL_LIKE_TABLE = process.env.REEL_LIKE_TABLE!;
const REEL_SAVE_TABLE = process.env.REEL_SAVE_TABLE!;

export const generateUploadVideoSignedUrl = async (args: UploadVideoSignedUrlArgType) => {
    try {
        const { file_type } = args;
        const key = `reels/${Date.now()}.${file_type}`;
        let signedUrl = '';
        signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_VIDEO_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `video/${file_type}`,
            ContentMD5: args.hash
        });
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("generateUploadVideoSignedUrl:error", error);
        return { signedUrl: "" };
    }
}

export const getReels = async ({ page = 1, pageSize = 10, search = "" }: GetReelArgType, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || ""
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        const reelViewCacheValue: any = user?.id ? await getCache("user:views", user?.id) || [] : [];
        // console.log("Associations on Reels:", Object.keys(Reels.associations));
        const reels = await Reels.findAndCountAll({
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
                },
                {
                    model: Challenges,
                    as: "challenge",
                    required: false,
                    attributes: ["status", "id"],
                },
                // {
                //     model: Comments,
                //     as: "user_comments",
                //     attributes: [],
                //     required: false,
                //     where: { status: STATUS.active.value },
                // },
                // ...(searchLower.startsWith("#")
                //     ? [
                //         {
                //             model: HashTags,
                //             as: "hashtags",
                //             through: { attributes: [] },
                //             attributes: ["id", "tag_name"],
                //             required: true,
                //             where: { tag_name: searchLower },
                //         },
                //     ]
                //     : []),
            ],
            where: {
                status: REELS_STATUS.active.value,
                ...(searchLower ? {} : { created_by: { [Op.ne]: user?.id } }),
                [Op.and]: [
                    {
                        [Op.or]: [
                            { visibility: VISIBILITY.public.value },
                            {
                                [Op.and]: [
                                    { visibility: VISIBILITY.friend.value },
                                    Sequelize.where(
                                        Sequelize.literal(`EXISTS (
                                          SELECT 1
                                          FROM ${FriendRequest.getTableName()} fr
                                          WHERE fr.status = 'accepted'
                                            AND (
                                              (fr.sender_id = "Reels"."created_by" AND fr.receiver_id = :userId)
                                              OR
                                              (fr.receiver_id = "Reels"."created_by" AND fr.sender_id = :userId)
                                            )
                                        )`),
                                        true // <-- forces Sequelize to keep it
                                    ),
                                ],
                            },
                        ],

                        ...(!!searchLower
                            ? [
                                {
                                    [Op.or]: [
                                        where(fn("LOWER", col("Reels.name")), {
                                            [Op.like]: `%${searchLower}%`,
                                        }),
                                        where(fn("LOWER", col("Reels.tags")), {
                                            [Op.like]: `%${searchLower}%`,
                                        }),
                                        where(fn("LOWER", col("Reels.description")), {
                                            [Op.like]: `%${searchLower}%`,
                                        }),
                                        where(fn("LOWER", col("Reels.category")), {
                                            [Op.like]: `%${searchLower}%`,
                                        }),
                                        where(
                                            fn(
                                                "LOWER",
                                                fn(
                                                    "concat",
                                                    col("creator.first_name"),
                                                    " ",
                                                    col("creator.last_name")
                                                )
                                            ),
                                            {
                                                [Op.like]: `%${searchLower}%`,
                                            }
                                        ),
                                        where(fn("LOWER", col("creator.display_name")), {
                                            [Op.like]: `%${searchLower}%`,
                                        }),
                                    ],
                                },
                            ]
                            : []),
                    },
                    ...(reelViewCacheValue.length > 0 && searchLower?.length == 0
                        ? [
                            {
                                id: { [Op.notIn]: reelViewCacheValue }, // exclude reels already watched
                            },
                        ]
                        : []),
                ],
            },
            // attributes: {
            //     include: [
            //         [
            //             fn("COUNT", col("user_comments.id")), "totalComments",
            //         ],
            //     ],
            // },
            // group: ["Reels.id", "creator.id", "challenge.id"],
            replacements: { userId: user?.id },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            nest: true,
            // raw: true,
            subQuery: false,
        });
        console.info("getReels pkkk", JSON.stringify(reels));

        const data: any[] = [];

        if (reels && user?.id) {
            const likedReelIds = await fetchUserLikesForReels(reels?.rows.map((reel) => reel.get({ plain: true })), user.id);
            const savedReelIds = await fetchUserSavedReels(reels?.rows.map((reel) => reel.get({ plain: true })), user.id);
            console.info("fetchUserLikesForReels likedReelIds", likedReelIds);
            console.info("fetchUsersaveReels savedReelIds", savedReelIds);
            await Promise.all(reels?.rows?.map(async (reel) => {
                const value = reel.get({ plain: true });
                const profile = getOptimizedImage(value?.creator?.profile_url);
                data.push({
                    ...value,
                    // total_comments: value?.totalComments || 0,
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
        const total = reels?.count || 0;
        return {
            data: data,
            page: page,
            total: total,
            pageSize: pageSize,
            message: "Reels fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getReels mobile app Error", error)
        const customLogData = {
            service_type: "getReels",
            type: "failed_to_fetch_reels",
            data: error,
            errorMessage: error,
            error: ERROR_LOG.error,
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

export const getReelsDataAdmin = async ({ page = 1, pageSize = 10, status = "all", reel_type = "", category = "all", search = "" }: GetReelArgType) => {
    try {
        const searchLower = search?.toLowerCase() || ""
        const reelsPro = Reels.findAndCountAll({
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
                    required: false
                }
            ],
            where: {
                status: {
                    [Op.ne]: "deleted"
                },
                [Op.and]: [
                    ...(status !== "all" ? [where(fn("LOWER", col("Reels.status")), {
                        [Op.like]: `%${status?.toLowerCase() || ""}%`
                    })] : []),
                    ...(category !== "all" ? [where(fn("LOWER", col("Reels.category")), {
                        [Op.like]: `%${category?.toLowerCase() || ""}%`
                    })] : []),
                    ...(reel_type ? [where(col("Reels.is_challenge"), {
                        [Op.eq]: reel_type === "challenge"
                    })] : []),
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("Reels.name")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.tags")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.status")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.category")), {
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
                ],

            },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            // nest: true,
            // raw: true
        });
        const activeReelPro = Reels.count({
            where: { status: STATUS.active.value }
        })
        const totalReelsPro = Reels.count({
            where: { status: { [Op.ne]: STATUS.deleted.value } }
        })
        const [reels, likes, activeReelCount, totalReels] = await Promise.all([reelsPro, getApproxItemCount(REEL_LIKE_TABLE), activeReelPro, totalReelsPro]);
        console.info("getReelsDataAdmin", JSON.stringify(reels), likes, activeReelCount, totalReels, reel_type);
        const data = reels?.rows?.map((value) => {
            value = value.get({ plain: true });
            let profile = getOptimizedImage(value?.creator?.profile_url);
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
                video_sign_url: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.streamingUrl}`,
                thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.thumbnail}`

            }
        })
        return {
            data: data,
            page: page,
            total: reels?.count,
            total_active: activeReelCount,
            total_reels: totalReels,
            total_likes: likes,
            pageSize: pageSize,
            message: "Reels fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getReelsDataAdmin", error)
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

export const getReelDetailById = async (id: string, username: string) => {
    try {
        const userPro = Users.findOne({ where: { username: username } });
        const reel_report = ReelReport.getTableName();

        let reelPro = Reels.findOne({
            where: { id: id },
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
            attributes: {
                include: [
                    [
                        literal(`(
                            SELECT COUNT(*)
                            FROM ${reel_report} rr
                            WHERE rr.reel_id = "Reels"."id"
                            AND rr."deletedAt" IS NULL
                        )`),
                        "total_reports"
                    ]
                ]
            },
            // raw: true,
            nest: true,
        });
        const [reelInstance, userData] = await Promise.all([reelPro, userPro]);
        const reel = reelInstance?.get({ plain: true });
        const user = userData?.toJSON()

        console.info(reel, "REEL DETAIL BY ID");
        if (!reel?.id || !user?.id) {
            console.error("getReelDetailById Error", reel, id)
            return {
                data: null,
                message: "Unable to find reel data",
                success: false
            }
        }
        const likedReelIds = await fetchUserLikesForReels([reel], user.id);
        const savedReelIds = await fetchUserSavedReels([reel], user.id);
        console.info("getReelDetailById likedReelIds", likedReelIds);
        const details = {
            ...reel,
            is_liked: likedReelIds.includes(reel?.id),
            is_saved: savedReelIds.includes(reel?.id),
            video_sign_url: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${reel?.streamingUrl}`,
            thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${reel?.thumbnail}`,
            creator: {
                ...reel?.creator,
                user_profile: getOptimizedImage(reel?.creator?.profile_url)
            },
        }
        return {
            data: details,
            message: "Reel data fetch successfully",
            success: true
        }
    } catch (error) {
        console.error("getReelDetailById Error", error)
        const customLogData = {
            service_type: "getReelDetailById",
            type: "failed_to_get_reel_detail",
            data: id,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: null,
            message: "Unable to find reel data",
            success: false
        }
    }
}

export const createReel = async (data: SaveReelType, username: string) => {
    try {

        const userData: any = await Users.findOne({
            where: { username: username }
        });
        const user = userData?.toJSON()
        const reel = await Reels.create({
            name: data?.name,
            description: data?.description,
            category: data?.category,
            created_by: user?.id,
            updated_by: user?.id,
            videoUrl: data?.videoUrl,
            tags: data?.tags ? addHashInTags(data?.tags).join(",") : "",
            duration: data?.duration || 0,
            thumbnail: data?.thumbnail || "",
            status: REELS_STATUS.processing.value,
            ...(data?.location ? { location: data?.location } : {}),
            ...(data?.challenge_id ? { challenge_id: data?.challenge_id } : {}),
            visibility: data?.visibility || VISIBILITY.public.value,
            is_challenge: !!data?.is_challenge,
            has_audio: !!data?.has_audio,
        });

        // if (data?.tags && reel?.id) {
        //     await handleTagsForReel(data?.tags, reel?.id, user?.id);
        // }
        if (reel?.id) {
            const pathParts = data?.videoUrl?.split('/');
            const fileName = pathParts?.pop();
            const baseName = fileName?.split('.')[0];
            const covertedPath = `${pathParts?.join('/')}/${baseName}/${baseName}.0000000.jpg`;
            console.info("covertedPath ", covertedPath);
            const thumbnailUrl = `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${covertedPath}`;
            console.info("thumbnailUrl ", thumbnailUrl);
            const queueUrl = process.env.REEL_BACKGROUND_QUEUE_URL!;
            const client = new SQSClient({});
            const command = new SendMessageCommand({
                QueueUrl: queueUrl,
                MessageBody: JSON.stringify({
                    data: {
                        event: "REEL_CREATED",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                        reel_id: reel?.id,
                        user_id: user?.id,
                        type: "reel",
                        reel_name: data?.name,
                        thumbnail_url: thumbnailUrl
                    }, functionName: "createReelDeeplink"
                }),
            });
            await client.send(command);
            // const { link } = await createBranchIODeepLink(user?.id, reel?.id, 'reel', data?.name, thumbnailUrl);
            // await Reels.update({ deep_link: link }, { where: { id: reel?.id } });
        }
        console.info("createReel", data, reel)

        if (data?.tags && reel?.id) {
            // NOTE: if it's challenge don't call the sqs it's creating problem
            if (!reel?.challenge_id) {
                const queueUrl = process.env.REEL_BACKGROUND_QUEUE_URL!;
                const client = new SQSClient({});
                const command = new SendMessageCommand({
                    QueueUrl: queueUrl,
                    MessageBody: JSON.stringify({
                        data: {
                            event: "REEL_TAGS_CHECK",
                            version: "1.0",
                            occurredAt: new Date().toISOString(),
                            tags: data?.tags,
                            reel_id: reel?.id,
                            user_id: user?.id
                        }, functionName: "checkHashTags"
                    }),
                });
                await client.send(command);
            } else {
                const tagsArray = addHashInTags(data?.tags);
                const tagIds: string[] = [];
                await Promise.all(tagsArray.map(async (tagName) => {
                    let hashtag = await HashTags.findOne({ where: { tag_name: tagName } });
                    if (!hashtag) {
                        hashtag = await HashTags.create(
                            {
                                tag_name: tagName,
                                created_by: user.id,
                                updated_by: user.id,
                            },
                        );
                    }
                    tagIds.push(hashtag.id);
                    await ReelsHashtags.create(
                        {
                            reel_id: reel.id,
                            tag_id: hashtag.id,
                            created_by: user.id,
                            updated_by: user.id,
                        },
                    );
                }));
            }
        }
        return {
            message: "Reel created successfully",
            success: true
        };
    } catch (error) {
        console.error("createReel Error", error)
        const customLogData = {
            service_type: "createReel",
            type: "failed_to_create_reel",
            data: data,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to create Reel",
            success: false
        };

    }
}

export const updateReelData = async (data: SaveReelType, username: string) => {
    try {
        if (!!data?.status && !REEL_STATUS?.includes((data?.status || ""))) {
            return {
                success: false,
                message: `Reel status can't be  changed to ${data?.status}.`
            }
        }
        const userData = await Users.findOne({
            where: { username: username }
        });
        const user = userData?.toJSON()
        if (!user?.id) {
            return {
                success: false,
                message: `Reel is not updated. because user not found.`
            }
        }
        const reel = await Reels.update({
            ...(data?.name ? { name: data?.name } : {}),
            ...(data?.description ? { description: data?.description } : {}),
            ...(data?.category ? { category: data?.category } : {}),
            updated_by: user?.id,
            tags: data?.tags ? addHashInTags(data?.tags).join(",") : "",
            ...(data?.location ? { location: data?.location } : {}),
            ...(data?.visibility ? { visibility: data?.visibility } : {}),
            ...(data?.is_challenge != null ? { is_challenge: !!data?.is_challenge } : {}),
            ...(data?.has_audio != null ? { has_audio: !!data?.has_audio } : {}),
        }, {
            where: {
                id: data.id,
            },
        });
        console.info("updateReelData", data, reel)
        if (data?.tags && data?.id) {
            // await handleTagsForReel(data?.tags, data?.id, user?.id);
            const queueUrl = process.env.REEL_BACKGROUND_QUEUE_URL!;
            const client = new SQSClient({});
            const command = new SendMessageCommand({
                QueueUrl: queueUrl,
                MessageBody: JSON.stringify({
                    data: {
                        event: "REEL_TAGS_CHECK",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                        tags: data?.tags,
                        reel_id: data?.id,
                        user_id: user?.id
                    }, functionName: "checkHashTags"
                }),
            });
            await client.send(command);
        }
        return {
            message: "Reel updated successfully",
            success: true
        };
    } catch (error) {
        console.error("updateReelData Error", error)
        const customLogData = {
            service_type: "updateReelData",
            type: "failed_to_update_reel",
            data: data,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to update Reel.",
            success: false
        };
    }
}

export const deleteReelData = async (id: string, username: string) => {
    try {
        const reel = await Reels.update({
            status: 'deleted',
            deletedAt: new Date(),
        }, {
            where: { id: id }
        })
        return {
            success: true,
            message: "Reel deleted successfully."
        }
    } catch (error) {
        console.error("deleteReelData Error", error)

        const customLogData = {
            service_type: "deleteReelData",
            type: "failed_to_delete_reel",
            data: id,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Reel is not deleted. try again"
        }
    }
}

export const updateReelStatus = async (id: string, status: string, username: string) => {
    try {
        if (!REEL_STATUS?.includes(status)) {
            return {
                success: true,
                message: `Reel status can't be  changed to ${status}.`
            }
        }
        const reel = await Reels.update({
            status: status
        }, {
            where: { id: id }
        })
        return {
            success: true,
            message: `Reel status changed to ${status} successfully.`
        }
    } catch (error) {
        console.error("updateReelStatus Error", error)

        const customLogData = {
            service_type: "updateReelStatus",
            type: "failed_to_update_reel_status",
            data: id,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Unable to change reel status."
        }
    }
}

export const updateReelVisibility = async (id: string, visibility: string) => {
    try {
        if (!REEL_VISIBILITY?.includes(visibility)) {
            return {
                success: true,
                message: `Reel visibility can't be  changed to ${visibility}.`
            }
        }
        const reel = await Reels.update({
            visibility: visibility
        }, {
            where: { id: id }
        })
        return {
            success: true,
            message: `Reel visibility changed to ${visibility} successfully.`
        }
    } catch (error) {
        console.error("updateReelvisibility Error", error)
        return {
            success: false,
            message: "Unable to change reel visibility."
        }
    }
}

export const getReelTotalLikesAndComments = async (id: string, username: string) => {
    try {
        let reels: { total_likes: number, total_comments: number, total_views: number } | null = null;
        let cache = true;
        reels = await getCache('reel:stats', id);
        if (!reels) {
            cache = false;
            reels = await Reels.findOne({
                where: { id: id, deletedAt: null },
                attributes: ["total_likes", "total_comments", "total_views"],
                raw: true,
            });
            await setCache('reel:stats', id, reels, SHORT_CACHE_TIME);
        }
        return {
            data: reels,
            message: `Reel stats fetch successfully ${cache ? "from cache" : ""}`,
            success: true
        }
    } catch (error) {
        console.error("getReelTotalLikesAndComments Error", error)
        const customLogData = {
            service_type: "getReelTotalLikesAndComments",
            type: "failed_to_get_reel_stats",
            data: id,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            data: null,
            message: "Unable to find reel stats",
            success: false
        }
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

async function getApproxItemCount(tableName: string) {
    try {
        const client = new DynamoDBClient({});
        const data = await client.send(new DescribeTableCommand({ TableName: tableName }));
        return data?.Table?.ItemCount || 0; // approximate count
    } catch (error) {
        console.error("getApproxItemCount error", error);
        return 0;
    }
}

export async function saveReelShareCount(request: any, username: string) {
    try {
        const { reelId, userId } = request;
        if (
            !reelId?.trim() ||
            !userId?.trim()
        ) {
            throw new Error("Missing required fields");
        }
        const reel = await Reels.update(
            {
                share_count: Sequelize.literal(
                    `COALESCE("share_count", 0) + 1`
                ),
            },
            {
                where: { id: reelId },
                returning: true,
            }
        );
        const params: PutCommandInput = {
            TableName: process.env.REEL_SHARE_TABLE,
            Item: {
                pk: `reel-${reelId}-${Date.now()}`,
                sk: `user-${userId}-${Date.now()}`,
                reel_id: reelId,
                user_id: userId,
                createdAt: new Date().toISOString(),
            },
        };
        await ddbDocClient.send(new PutCommand(params));

        console.info("saveReelShareCount success", reel, reelId);

        const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
        const sqs = new SQSClient({});
        const QueueParams = {
            MessageBody: JSON.stringify({
                reel_id: reelId,
                user_id: userId,
                event: "REEL_SHARED",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
                module: MODULE_METRICS.reels.key,
                metric: MODULE_METRICS.reels.metrics.shared.key,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        try {
            await sqs.send(new SendMessageCommand(QueueParams));
        } catch (error) {
            console.error("failed to Share Reel", error)
        }


        return { success: true, message: "Reel shared successfully" };
    } catch (error) {
        console.info("saveReelShareCount error", error);

        const customLogData = {
            service_type: "saveReelShareCount",
            type: "failed_to_share_reel",
            data: request,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return { success: false, message: "Unable to share reel" };
    }
}

export const getReelsWithoutChallenge = async ({ page = 1, pageSize = 10, search = "" }: GetReelArgType, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }
        const searchLower = search?.toLowerCase() || "";
        const reelsPro = Reels.findAll({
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
                    required: false
                }
            ],
            where: {
                status: {
                    [Op.ne]: "deleted"
                },
                challenge_id: null,
                is_challenge: {
                    [Op.in]: [false, null],
                },
                created_by: user?.id,
                [Op.and]: [
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("Reels.name")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.tags")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.status")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.category")), {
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
                ],

            },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            nest: true,
            // raw: true
        });
        const [reels] = await Promise.all([reelsPro]);
        console.info("getReelsWithoutChallenge", JSON.stringify(reels));
        const data = reels?.map((reel) => {
            const value = reel.get({ plain: true });
            let profile = getOptimizedImage(value?.creator?.profile_url);
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
                thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.thumbnail}`

            }
        })
        return {
            data: data,
            page: page,
            pageSize: pageSize,
            message: "without challenge reels fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getReelsWithoutChallenge", JSON.stringify(error));

        const customLogData = {
            service_type: "getReelsWithoutChallenge",
            type: "failed_to_fetch_without_challenge_reels",
            data: { page, pageSize, search },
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

export const updateReelChallenge = async (data: { id: string, challenge_id: string, challenge_tag: string }, username: string) => {
    try {
        const user_pro = Users.findOne({
            where: { username: username }
        });
        const hash_tag_pro = HashTags.findOne({
            where: { tag_name: data?.challenge_tag }
        });
        const [userData, hash_tag] = await Promise.all([user_pro, hash_tag_pro]);
        const user = userData?.toJSON()

        const reel_pro = Reels.update({
            challenge_id: data.challenge_id,
            is_challenge: true,
            updated_by: user?.id,
            tags: Sequelize.fn(
                "CONCAT",
                Sequelize.col("tags"),
                ",",
                data?.challenge_tag
            ),
            updatedAt: new Date(),
        }, {
            where: {
                id: data.id,
            },
        });

        const create_reel_entry_pro = ReelsHashtags.create({
            reel_id: data?.id,
            tag_id: hash_tag?.id,
            created_by: user?.id,
            updated_by: user?.id,
        });
        const [reel, create_reel_entry] = await Promise.all([reel_pro, create_reel_entry_pro]);
        return {
            message: "Reel challenge updated successfully",
            success: true
        };
    } catch (error) {
        console.error("updateReelChallenge Error", error)
        const customLogData = {
            service_type: "updateReelChallenge",
            type: "failed_to_update_reel_challenge",
            data: data,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Unable to update Reel challenge.",
            success: false
        };
    }
}

export const getUserReels = async ({ page = 1, pageSize = 10, user_id, status = "all", category = "all", search = "", is_challenge }: GetReelArgType, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                data: [],
                page: page,
                total: 0,
                pageSize: pageSize,
                message: "User not found",
                success: false
            };
        }
        const reelsPro = Reels.findAndCountAll({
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
                    required: false
                }
            ],
            where: {
                created_by: user_id,
                status: {
                    [Op.ne]: "deleted"
                },
                ...(typeof is_challenge === 'boolean' ? { is_challenge } : {}),
                [Op.and]: [
                    (user_id != user?.id ? {
                        [Op.or]: [
                            { visibility: VISIBILITY.public.value },
                            {
                                [Op.and]: [
                                    { visibility: VISIBILITY.friend.value },
                                    Sequelize.where(
                                        Sequelize.literal(`EXISTS (
                                  SELECT 1
                                  FROM ${FriendRequest.getTableName()} fr
                                  WHERE fr.status = 'accepted'
                                    AND (
                                      (fr.sender_id = "Reels"."created_by" AND fr.receiver_id = :userId)
                                      OR
                                      (fr.receiver_id = "Reels"."created_by" AND fr.sender_id = :userId)
                                    )
                                )`),
                                        true // <-- forces Sequelize to keep it
                                    )
                                ]
                            }
                        ]
                    } : {}),
                    ...(status !== "all" ? [where(fn("LOWER", col("Reels.status")), {
                        [Op.like]: `%${status?.toLowerCase() || ""}%`
                    })] : []),
                    ...(category !== "all" ? [where(fn("LOWER", col("Reels.category")), {
                        [Op.like]: `%${category?.toLowerCase() || ""}%`
                    })] : []),
                    (searchLower ? {
                        [Op.or]: [
                            where(fn("LOWER", col("Reels.name")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.tags")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.description")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.status")), {
                                [Op.like]: `%${searchLower}%`
                            }),
                            where(fn("LOWER", col("Reels.category")), {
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
                ],

            },
            replacements: { userId: user?.id },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            nest: true,
            // raw: true,
            subQuery: false,
        });
        const [reels] = await Promise.all([reelsPro]);
        console.info("getUserReels hellooo", JSON.stringify(reels));
        const data = reels?.rows?.map((reel) => {
            const value = reel.get({ plain: true });
            let profile = getOptimizedImage(value?.creator?.profile_url);
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
                video_sign_url: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.streamingUrl}`,
                thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.thumbnail}`

            }
        })
        return {
            data: data,
            page: page,
            total: reels?.count,
            pageSize: pageSize,
            message: "Reels fetch successfully",
            success: true
        };
    } catch (error) {
        console.error("getUserReels Error", JSON.stringify(error));
        const customLogData = {
            service_type: "getUserReels",
            type: "failed_to_fetch_reels",
            data: error,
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

export const getUserReelView = async (id: string, username: string) => {
    try {
        const reelWatchRecords = await ReelsWatch.findAll({
            where: { reel_id: id },
            attributes: ['user_id', 'watch_time', 'createdAt'],  // Watch details
            include: [
                {
                    model: Users,
                    as: 'user',
                    attributes: [
                        'id',
                        'first_name',
                        'last_name',
                        'email',
                        'username',
                        'display_name',
                        'profile_url'
                    ],
                    required: true
                }
            ],
            order: [["createdAt", "DESC"]],
        });

        const userList = await Promise.all(reelWatchRecords.map(async (user) => {
            const userObj = user.toJSON();
            if (userObj && userObj.user.profile_url) {
                userObj.user.profile_url = getOptimizedImage(userObj.user.profile_url)
            }
            return userObj;
        }));
        return {
            success: true,
            message: "Reel view count updated successfully",
            data: userList
        };
    } catch (error) {
        console.error("getReelView Error", error);
        const customLogData = {
            service_type: "getReelView",
            type: "failed_to_get_reel_view",
            data: id,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Unable to update Reel view count" };
    }
}

export const handleTagsForReel = async (tags: string, reelId: string, userId: string) => {
    try {
        const tagsArray = addHashInTags(tags);
        const tagIds: string[] = [];
        for (const tagName of tagsArray) {
            let hashtag = await HashTags.findOne({ where: { tag_name: tagName } });
            if (!hashtag) {
                hashtag = await HashTags.create(
                    {
                        tag_name: tagName,
                        created_by: userId,
                        updated_by: userId,
                    },
                );
            }
            tagIds.push(hashtag.id);
            let hashtagReel = await ReelsHashtags.findOne({
                where: {
                    reel_id: reelId,
                    tag_id: hashtag.id,
                },
            });
            if (!hashtagReel) {
                hashtagReel = await ReelsHashtags.create(
                    {
                        reel_id: reelId,
                        tag_id: hashtag.id,
                        created_by: userId,
                        updated_by: userId,
                    },
                );
            }
        }
        if (tagIds.length > 0) {
            await ReelsHashtags.destroy({
                where: {
                    reel_id: reelId,
                    tag_id: { [Op.notIn]: tagIds },
                },
                force: true,
            });
        }
    } catch (error) {
        console.error("handleTagsForReel Error", error);
        // return { success: false, message: "Unable to handle tags for reel" };
    }
}

export const addHashInTags = (tags: string) => {
    return tags.split(",").map((t: string) => {
        let tag = t.trim().toLowerCase();
        if (!tag.startsWith("#")) {
            tag = `#${tag}`;
        }
        return tag;
    });

}

export const createReelReport = async ({ reel_id, user_id, reason }: { reel_id: string, user_id: string, reason: number }, username: string) => {
    try {
        console.info("createReelReport Request", { reel_id, user_id, reason });
        const checkReelReport = await ReelReport.findOne({ where: { reel_id: reel_id, user_id: user_id } });
        if (checkReelReport) {
            return { success: false, message: "You have already reported this reel" };
        }
        const reelReport = await ReelReport.create({
            reel_id: reel_id,
            user_id: user_id,
            reason: reason,
        });
        return { success: true, message: "Reel report send successfully", data: reelReport };
    }
    catch (error) {
        console.error("createReelReport Error", error);
        const customLogData = {
            service_type: "createReelReport",
            type: "failed_to_report_reel",
            data: error,
            errorMessage: error,
            error: ERROR_LOG.error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Unable to send reel report" };
    }
}

export const getReelsByTags = async ({ page = 1, pageSize = 10, search = "" }: { page: number, pageSize: number, search: string }, username: string) => {
    const searchLowerNormalized = (search || "").toLowerCase().trim();
    try {
        const searchTags = searchLowerNormalized
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
        const reels = await Reels.findAndCountAll({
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
                        "about",
                    ],
                    required: true,
                },
                {
                    model: HashTags,
                    as: "hashtags",
                    through: { attributes: [] },
                    attributes: ["id", "tag_name"],
                    required: true,
                    where: {
                        tag_name: {
                            [Op.in]: searchTags,
                        },
                    },
                },
            ],

            where: {
                status: { [Op.ne]: STATUS.deleted.value },
                [Op.and]: [
                    {
                        [Op.or]: [
                            { visibility: VISIBILITY.public.value },
                            {
                                [Op.and]: [
                                    { visibility: VISIBILITY.friend.value },
                                    Sequelize.where(
                                        Sequelize.literal(`EXISTS (
                                          SELECT 1
                                          FROM ${FriendRequest.getTableName()} fr
                                          WHERE fr.status = 'accepted'
                                            AND (
                                              (fr.sender_id = "Reels"."created_by" AND fr.receiver_id = :userId)
                                              OR
                                              (fr.receiver_id = "Reels"."created_by" AND fr.sender_id = :userId)
                                            )
                                        )`),
                                        true // <-- forces Sequelize to keep it
                                    ),
                                ],
                            },
                        ],
                    }
                ]
            },

            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            nest: true,
            raw: false, // keep nested hashtags
            subQuery: false,
        });
        const data = reels?.rows?.map((value) => {
            value = value.get({ plain: true });
            let profile = getOptimizedImage(value?.creator?.profile_url);
            return {
                ...value,
                creator: {
                    ...value?.creator,
                    user_profile: profile
                },
                video_sign_url: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.streamingUrl}`,
                thumbnail: `https://${process?.env?.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${value?.thumbnail}`

            }
        })
        console.info("getReelsByTags ", reels);
        return {
            success: true,
            message: "Reels fetched successfully",
            data: data,
            page: page,
            pageSize: pageSize,
            total: reels?.count
        };
    } catch (error: any) {
        console.error("getReelsByTags Error:", error);
        const customLogData = {
            service_type: "getReelsByTags",
            type: "failed_to_fetch_reels",
            data: error,
            errorMessage: error,
            error: ERROR_LOG.error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: error?.message || "Failed to fetch Challenge data",
            data: null,
        };
    }
}

export const getReelsWithchallangeEnable = async ({ page = 1, pageSize = 10, search = "" }: GetReelArgType, user: any) => {
    try {
        const searchLower = search?.toLowerCase() || ""
        const reels = await Reels.findAndCountAll({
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
                        "about",
                    ],
                    required: true
                },
                {
                    model: Challenges,
                    as: "challenge",
                    required: false,
                    attributes: ["status"],
                },
                ...(searchLower.startsWith("#") ? [
                    {
                        model: HashTags,
                        as: "hashtags",
                        through: { attributes: [] },
                        attributes: ["id", "tag_name"],
                        required: true,
                        where: { tag_name: searchLower }
                    }] : []),

            ],
            where: {
                status: REELS_STATUS.active.value,
                [Op.and]: [
                    {
                        [Op.or]: [
                            { visibility: VISIBILITY.public.value },
                            {
                                [Op.and]: [
                                    { visibility: VISIBILITY.friend.value },
                                    Sequelize.where(
                                        Sequelize.literal(`EXISTS (
                                          SELECT 1
                                          FROM ${FriendRequest.getTableName()} fr
                                          WHERE fr.status = 'accepted'
                                            AND (
                                              (fr.sender_id = "Reels"."created_by" AND fr.receiver_id = :userId)
                                              OR
                                              (fr.receiver_id = "Reels"."created_by" AND fr.sender_id = :userId)
                                            )
                                        )`),
                                        true // <-- forces Sequelize to keep it
                                    )
                                ]
                            }
                        ],

                        ...(!searchLower?.startsWith("#") ? [{
                            [Op.or]: [
                                where(fn("LOWER", col("Reels.name")), {
                                    [Op.like]: `%${searchLower}%`
                                }),
                                where(fn("LOWER", col("Reels.tags")), {
                                    [Op.like]: `%${searchLower}%`
                                }),
                                where(fn("LOWER", col("Reels.description")), {
                                    [Op.like]: `%${searchLower}%`
                                }),
                                where(fn("LOWER", col("Reels.category")), {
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
                        }] : [])
                    },
                    Sequelize.literal(`
                        "challenge"."id" IS NULL OR "challenge"."status" = '${STATUS.active.value}'
                      `),

                ],
            },
            replacements: { userId: user?.id },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            nest: true,
            raw: true,
            subQuery: false,
        });
        console.info("test", JSON.stringify(reels));
    } catch (error) {
        console.error("test", error);
    }

}
// export const createReelsBranchLink = async () => {
//     try {
//         const ReelsList = await Reels.findAll()
//         console.log("ReelsList", JSON.stringify(ReelsList));
//         const Deeplink = await Promise.all(
//             ReelsList.map(async (reel) => {
//                 const thumbnailUrl = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN!}/${reel?.thumbnail}`;
//                 const { link } = await createBranchIODeepLink(reel?.created_by, reel?.id, 'reel', reel?.name, thumbnailUrl);

//                 const updateDeeplink = await Reels.update({ deep_link: link }, { where: { id: reel?.id } });
//                 console.log("updateDeeplink", JSON.stringify(updateDeeplink));
//                 return {
//                     reel_id: reel?.id,
//                     deep_link: link,
//                 };
//             })
//         );
//         console.log("Deeplink", JSON.stringify(Deeplink));
//     } catch (error) {
//         console.log("Deeplink Error", error);
//     }
// }

export const saveReel = async (request: { reelId: string, userId: string }, username: string) => {
    console.info(request, "REQUEST");


    try {
        const { reelId, userId } = request;
        if (
            !reelId?.trim() ||
            !userId?.trim()
        ) {
            throw new Error("Missing required fields");
        }


        const tableName = process.env.REEL_SAVE_TABLE!;

        const existingSave = await ddbDocClient.send(new GetCommand({
            TableName: tableName,
            Key: {
                pk: reelId,
                sk: `user#${userId}`,
            },
        }))

        console.info(existingSave, "Existing Save");


        if (existingSave.Item) {
            // Item exists, so unsave it (delete)
            await ddbDocClient.send(new DeleteCommand({
                TableName: tableName,
                Key: {
                    pk: reelId,
                    sk: `user#${userId}`,
                },
            }));
            console.info("DELETE WORKING")
            return { success: true, message: "Reel unsaved successfully" };
        }

        // Item does not exist, so save it (put)
        await ddbDocClient.send(new PutCommand({
            TableName: tableName,
            Item: {
                pk: reelId,
                sk: `user#${userId}`,
                reel_id: reelId,
                user_id: userId,
                createdAt: new Date().getTime(),
            },
        }));

        return { success: true, message: "Reel saved successfully" };
    } catch (e: any) {
        console.error("saveReel Error", e);
        const customLogData = {
            service_type: "saveReel",
            type: "failed_to_save_unsave_reel",
            data: request,
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: e?.message || "Unable to save/unsave reel" };
    }
}

export const getSavedReels = async ({ pageSize = 10, exclusive_start_key }: { pageSize?: number, exclusive_start_key?: string }, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username }, attributes: ['id'] });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }

        // Decode the nextToken from the client to use as the starting point for the query.
        let exclusiveStartKey;
        if (exclusive_start_key) {
            exclusiveStartKey = JSON.parse(Buffer.from(exclusive_start_key, 'base64').toString('utf8'));
        }

        const tableName = process.env.REEL_SAVE_TABLE!;
        // To query by user, we need a Global Secondary Index (GSI) on the 'sk' attribute.
        // Let's assume the GSI is named 'user-saves-index' and its partition key is 'sk'.
        const params = {
            TableName: tableName,
            IndexName: 'user_id-createdAt-index', // IMPORTANT: This GSI must exist on your table.
            KeyConditionExpression: 'user_id = :user_id',
            ExpressionAttributeValues: {
                ':user_id': user.id,
            },
            Limit: pageSize, // Limit the number of items returned from DynamoDB
            ExclusiveStartKey: exclusiveStartKey, // Start fetching from this key
            ProjectionExpression: 'reel_id', // Only fetch the reel_id,
            ScanIndexForward: false, // Sort by the sort key (createdAt) in descending order
        };

        const result = await ddbDocClient.send(new QueryCommand(params));
        const savedReelIdsForPage = result.Items?.map(item => item.reel_id) ?? [];
        console.info(result, "RESULT ddbDocClient");

        // Encode the LastEvaluatedKey to send back to the client for the next request.
        const newNextToken = result.LastEvaluatedKey
            ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64')
            : null;

        if (savedReelIdsForPage.length === 0) {
            return {
                success: true,
                data: [],
                pageSize,
                nextToken: newNextToken,
                message: "No saved reels found."
            };
        }

        // Now, fetch the reel details for the IDs we got for this page.
        const reels = await Reels.findAll({
            where: {
                id: { [Op.in]: savedReelIdsForPage },
                status: REELS_STATUS.active.value,
            },
            include: [{
                model: Users,
                as: "creator",
                attributes: ["id", "first_name", "last_name", "username", "display_name", "profile_url"],
            }],
            nest: true,
            // raw: true,
        });

        console.info(JSON.stringify(reels), "REELS in getSavedReels")

        const data: any[] = [];

        const orderMap: any = new Map(
            savedReelIdsForPage.map((id, index) => [id, index])
        );

        const sortedReels = reels.sort(
            (a, b) => orderMap.get(a.id) - orderMap.get(b.id)
        );


        if (sortedReels && user?.id) {
            const likedReelIds = await fetchUserLikesForReels(sortedReels, user.id);
            console.info("fetchUserLikesForReels likedReelIds", likedReelIds);

            await Promise.all(sortedReels?.map(async (reel) => {
                const value = reel.get({ plain: true });
                const profile = getOptimizedImage(value?.creator?.profile_url);
                data.push({
                    ...value,
                    is_liked: likedReelIds.includes(value?.id),
                    is_saved: true,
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

        return { success: true, data, pageSize, exclusiveStartKey: newNextToken, message: "Saved reels fetched successfully." };
    } catch (e) {
        console.error("getSavedReels Error", e);
        const customLogData = {
            service_type: "getSavedReels",
            type: "failed_to_fetch_saved_reels",
            data: e,
            error: JSON.stringify(e),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Unable to fetch saved reels" };
    }
}

export const getReelReport = async ({ id, page, pageSize }: getReelReportRequest, username: string) => {
    try {
        // Check User
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                total: 0,
                page,
                pageSize,
                data: null
            };
        }

        const reelReport = await ReelReport.findAndCountAll({
            where: { reel_id: id },
            include: [
                {
                    model: Users,
                    as: 'user'
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            nest: true,
            // raw: true,
        }) as any;

        const reelReportData = reelReport?.rows?.map((report: any) => {
            const value = report.get({ plain: true });
            let profile = getOptimizedImage(value?.user?.profile_url);
            return {
                ...value,
                reason: REEL_REPORT_REASONS[value?.reason],
                user: {
                    ...value?.user,
                    profile_url: profile
                }
            }
        })

        return {
            success: true,
            message: "Reel report fetched successfully",
            data: reelReportData,
            total: reelReport?.count,
            page,
            pageSize
        };
    } catch (error) {
        console.error("getReelReport Error", error);

        const customLogData = {
            service_type: "getReelReport",
            type: "failed_to_fetch_reel_report",
            data: { id, page, pageSize },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Unable to fetch reel report",
            total: 0,
            page,
            pageSize,
            data: null
        };
    }
}
