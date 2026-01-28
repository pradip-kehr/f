import { col, fn, literal, Op, where } from "sequelize";
// import { Category, Challenges, Courses, HashTags, Reels, Users } from "../../models";
import { Category } from "../../db/models/Category";
import { Challenges } from "../../db/models/Challenges";
import { Courses } from "../../db/models/Courses";
import { HashTags } from "../../db/models/HashTags";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import { addHashInTags, getCourseThumbnailUrl, getOptimizedImage, getThumbnailUrlFromStreamUrl, PutSignedUrlFunction } from "../helper";
import { ChallengeRequest, GetChallengeAdminRequest, GetChallengeReelsRequest, UploadChallengeReelSignedUrlArgType } from "./challengeType";
import { STATUS } from "../comman/constance";
import { updateChallengeXp } from "./challengeExEarnApI";
import { addCustomLog } from "../helper/addCustomeLog";

export const uploadChallengeIntroVideo = async (req: { name: string; file_extension: string, hash: string }, username: string) => {
    const { file_extension, hash } = req;
    try {
        const key = `challenge-intro/${Date.now()}.${file_extension}`;
        const signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_VIDEO_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `video/${file_extension}`,
            ContentMD5: hash,
        });
        return { signedUrl, file_path: key };
    } catch (error) {
        console.error("Upload signed URL generation failed for game intro video", error);
        const customlogData = {
            service_type: "upload_challenge_intro_video",
            type: "upload_challenge_intro_video_failed",
            data: { file_extension, name },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customlogData);
        return { signedUrl: "" };
    }
}

export const createChallenge = async (challengeReq: ChallengeRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        const { title, description, xp, course_id, status, instructions, tags, auto_approve, video_url } = challengeReq;
        if (status && ![STATUS.active.value, STATUS.inactive.value, STATUS.draft.value].includes(status)) {
            return {
                success: false,
                message: "Invalid challenge status",
                data: null,
            };
        }
        const challenge = await Challenges.create({
            title,
            description,
            xp,
            ...(course_id ? { course_id } : {}),
            status: status || STATUS.draft.value,
            instructions,
            ...(tags ? { tags: addHashInTags(tags).join(",") } : {}),
            created_by: user?.id,
            createdAt: new Date(),
            updatedAt: new Date(),
            auto_approve: auto_approve ?? true,
            ...(video_url ? { video_url } : {}),
            internal_status: video_url ? STATUS?.processing.value : STATUS.complete.value,
        }, { returning: true });
        console.info("createChallenge ", challenge.get({ plain: true }));
        return {
            data: challenge,
            success: true,
            message: "Challenge saved successfully",
        };
    } catch (error: any) {
        console.error("Error creating challenge:", error);

        const customLogData = {
            service_type: "create_challenge",
            type: "create_challenge_failed",
            data: challengeReq,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            data: null,
            success: false,
            message: error?.message || "Failed to save challenge data",
        };
    }
}

export const updateChallenge = async (challengeReq: ChallengeRequest, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        const { id, title, description, xp, course_id, status, tags, instructions, auto_approve, video_url } = challengeReq;
        if (status && ![STATUS.active.value, STATUS.inactive.value, STATUS.deleted.value, STATUS.draft.value].includes(status)) {
            return {
                success: false,
                message: "Invalid challenge status",
                data: null,
            };
        }
        const challenge = await Challenges.update({
            ...(title ? { title } : {}),
            ...(description ? { description } : {}),
            ...(xp ? { xp } : {}),
            ...(status ? { status } : {}),
            ...(tags ? { tags: addHashInTags(tags).join(",") } : {}),
            ...(instructions ? { instructions } : {}),
            ...(course_id ? { course_id } : { course_id: null }),
            ...(video_url ? { video_url, internal_status: STATUS?.processing.value } : {}),
            ...(typeof auto_approve === 'boolean' ? { auto_approve } : {}),
            updated_by: user?.id,
            updatedAt: new Date(),
            deletedAt: null,
        }, { where: { id: id } });
        console.info("updateChallenge ", challenge);
        return {
            success: true,
            message: "Challenge saved successfully",
        };
    } catch (error: any) {
        console.error("Error update challenge:", error);

        const customLogData = {
            service_type: "update_challenge",
            type: "update_challenge_failed",
            data: challengeReq,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: error?.message || "Failed to update challenge data",
        };
    }
}

export const getAllChallenges = async ({ page = 1, pageSize = 10, search = "", status = "" }: GetChallengeAdminRequest, username: string) => {
    try {
        const challenges = await Challenges.findAll({
            where: {
                status: { [Op.ne]: "deleted" },
                [Op.and]: [
                    search
                        ? {
                            [Op.or]: [
                                where(fn("LOWER", col("Challenges.title")), {
                                    [Op.iLike]: `%${search.toLowerCase()}%`,
                                }),
                                where(fn("LOWER", col("Challenges.description")), {
                                    [Op.iLike]: `%${search.toLowerCase()}%`,
                                }),
                            ],
                        }
                        : {},
                    status ? { status } : {},
                ],
            },
            include: [
                {
                    model: Courses,
                    as: "course",
                    required: false,
                    attributes: [
                        "id",
                        "title",
                        "description",
                        "thumbnail",
                        "video_url",
                        "module_count",
                    ]
                },
                {
                    model: Users,
                    as: "creator",
                    required: false,
                    attributes: [
                        "id",
                        "first_name",
                        "last_name",
                        "display_name",
                    ]
                },
                {
                    model: Reels,
                    as: "reels",
                    required: false,
                    attributes: [],
                }
                // {
                //     model: Reels,
                //     as: "reels",
                //     required: false,
                //     attributes: [],
                //     on: literal(`1=1`),
                // },
            ],
            // attributes: {
            //     include: [
            //         [
            //             fn(
            //                 "COUNT",
            //                 literal(`
            //                     DISTINCT CASE
            //                       WHEN STRING_TO_ARRAY("reels"."tags", ',') && STRING_TO_ARRAY("Challenges"."tags", ',')
            //                       THEN "reels"."id"
            //                     END
            //               `)
            //             ),
            //             "total_tag_reels",
            //         ],
            //     ]
            // },
            attributes: {
                include: [[fn("COUNT", col("reels.id")), "total_tag_reels"]],
            },
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [["createdAt", "DESC"]],
            group: ["Challenges.id", "course.id", "creator.id"],
            subQuery: false,
        });
        console.info("getAllChallenges pkkkk ", JSON.stringify(challenges));
        const data = [];
        for (let i = 0; i < challenges.length; i++) {
            const challenge = challenges[i].get({ plain: true });
            if (challenge?.course && (challenge?.course?.thumbnail || challenge?.course?.video_url)) {
                let video_url = challenge?.course?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${challenge?.course?.video_url}` : "";
                challenge.course.thumbnail = challenge?.course?.thumbnail ? getCourseThumbnailUrl(challenge?.course?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
            }
            if (challenge?.video_url && challenge?.internal_status === STATUS?.complete.value) {
                challenge.video_url = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${challenge?.video_url}`;
                challenge.thumbnail = getThumbnailUrlFromStreamUrl(challenge?.video_url || "");
            } else if (challenge?.video_url) {
                challenge.video_url = "";
            }
            if (challenge?.creator) {
                challenge.creator.profile_url = getOptimizedImage(challenge?.creator?.profile_url || "");
            }
            data.push(challenge);
        }
        console.info("getAllChallenges", data);
        return {
            success: true,
            message: "Challenges fetched successfully",
            data: data,
            page: page,
            pageSize: pageSize,
        };
    } catch (error: any) {
        console.error("Error fetching challenges: pkkk", error);

        const customLogData = {
            service_type: "get_all_challenges",
            type: "get_all_challenges_failed",
            data: { page, pageSize, search, status },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: error?.message || "Failed to fetch challenges data",
            data: null,
        };
    }
}

export const getReelsByChallengeId = async ({ challenge_id, page = 1, pageSize = 10, status, reel_type = "all", search = "" }: GetChallengeReelsRequest, username: string) => {
    try {
        const searchLower = search?.toLowerCase() || "";
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        // await getChallengeReelStats(challenge_id || "", username);
        const challenge = await Challenges.findOne({
            where: {
                id: challenge_id
            },
            attributes: [
                "tags",
            ],
            raw: true,
            nest: true,
        });
        const challengeTags = challenge?.tags
            ?.split(",")
            .map((tag: string) => tag.trim().toLowerCase());

        console.info("getChallengeReels tags", challengeTags);
        const reels = await Reels.findAndCountAll(
            {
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
                        model: HashTags,
                        as: "hashtags",
                        attributes: ["id", "tag_name"],
                        through: { attributes: [] },
                        required: true,
                        where: {
                            tag_name: {
                                [Op.in]: challengeTags,
                            },
                        },
                    },
                ],
                where: {
                    status: { [Op.ne]: STATUS.deleted.value },
                    ...(status ? { status } : {}),
                    ...(reel_type !== "all"
                        ? (reel_type === "admin"
                            ? { created_by: user?.id }
                            : { created_by: { [Op.ne]: user?.id } })
                        : {}),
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
                distinct: true,
                nest: true,
                // raw: true
            }
        );
        console.info("getChallengeReels tags", reels);
        const data = reels?.rows?.map((reeInstance) => {
            const value = reeInstance.get({ plain: true })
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
            success: true,
            message: "Challenge fetched successfully",
            data: data,
            page: page,
            pageSize: pageSize,
            total: reels.count,
        };
    } catch (error: any) {
        console.error("Error fetching challenge:", error);

        const customLogData = {
            service_type: "get_reels_by_challenge_id",
            type: "get_reels_by_challenge_id_failed",
            data: { challenge_id, page, pageSize, status, reel_type, search },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: error?.message || "Failed to fetch challenge data",
            data: null,
        };
    }
}

export const uploadChallengeReelSignURL = async (args: UploadChallengeReelSignedUrlArgType, username: string) => {
    try {
        const { file_type, hash } = args;
        const key = `challenges/${Date.now()}.${file_type}`;
        let signedUrl = '';
        signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_VIDEO_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `video/${file_type}`,
            ContentMD5: hash,
        });
        console.info("uploadChallengeReelSignURL:", args, signedUrl);
        return { signedUrl: signedUrl, file_path: key };

    } catch (error) {
        console.error("uploadChallengeReelSignURL:error", args, error);

        const customLogData = {
            service_type: "upload_challenge_reel_signed_url",
            type: "upload_challenge_reel_signed_url_failed",
            data: args,
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return { signedUrl: "" };
    }
}

export const getChallengListStats = async (username: string) => {
    try {
        const challenges = await Challenges.findAll({
            where: {
                status: { [Op.ne]: STATUS.deleted.value }
            },
            attributes: [
                [fn("COUNT", col("id")), "total"],
                [fn("SUM", literal(`CASE WHEN status = '${STATUS.active.value}' THEN 1 ELSE 0 END`)), "total_active"],
                // [fn("SUM", literal(`CASE WHEN status = '${STATUS.inactive.value}' THEN 1 ELSE 0 END`)), "total_inactive"],
                [fn("SUM", literal(`CASE WHEN status = '${STATUS.draft.value}' THEN 1 ELSE 0 END`)), "total_draft"],
            ],
            raw: true
        });
        console.info("getChallengListStats pkkkk", JSON.stringify(challenges));
        if (challenges.length > 0) {
            return {
                success: true,
                message: "Challenge stats fetched successfully",
                total: challenges[0].total,
                total_active: challenges[0].total_active,
                // total_inactive: challenges[0].total_inactive,
                total_draft: challenges[0].total_draft,
            };
        }
        console.info("getChallengStats", challenges);
        return {
            success: false,
            message: "Failed to fetch challenge stats data",
            total: 0,
            total_active: 0,
            // total_inactive: 0,
            total_draft: 0,
        }
    } catch (error: any) {
        console.error("getChallengStats:error", error);

        const customLogData = {
            service_type: "get_challenge_stats",
            type: "get_challenge_stats_failed",
            data: {},
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: error?.message || "Failed to fetch challenge stats data",
            data: {
                total: 0,
                total_active: 0,
                // total_inactive: 0,
                total_draft: 0,
            }
        };
    }
}

export const getChallengeById = async (id: string, username: string) => {
    try {
        const challengeInstance = await Challenges.findOne({
            where: { id: id },
            include: [
                {
                    model: Courses,
                    as: "course",
                    required: false,
                    attributes: [
                        "id",
                        "title",
                        "description",
                        "thumbnail",
                        "video_url",
                        "module_count",
                    ],
                    include: [
                        {
                            model: Users,
                            as: "creator",
                            required: false,
                            attributes: [
                                "id",
                                "first_name",
                                "last_name",
                                "display_name",
                            ]
                        },
                        {
                            model: Category,
                            as: "category",
                            required: false,
                            attributes: [
                                "id",
                                "title",
                                "description",
                            ],
                        }
                    ]
                },
                {
                    model: Users,
                    as: "creator",
                    required: false,
                    attributes: [
                        "id",
                        "first_name",
                        "last_name",
                        "display_name",
                    ]
                },
            ],
            // raw: true,
            nest: true,
        });
        const challenge = challengeInstance?.get({ plain: true });
        if (challenge?.id) {
            let video_url = challenge?.course?.video_url ? `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${challenge?.course?.video_url}` : "";
            challenge.course.thumbnail = challenge?.course?.thumbnail ? getCourseThumbnailUrl(challenge?.course?.thumbnail || "") : getThumbnailUrlFromStreamUrl(video_url || "");
        }
        if (challenge?.video_url && challenge?.internal_status === STATUS?.complete.value) {
            challenge.video_url = `https://${process.env.VIDEO_STREAMING_DISTRIBUTION_DOMAIN}/${challenge?.video_url}`;
            challenge.thumbnail = getThumbnailUrlFromStreamUrl(challenge?.video_url || "");
        }
        // } else if (challenge?.video_url) {
        //     challenge.video_url = "";
        // }
        console.info("getChallengeById success", JSON.stringify(challenge), id);
        return {
            data: challenge,
            message: "Challenge data fetch successfully",
            success: true
        }
    } catch (error) {
        console.error("getChallengeById Error", error, id);

        const customLogData = {
            service_type: "get_challenge_by_id",
            type: "get_challenge_by_id_failed",
            data: { id },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            data: null,
            message: "Unable to find challenge data",
            success: false
        }
    }
}

export const getChallengeReels = async ({ challenge_id, page = 1, pageSize = 10, search = "" }: GetChallengeReelsRequest) => {
    const searchLower = search?.toLowerCase() || "";
    try {
        const reelsPro = await Reels.findAndCountAll({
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
                    required: false,
                },
            ],
            where: {
                status: { [Op.ne]: "deleted" },
                [Op.and]: [
                    searchLower
                        ? {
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
                                where(fn("LOWER", col("Reels.status")), {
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
                                    { [Op.like]: `%${searchLower}%` }
                                ),
                                where(fn("LOWER", col("creator.display_name")), {
                                    [Op.like]: `%${searchLower}%`,
                                }),
                            ],
                        }
                        : {},

                    literal(`
                        EXISTS (
                          SELECT 1
                          FROM ${Challenges.getTableName()} c
                          WHERE c.id = '${challenge_id}' 
                            AND STRING_TO_ARRAY("Reels"."tags", ',') && STRING_TO_ARRAY(c."tags", ',')
                            AND c.status != 'deleted'
                        )
                  `),
                ],
            },
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            nest: true,
            // raw: true,
            logging: console.log,
        });
        console.info("getChallengeReels ", reelsPro);
        return {
            success: true,
            message: "Challenge fetched successfully",
            data: [],
            page: page,
            pageSize: pageSize,
            total: 0
        };
    } catch (error: any) {
        console.error("Challenge Error:", error);
        return {
            success: false,
            message: error?.message || "Failed to fetch challenge data",
            data: null,
        };
    }
}

export const getChallengeReelStats = async (challenge_id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        const challenge = await Challenges.findOne({
            where: {
                id: challenge_id
            },
            attributes: [
                "tags",
            ],
            raw: true,
            nest: true,
        });
        const challengeTags = challenge?.tags
            ?.split(",")
            .map((tag: string) => tag.trim().toLowerCase());
        const counts = await Reels.findAll({
            where: {
                status: { [Op.ne]: "deleted" },
            },
            include: [
                {
                    model: HashTags,
                    as: "hashtags",
                    attributes: [],
                    through: { attributes: [] },
                    required: true,
                    where: {
                        tag_name: {
                            [Op.in]: challengeTags,
                        },
                    },
                },
            ],
            attributes: [
                [
                    fn(
                        "SUM",
                        literal(
                            `CASE WHEN "Reels"."created_by" = :userId THEN 1 ELSE 0 END`
                        )
                    ),
                    "admin_reels",
                ],
                [
                    fn(
                        "SUM",
                        literal(
                            `CASE WHEN "Reels"."created_by" != :userId THEN 1 ELSE 0 END`
                        )
                    ),
                    "none_admin_reels",
                ],
            ],
            raw: true,
            subQuery: false,
            replacements: {
                userId: user?.id,
            },
        }) as any[];

        console.info("getChallengeReelStats", counts);
        const result = counts[0] ?? {
            admin_reels: "0",
            none_admin_reels: "0",
        } as { admin_reels: string; none_admin_reels: string };

        const adminReels = Number(result.admin_reels);
        const nonAdminReels = Number(result.none_admin_reels);
        return {
            success: true,
            message: "Challenge reel stats fetched successfully",
            total_reels: (adminReels + nonAdminReels),
            admin_reels: adminReels || 0,
            none_admin_reels: nonAdminReels || 0,
        };
    } catch (error: any) {
        console.error("Error fetching challenge:", error);

        const customLogData = {
            service_type: "get_challenge_reel_stats",
            type: "get_challenge_reel_stats_failed",
            data: { challenge_id },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "failed to fetch challenge reel stats",
            total_reels: 0,
            admin_reels: 0,
            none_admin_reels: 0,
        };
    }
}

export const getChallengeByUserId = async (user_id: string, is_challenge: boolean, page: number, limit: number, username: string) => {
    try {
        const challenges = await Reels.findAndCountAll({
            where: {
                created_by: user_id,
                is_challenge: is_challenge,
            },
            attributes: [
                "id",
                "name",
                "description",
                "tags",
                "category",
                "visibility",
                "duration",
                "status",
                "created_by",
                "createdAt",
                "updatedAt",
            ],
            order: [["createdAt", "DESC"]],
            raw: true,
            nest: true,
            limit: limit,
            offset: (page - 1) * limit
        })
        console.info("getChallengeByUserId", challenges);
        return {
            success: true,
            message: "Challenge fetched successfully",
            data: challenges.rows,
            page: page,
            pageSize: limit,
            total: challenges.count
        };
    } catch (error) {
        console.error("Error fetching challenge:", error);

        const customLogData = {
            service_type: "get_challenge_by_user_id",
            type: "get_challenge_by_user_id_failed",
            data: { user_id, is_challenge, page, limit },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "failed to fetch challenge",
            data: null,
            page: page,
            pageSize: limit,
            total: 0
        };
    }
}

export const changeChallengeReelStatus = async ({ reelId, userId, status, challenge_id }: { challenge_id: string, reelId: string, userId: string; status: string }, username: string) => {
    try {
        if (![STATUS.active.value, STATUS.rejected.value].includes(status)) {
            return {
                success: false,
                message: `Reel status can't be changed to ${status}.`,
            };
        }

        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        const reel = await Reels.update(
            {
                status,
                updatedAt: new Date(),
                updated_by: user?.id,
            },
            {
                where: { id: reelId, created_by: userId },
            }
        );
        console.info("changeChallengeReelStatus reel:", JSON.stringify(reel));
        if (status === STATUS.active.value) {
            await updateChallengeXp(challenge_id, userId);
        }

        return { success: true, message: `Reel status changed to ${status} successfully.` };
    } catch (error) {
        console.error("changeReelStatus Error", error);
        const customlogData = {
            service_type: "change_challenge_reel_status",
            type: "change_challenge_reel_status_failed",
            data: { reelId, userId, status, challenge_id },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customlogData);

        return {
            success: false,
            message: `Reel status can't be changed to ${status}.`,
        };
    }
}

export const deleteChallenge = async (id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username: username }, attributes: ["id"] });
        const user = userData?.toJSON()
        const challenge = await Challenges.update({
            status: STATUS.deleted.value,
            updatedAt: new Date(),
            updated_by: user?.id,
            deletedAt: new Date(),
        }, { where: { id: id } });
        console.info("deleteChallenge ", challenge);
        return {
            success: true,
            message: "Challenge deleted successfully",
            data: null,
        };
    } catch (error: any) {
        console.error("Error deleting challenge:", error);
        const customlogData = {
            service_type: "delete_challenge",
            type: "delete_challenge_failed",
            data: { id },
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customlogData);

        return {
            success: false,
            message: error?.message || "Failed to delete challenge data",
            data: null,
        };
    }

}
