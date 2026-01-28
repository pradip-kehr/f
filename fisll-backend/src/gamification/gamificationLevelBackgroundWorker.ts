import { Op, Sequelize } from "sequelize";
// import { GamiFicationProgress, ModuleConditions, sequelize, SystemSettingsBadges, SystemSettingsXp, Titles, UserEarnXP, Users } from "../../models";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { SystemSettingsXp } from "../../db/models/SystemSettingsXp";
import { Titles } from "../../db/models/Titles";
import { UserEarnXP } from "../../db/models/UserEarnXP";
import { Users } from "../../db/models/Users";
import { findNextLevel, getReelLikeCount, getReelWatchCount, getUserCurrentLevelByid, getUserData, getUserFirstLevel, isCompletedSpecificCourse, getTotalCourseCount, getSubscribedCourseCount, getLessonsWatchedCount, getReelCommentCount, getTotalUploadsReelsCount, getCountShareReels } from "./gamificationFunctions";
import { LOGIC_TYPE, MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { checkLevelCompleted } from "./checkLevelComplete";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { sendNotification } from "../pushNotification";
import { getCompletedChallenge, getJoinChallenges, getJoinSpecificChallenges, getSpecificHashtagsUsed, getUsedHashtags } from "./checkChallenageComplete";
import { checkBadgeCompleted, countTotalEarnBadgeProgress } from "./checkBadgeComplete";
import { updateSubTitleProcess } from "./updateSubTitleProcess";
import { checkSubtitleCompleted, countTotalEarnSubtitleProgress } from "./checkSubtitleComplete";
import { countTotalEarnXpProgress } from "./checkXpComplete";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
// import { SandBoxUsers } from "../../models/SandBoxUsers";
import { SandBoxUsers } from "../../db/models/SandBoxUsers";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";

const sqsClient = new SQSClient({});
export const handler = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        // await sequelize.authenticate();
        for (const record of event.Records) {
            const data = record?.body ? JSON.parse(record.body) : {};
            console.info("start  Gamification Level Worker", data);
            const { reel_id: _, user_id, type: __, module, metric, course_id, level_id, challenge_id, hashtags, badge_id, subtitle_id } = data;
            console.info("user_id", user_id);
            const userData = await getUserData(user_id);
            console.info("userData", userData, module, MODULE_METRICS.xp.key, metric, MODULE_METRICS.xp.metrics, MODULE_METRICS.xp.metrics.total_xp.key);
            if (userData) {
                const getSandboxStatus: any = await ddbDocClient.send(
                    new GetCommand({
                        TableName: process.env.GAMIFICATION_SETTING_TABLE_NAME!,
                        Key: {
                            pk: 'sandbox',
                            sk: 'sandbox',
                        },
                    })
                );
                const sandboxStatus = getSandboxStatus.Item?.view;
                console.info("sandboxStatus", sandboxStatus);
                if (sandboxStatus === 'sandbox' && !!getSandboxStatus.Item) {
                    const checkUser = await SandBoxUsers.findOne({ where: { user_id: userData?.id } });
                    console.info("checkUser", checkUser);
                    if (!checkUser) {
                        console.info("User not found in sandbox");
                        continue;
                    }
                }
                switch (true) {
                    case module === MODULE_METRICS.reels.key && metric === MODULE_METRICS.reels.metrics.liked.key:
                        const LikeCount = await getReelLikeCount({ user_id });
                        console.info("LikeCountLikeCountLikeCount", JSON.stringify(LikeCount));
                        break;
                    case module === MODULE_METRICS.reels.key && metric === MODULE_METRICS.reels.metrics.watched.key:
                        const WatchCount = await getReelWatchCount({ user_id });
                        console.info("WatchCountWatchCountWatchCount", JSON.stringify(WatchCount));
                        break;
                    case module === MODULE_METRICS.reels.key && metric === MODULE_METRICS.reels.metrics.comments.key:
                        const CommentCount = await getReelCommentCount({ user_id });
                        console.info("CommentCountCommentCountCommentCount", JSON.stringify(CommentCount));
                        break;
                    case module === MODULE_METRICS.courses.key && metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                        const isCompletedSpecificCourseValue = await isCompletedSpecificCourse(user_id, course_id);
                        console.info("isCompletedSpecificCourse", isCompletedSpecificCourseValue);
                        break;
                    case module === MODULE_METRICS.courses.key && metric === MODULE_METRICS.courses.metrics.completed.key:
                        const completedCourseCount = await getTotalCourseCount(user_id);
                        console.info("completedCourseCount", completedCourseCount);
                        break;
                    case module === MODULE_METRICS.courses.key && metric === MODULE_METRICS.courses.metrics.subscribed.key:
                        const subscribedCourseCount = await getSubscribedCourseCount(user_id);
                        console.info("subscribedCourseCount", subscribedCourseCount);
                        break;
                    case module === MODULE_METRICS.courses.key && metric === MODULE_METRICS.courses.metrics.lessons_watched.key:
                        const lessonsWatchedCount = await getLessonsWatchedCount(user_id);
                        console.info("lessonsWatchedCount", lessonsWatchedCount);
                        break;
                    case module === MODULE_METRICS.reels.key && metric === MODULE_METRICS.reels.metrics.total_uploads.key:
                        const totalUploadsCount = await getTotalUploadsReelsCount({ user_id });
                        console.info("totalUploadsCount", totalUploadsCount);
                        break;
                    case module === MODULE_METRICS.reels.key && metric === MODULE_METRICS.reels.metrics.shared.key:
                        const shareReelsCount = await getCountShareReels({ user_id });
                        console.info("shareReelsCount", shareReelsCount);
                        break;
                    case module === MODULE_METRICS.level.key && metric === MODULE_METRICS.level.metrics.level_completed.key:
                        const levelCompleted = await checkLevelCompleted({ user_id, level_id: level_id });
                        console.info("levelCompletedLevelCompletedLevelCompleted", JSON.stringify(levelCompleted));
                        break;
                    case module === MODULE_METRICS.challenge.key && metric === MODULE_METRICS.challenge.metrics.completed.key:
                        const challengeCompleted = await getCompletedChallenge({ user_id });
                        console.info("getCompletedChallenge", JSON.stringify(challengeCompleted));
                        break;
                    case module === MODULE_METRICS.challenge.key && metric === MODULE_METRICS.challenge.metrics.join_challenges.key:
                        const joinChallenges = await getJoinChallenges({ user_id, });
                        console.info("getJoinChallenges", JSON.stringify(joinChallenges));
                        break;
                    case module === MODULE_METRICS.challenge.key && metric === MODULE_METRICS.challenge.metrics.hashtags_used.key:
                        const hashtags_used = await getUsedHashtags({ user_id });
                        console.info("getHashtags", JSON.stringify(hashtags_used));
                        break;
                    case module === MODULE_METRICS.challenge.key && metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                        const joinSpecificChallenges = await getJoinSpecificChallenges({ user_id, challenge_id });
                        console.info("getJoinSpecificChallenges", JSON.stringify(joinSpecificChallenges));
                        break;
                    case module === MODULE_METRICS.challenge.key && metric === MODULE_METRICS.challenge.metrics.specific_hashtags_used.key:
                        const specificHashtagsUsed = await getSpecificHashtagsUsed({ user_id, hashtags });
                        console.info("getHashtags", JSON.stringify(specificHashtagsUsed));
                        break;
                    case module === MODULE_METRICS.badge.key && metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                        const specificBadge = await checkBadgeCompleted({ user_id, badge_id });
                        console.info("getSpecificBadge", JSON.stringify(specificBadge));
                        break;
                    case module === MODULE_METRICS.badge.key && metric === MODULE_METRICS.badge.metrics.total_badge_achieved.key:
                        const totalBadgeAchieved = await countTotalEarnBadgeProgress({ user_id });
                        console.info("getTotalBadgeAchieved", JSON.stringify(totalBadgeAchieved));
                        break;
                    case module === MODULE_METRICS.sub_title.key && metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                        const specificSubtitle = await checkSubtitleCompleted({ user_id, subtitle_id });
                        console.info("getSpecificSubtitle", JSON.stringify(specificSubtitle));
                        break;
                    case module === MODULE_METRICS.sub_title.key && metric === MODULE_METRICS.sub_title.metrics.total_sub_title_achieved.key:
                        const totalSubtitleAchieved = await countTotalEarnSubtitleProgress({ user_id });
                        console.info("getTotalSubtitleAchieved", JSON.stringify(totalSubtitleAchieved));
                        break;
                    case module === MODULE_METRICS.xp.key && metric === MODULE_METRICS.xp.metrics.total_xp.key:
                        const totalXpAchieved = await countTotalEarnXpProgress({ user_id });
                        console.info("getTotalXpAchieved", JSON.stringify(totalXpAchieved));
                        break;
                    default:
                        break;
                }
                await Promise.all([
                    updateLevelProcess({ user: userData }),
                    updateBadgeProcess({ user: userData }),
                    updateSubTitleProcess({ user: userData }),
                    updateXpProcess({ user: userData }),
                    updateTitleProcess({ user: userData }),
                ]);
            }
        }
    } catch (error) {
        console.error("Error in Gamification Level Worker:", error);
        throw new Error("Error in Gamification Level Worker:" + error);
    }
}


export const updateLevelProcess = async ({ user: userData }: { user: Users }) => {
    try {
        let level = await getUserCurrentLevelByid(userData?.current_level);
        if (!level) {
            level = await getUserFirstLevel();
        }
        console.info("user level info", JSON.stringify(level), userData);
        if (!level) {
            return 1;
        }
        const user_id = userData.id;
        const fetchAllConditions = ModuleConditions.count({
            where: { type_id: level.id },
        });
        const fecthAllProgress = GamiFicationProgress.count({
            where: {
                type_id: level.id, user_id, progress: {
                    [Op.gte]: 100
                }
            },
        });
        const gamificationLevelHistory = await UserGamificationHistory.findOne({
            where: {
                user_id,
                type_id: level.id,
            },
        });
        console.info("updateLevelProcess gamificationLevelHistory", JSON.stringify(gamificationLevelHistory));
        if (!!gamificationLevelHistory) {
            return 0;
        }
        const [fetchAllConditionsData, fecthAllProgressData] = await Promise.all([fetchAllConditions, fecthAllProgress]);
        if (
            (level.logic_type === LOGIC_TYPE.ALL && fecthAllProgressData === fetchAllConditionsData)
            ||
            (fecthAllProgressData > 0 && level.logic_type === LOGIC_TYPE.ANY)
        ) {
            await UserGamificationHistory.create({
                user_id,
                type_id: level.id,
                type: SYSTEM_SETTINGS_TYPES.LEVELS,
            });

            const nextLevel = await findNextLevel(level);
            // console.log("nextLevel123", JSON.stringify(nextLevel));
            // if (nextLevel) {
            await Users.update({
                current_level: nextLevel?.id || level.id
            }, {
                where: { id: user_id }
            });

            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            // const sqs = new AWS.SQS();
            const params = {
                MessageBody: JSON.stringify({
                    level_id: level.id,
                    user_id: user_id,
                    event: "LEVEL_COMPLETED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    type: SYSTEM_SETTINGS_TYPES.LEVELS,
                    module: MODULE_METRICS.level.key,
                    metric: MODULE_METRICS.level.metrics.level_completed.key,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            try {
                await sqsClient.send(new SendMessageCommand(params));
                // await sqs.sendMessage(params).promise();
            } catch (error) {
                console.error("failed to send message to Gamification Level Queue", error);
            }
            // }
            if (userData.fcm_token && userData.notification) {
                const title = "🎉 Congratulations!";
                const body = `Level ${level.name} is complete! 🎉`;
                const notification = await sendNotification({
                    firebaseToken: userData.fcm_token,
                    title: title,
                    body: body,
                    extra: {
                        type: SYSTEM_SETTINGS_TYPES?.LEVELS,
                        level_id: level.id,
                    },
                });
                console.info("notificationSuccess", notification);
            }
        }
        return 0;
    } catch (e) {

        console.error("Error in updateBadgeProcess", e);
        return 1;
    }

}

export async function updateBadgeProcess({ user: userData }: { user: Users }) {
    console.info("updateBadgeProcess userData", userData);
    try {
        const remainingBadges = await SystemSettingsBadges.findAll({
            attributes: [
                "id",
                "title",
                "logic_type",
                [
                    Sequelize.literal(`
                    CASE 
                      WHEN "SystemSettingsBadges"."logic_type" = 'ALL' THEN 
                        CASE 
                          WHEN COUNT("conditions"."id") = SUM(
                            CASE 
                              WHEN "conditions->userProgress"."progress" = 100 THEN 1
                              ELSE 0
                            END
                          ) 
                          THEN true
                          ELSE false
                        END

                      WHEN "SystemSettingsBadges"."logic_type" = 'ANY' THEN 
                        CASE 
                          WHEN SUM(
                            CASE 
                              WHEN "conditions->userProgress"."progress" = 100 THEN 1
                              ELSE 0
                            END
                          ) > 0 
                          THEN true
                          ELSE false
                        END

                      ELSE false
                    END
                  `),
                    "is_fully_completed"
                ]
            ],
            include: [
                {
                    model: ModuleConditions,
                    as: "conditions",
                    required: true,
                    attributes: [],
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: "userProgress",
                            attributes: [],
                            required: false,
                            where: { user_id: userData?.id },
                        },
                    ],
                },
                {
                    model: UserGamificationHistory,
                    as: "userBadges",
                    required: false,
                    where: {
                        user_id: userData?.id,
                        type: "badges",
                    },
                    attributes: [],
                },
            ],
            group: ["SystemSettingsBadges.id"],
            having: Sequelize.literal(`
                  (
                    ("SystemSettingsBadges"."logic_type" = 'ALL' AND 
                      COUNT("conditions"."id") = SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      )
                    )
                    OR
                    ("SystemSettingsBadges"."logic_type" = 'ANY' AND 
                      SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      ) > 0
                    )
                  )
                  AND COUNT("userBadges"."id") = 0
            `),
        });
        console.info("remainingBadges", JSON.stringify(remainingBadges));
        await Promise.all(remainingBadges.map(async (badge) => {
            await UserGamificationHistory.create({
                user_id: userData?.id,
                type_id: badge?.id,
                type: SYSTEM_SETTINGS_TYPES.BADGES,
            });
            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            // const sqs = new AWS.SQS();
            const params = {
                MessageBody: JSON.stringify({
                    badge_id: badge?.id,
                    user_id: userData?.id,
                    event: "SPECIFIC_BADGE_COMPLETED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    type: SYSTEM_SETTINGS_TYPES.BADGES,
                    module: MODULE_METRICS.badge.key,
                    metric: MODULE_METRICS.badge.metrics.specific_badge.key,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            try {
                console.info("badge specific sqs",);
                await sqsClient.send(new SendMessageCommand(params));
                // await sqs.sendMessage(params).promise();
            } catch (error) {
                console.error("failed to send message to Gamification Level Queue", error);
            }
        }));
        if (remainingBadges.length === 0) return 0;
        // const sqs = new AWS.SQS();
        try {
            console.info("badge total sqs");
            await sqsClient.send(new SendMessageCommand({
                MessageBody: JSON.stringify({
                    user_id: userData?.id,
                    type: SYSTEM_SETTINGS_TYPES.BADGES,
                    module: MODULE_METRICS.badge.key,
                    metric: MODULE_METRICS.badge.metrics.total_badge_achieved.key,
                }),
                QueueUrl: process.env.GAMIFICATION_LEVEL_QUEUE_URL!,
            }));
            // await sqs.sendMessage({
            //     MessageBody: JSON.stringify({
            //         user_id: userData?.id,
            //         type: SYSTEM_SETTINGS_TYPES.BADGES,
            //         module: MODULE_METRICS.badge.key,
            //         metric: MODULE_METRICS.badge.metrics.total_badge_achieved.key,
            //     }),
            //     QueueUrl: process.env.GAMIFICATION_LEVEL_QUEUE_URL!,
            // }).promise();
        } catch (error) {
            console.error("failed to send message to Gamification badge Queue", error);
        }
        return 0;
    } catch (e) {
        console.error("updateBadgeProcess Error in Gamification Badge Worker:", e)
        return 1;
    }
}

export async function updateXpProcess({ user: userData }: { user: Users }) {
    try {
        const remainingXp = await SystemSettingsXp.findAll({
            attributes: [
                "id",
                "name",
                "xp_points",
                "frequency",
                [
                    Sequelize.literal(`
                    CASE 
                      WHEN COUNT("conditions"."id") = SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      ) THEN true
                      ELSE false
                    END
                  `),
                    "is_fully_completed",
                ],
            ],
            include: [
                {
                    model: ModuleConditions,
                    as: "conditions",
                    required: true,
                    attributes: [],
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: "userProgress",
                            attributes: [],
                            required: false,
                            where: { user_id: userData?.id },
                        },
                    ],
                },
                {
                    model: UserGamificationHistory,
                    as: "userXps",
                    required: false,
                    where: {
                        user_id: userData?.id,
                        type: SYSTEM_SETTINGS_TYPES.XP,
                    },
                    attributes: [],
                },
            ],
            group: ["SystemSettingsXp.id"],
            having: Sequelize.literal(`
                  (
                    ("SystemSettingsXp"."logic_type" = 'ALL' AND 
                      COUNT("conditions"."id") = SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      )
                    )
                    OR
                    ("SystemSettingsXp"."logic_type" = 'ANY' AND 
                      SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      ) > 0
                    )
                  )
                  AND COUNT("userXps"."id") = 0
            `),
            // having: Sequelize.literal(`
            //     COUNT("conditions"."id") = SUM(
            //       CASE 
            //         WHEN "conditions->userProgress"."progress" = 100 THEN 1
            //         ELSE 0
            //       END
            //     )
            //     AND COUNT("userXps"."id") = 0
            //   `),
        });
        console.info("remaining xp", JSON.stringify(remainingXp));
        let user_total_xp = 0;
        await Promise.all(remainingXp.map(async (xp) => {
            const { id: xpId, xp_points = 0 } = xp;
            user_total_xp += xp_points;
            await Promise.all([
                UserGamificationHistory.create({
                    user_id: userData.id,
                    type_id: xpId,
                    type: SYSTEM_SETTINGS_TYPES.XP,
                }),
                UserEarnXP.create({
                    user_id: userData.id,
                    earned_xp: xp_points,
                    gamification_xp_id: xpId,
                }),
            ]);
        }));
        if (remainingXp.length === 0) return 0;
        await Users.increment({ xp_points: user_total_xp }, { where: { id: userData.id } });
        const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
        const params = {
            MessageBody: JSON.stringify({
                user_id: userData?.id,
                event: "TOTAL_XP",
                version: "1.0",
                occurredAt: new Date().toISOString(),
                module: MODULE_METRICS.xp.key,
                metric: MODULE_METRICS.xp.metrics.total_xp.key,
            }),
            QueueUrl: gamificationLevelQueueUrl,
        };
        try {
            await sqsClient.send(new SendMessageCommand(params));
            console.info("xp sqs");
        } catch (error) {
            console.error("failed to send message to Gamification xp Queue", error);
        }
        return 0;
    }
    catch (e) {
        console.error("updateXpProcess Error in Gamification XP Worker:", e)
        return 1;
    }
}
export async function updateTitleProcess({ user: userData }: { user: Users }) {
    try {
        if (userData?.current_title_info?.order < 2) return 0;
        const user_id = userData.id;
        const fetchAllConditions = ModuleConditions.count({
            where: { type_id: userData.current_title_info?.id },
        });
        const fecthAllProgress = GamiFicationProgress.count({
            where: {
                type_id: userData.current_title_info?.id,
                user_id,
                progress: {
                    [Op.gte]: 100
                }
            },
        });
        const [fetchAllConditionsData, fecthAllProgressData] = await Promise.all([fetchAllConditions, fecthAllProgress]);
        console.info("updateTitleProcess", JSON.stringify(fetchAllConditionsData), JSON.stringify(fecthAllProgressData));
        if (
            (userData.current_title_info?.logic_type === LOGIC_TYPE.ALL && fecthAllProgressData === fetchAllConditionsData)
            ||
            (fecthAllProgressData > 0 && userData.current_title_info?.logic_type === LOGIC_TYPE.ANY)
        ) {
            await UserGamificationHistory.create({
                user_id,
                type_id: userData.current_title_info?.id,
                type: SYSTEM_SETTINGS_TYPES.TITLES,
            });
            const nextTitle = await Titles.findOne({
                where: {
                    order: {
                        [Op.gt]: userData.current_title_info?.order,
                    },
                },
                order: [["order", "ASC"]],
            });
            await Users.update({
                current_title: nextTitle?.id || userData.current_title_info?.id,
            }, {
                where: { id: user_id }
            });
        }
        return 0;
    } catch (e) {
        console.error("updateTitleProcess Error in Gamification Title Worker:", e)
        return 1;
    }
}
