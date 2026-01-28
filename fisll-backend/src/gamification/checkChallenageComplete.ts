import { Op } from "sequelize";
// import { GamiFicationProgress, HashTags, ModuleConditions, Reels, Users } from "../../models";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { HashTags } from "../../db/models/HashTags";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { MODULE_METRICS } from "../systemSettings/constants";
import { getConditionByMetric } from "./gamificationFunctions";
import { STATUS } from "../comman/constance";
import { addHashInTags } from "../helper";
import { addCustomLog } from "../helper/addCustomeLog";

export const getCompletedChallenge = async ({ user_id }: { user_id: string }): Promise<number> => {
    try {
        const conditions = await getConditionByMetric({ user_id, module: MODULE_METRICS.challenge.key, metric: MODULE_METRICS.challenge.metrics.completed.key });
        if (conditions.length > 0) {
            const completedChallenge = await Reels.count({
                where: {
                    created_by: user_id,
                    status: 'active',
                    is_challenge: true,
                }
            });
            console.info("completedChallenge", completedChallenge);
            await Promise.all(conditions.map(async (condition: any) => {
                const checkCount = (completedChallenge / Number(condition.value)) * 100;
                console.info("checkCount", checkCount);
                const progressValue = checkCount >= 100 ? 100 : checkCount;
                const checkExist = await GamiFicationProgress.findOne({
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
                if (!checkExist) {
                    await GamiFicationProgress.create({
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                        progress: progressValue,
                    })
                } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                    await GamiFicationProgress.update({
                        progress: progressValue,
                    }, {
                        where: {
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                        }
                    })
                }
            }));
            return completedChallenge;
        }
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 0;
    }
}
export const getJoinChallenges = async ({ user_id }: { user_id: string }): Promise<number> => {
    try {
        const conditions = await getConditionByMetric({ user_id, module: MODULE_METRICS.challenge.key, metric: MODULE_METRICS.challenge.metrics.join_challenges.key });
        if (conditions.length > 0) {
            const joinChallenges = await Reels.count({
                where: {
                    created_by: user_id,
                    status: 'active',
                    is_challenge: true,
                    challenge_id: { [Op.not]: null },
                }
            });
            console.info("joinChallenges", joinChallenges);
            await Promise.all(conditions.map(async (condition: any) => {
                const checkCount = (joinChallenges / Number(condition.value)) * 100;
                console.info("checkCount", checkCount);
                const progressValue = checkCount >= 100 ? 100 : checkCount;
                const checkExist = await GamiFicationProgress.findOne({
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
                if (!checkExist) {
                    await GamiFicationProgress.create({
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                        progress: progressValue,
                    })
                } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                    await GamiFicationProgress.update({
                        progress: progressValue,
                    }, {
                        where: {
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                        }
                    })
                }
            }));
            return joinChallenges;
        }
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 0;
    }
}
export const getUsedHashtags = async ({ user_id }: { user_id: string }): Promise<number> => {
    try {
        const levelCondition: any = await getConditionByMetric({ user_id, module: MODULE_METRICS.challenge.key, metric: MODULE_METRICS.challenge.metrics.hashtags_used.key });
        if (levelCondition.length > 0) {
            const hashtags = await Reels.findAll({
                where: {
                    created_by: user_id,
                    status: 'active',
                }
            });
            console.info("hashtags", hashtags);
            let totalTags = 0;
            if (hashtags.length > 0) {
                hashtags.forEach(reel => {
                    if (reel.tags) {
                        // split by comma, trim spaces, and ignore empty entries
                        const tagsArray = reel.tags.split(',')
                            .map(tag => tag.trim())
                            .filter(tag => tag.length > 0);
                        totalTags += tagsArray.length;
                    }
                });
            }
            console.info("totalTags", totalTags);
            await Promise.all(levelCondition.map(async (condition: any) => {
                const checkCount = (totalTags / Number(condition.value)) * 100;
                console.info("checkCount", checkCount);
                const progressValue = checkCount >= 100 ? 100 : checkCount;
                const checkExist = await GamiFicationProgress.findOne({
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
                if (!checkExist) {
                    await GamiFicationProgress.create({
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                        progress: progressValue,
                    })
                } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                    await GamiFicationProgress.update({
                        progress: progressValue,
                    }, {
                        where: {
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                        }
                    })
                }
            }));
            return totalTags;
        }
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 0;
    }
}
export const getJoinSpecificChallenges = async ({ user_id, challenge_id }: { user_id: string, challenge_id: string }): Promise<number> => {
    try {
        const conditions: any = await getConditionByMetric({
            user_id,
            module: MODULE_METRICS.challenge.key,
            metric: MODULE_METRICS.challenge.metrics.specific_challenges.key,
            value: challenge_id
        });
        if (conditions.length > 0) {

            const joinSpecificChallenges = await Reels.count({
                where: {
                    created_by: user_id,
                    status: 'active',
                    challenge_id: challenge_id,
                }
            });

            if (joinSpecificChallenges <= 0) return 0;

            await Promise.all(conditions.map(async (condition: any) => {
                const progressValue = 100;
                console.info("joinSpecificChallenges", joinSpecificChallenges);
                const checkExist = await GamiFicationProgress.findOne({
                    where: {
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                    }
                })
                if (!checkExist) {
                    await GamiFicationProgress.create({
                        user_id: user_id,
                        condition_id: condition.id,
                        type_id: condition.type_id,
                        progress: progressValue,
                    })
                } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                    await GamiFicationProgress.update({
                        progress: progressValue,
                    }, {
                        where: {
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                        }
                    })
                }
            }));
            return joinSpecificChallenges;
        }
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        return 0;
    }
}
export const getSpecificHashtagsUsed = async ({ user_id, hashtags }: { user_id: string, hashtags: string }, username?: string): Promise<number> => {
    try {
        const searchTags = hashtags.split(",").map((t) => t.trim()).filter(Boolean);
        console.info("searchTags", searchTags);
        const orConditions = searchTags.map(tag => ({
            value: { [Op.like]: tag.startsWith("#") ? `%${tag}%` : `%#${tag}%` }
        }));
        const conditions: any = await ModuleConditions.findAll({
            where: {
                module: MODULE_METRICS.challenge.key,
                metric: MODULE_METRICS.challenge.metrics.specific_hashtags_used.key,
                [Op.or]: orConditions,
            }
        });
        console.info("conditions123", JSON.stringify(conditions));
        if (conditions.length > 0) {
            await Promise.all(conditions.map(async (condition: any) => {
                const reelsCount = await checkReelByHastags({ user_id, hashtags: condition.value });
                console.info("reelsCount 11", reelsCount);
                if (reelsCount > 0) {
                    console.info("reelsCount 22", reelsCount);
                    const progressValue = 100;
                    const checkExist = await GamiFicationProgress.findOne({
                        where: {
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                        }
                    })
                    if (!checkExist) {
                        await GamiFicationProgress.create({
                            user_id: user_id,
                            condition_id: condition.id,
                            type_id: condition.type_id,
                            progress: progressValue,
                        })
                    } else if (checkExist.progress !== progressValue && checkExist.progress < 100) {
                        await GamiFicationProgress.update({
                            progress: progressValue,
                        }, {
                            where: {
                                user_id: user_id,
                                condition_id: condition.id,
                                type_id: condition.type_id,
                            }
                        })
                    }
                }
            }));
            return 0;
        }
        return 0;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e)
        const customLogData = {
            service_type: "Gamification",
            type: "get_total_uploads_reels_count_failed",
            error: JSON.stringify(e),
            data: [],
        }
        await addCustomLog(customLogData);
        return 0;
    }
}
export const checkReelByHastags = async ({ user_id, hashtags }: { user_id: string, hashtags: string }): Promise<number> => {
    try {
        const chckHashTag = addHashInTags(hashtags);
        const reels = await Reels.count({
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
                            [Op.in]: chckHashTag,
                        },
                    },
                },
            ],
            where: {
                created_by: user_id,
                status: { [Op.ne]: STATUS.deleted.value },
            },
        });
        return reels;
    } catch (e) {
        console.error("Error getTotalUploadsReelsCount:", e);
        return 0;
    }
}

