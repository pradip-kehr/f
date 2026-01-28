// import { GamiFicationProgress, ModuleConditions } from "../../models";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { MODULE_METRICS, OPERATORS_MAP, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";

export const checkBadgeCompleted = async ({ user_id, badge_id }: { user_id: string, badge_id: string }) => {
    try {
        const badgeConditionInfo = await ModuleConditions.findAll({
            where: {
                value: badge_id,
                module: MODULE_METRICS.badge.key,
                metric: MODULE_METRICS.badge.metrics.specific_badge.key,
            }
        })
        if (!badgeConditionInfo) {
            console.info(
                "badgeConditionInfo not found",
                JSON.stringify(badgeConditionInfo)
            );
            return 1;
        }
        console.info("checkLevelCompleted levelConditionInfo", JSON.stringify(badgeConditionInfo));
        await Promise.all(badgeConditionInfo.map(async (badgeCondition) => {
            const created = await GamiFicationProgress.create({
                user_id,
                condition_id: badgeCondition.id,
                type_id: badgeCondition.type_id,
                progress: 100,
            });
            console.info("checkLevelCompleted createProgress", created);
        }));
        // const [totalProgressPercentage, gamificationProgressEntry] = await Promise.all([
        //     getGamificationProgressFromCondition({ user_id, type_id: badgeConditionInfo.type_id }),
        //     GamiFicationProgress.findOne({
        //         where: {
        //             user_id,
        //             condition_id: badgeConditionInfo.id,
        //             type_id: badgeConditionInfo.type_id,
        //         },
        //     }),
        // ]);
        //
        //
        // if (gamificationProgressEntry) {
        //     // Update existing record
        //     const [updated] = await GamiFicationProgress.update(
        //         { progress: totalProgressPercentage },
        //         {
        //             where: {
        //                 user_id,
        //                 condition_id: badgeConditionInfo.id,
        //                 type_id: badgeConditionInfo.type_id,
        //             },
        //         }
        //     );
        //     console.log("checkLevelCompleted updateProgress", updated);
        // } else {
        //     // Create new progress entry
        //     const created = await GamiFicationProgress.create({
        //         user_id,
        //         condition_id: badgeConditionInfo.id,
        //         type_id: badgeConditionInfo.type_id,
        //         progress: totalProgressPercentage,
        //     });
        //     console.log("checkLevelCompleted createProgress", created);
        // }
        return 0;
    }
    catch (e) {
        console.error("Error checkLevelCompleted:", e, user_id)
        return 1;
    }

}


export const countTotalEarnBadgeProgress = async ({ user_id }: { user_id: string }) => {
    try {
        const [earnedBadgeCount, badgeConditions] = await Promise.all([
            UserGamificationHistory.count({
                where: {
                    user_id,
                    type: SYSTEM_SETTINGS_TYPES.BADGES,
                },
            }),
            ModuleConditions.findAll({
                where: {
                    module: MODULE_METRICS.badge.key,
                    metric: MODULE_METRICS.badge.metrics.total_badge_achieved.key,
                }
            })
        ]);
        console.info("countTotalEarnBadgeProgress badgeConditions", badgeConditions);
        await Promise.all(badgeConditions.map(async (condition) => {
            const { id, type_id, value, operator } = condition.get({ plain: true });
            const target = Number(value);
            let progress = 0;
            switch (operator) {
                case OPERATORS_MAP.eq:
                    progress = earnedBadgeCount >= target ? 100 : (earnedBadgeCount / target) * 100;
                    break;
                case OPERATORS_MAP.gt:
                    progress = earnedBadgeCount > target ? 100 : (earnedBadgeCount / target) * 100;
                    break;
                case OPERATORS_MAP.gte:
                    progress = earnedBadgeCount >= target ? 100 : (earnedBadgeCount / target) * 100;
                    break;
                default:
                    progress = 0;
            }
            progress = Math.min(Math.max(progress, 0), 100);
            console.info("countTotalEarnBadgeProgress progress", progress);
            const gamificationProgressEntry = await GamiFicationProgress.findOne({
                where: {
                    user_id,
                    condition_id: id,
                    type_id: type_id,
                },
            })
            if (gamificationProgressEntry) {
                const [updated] = await GamiFicationProgress.update(
                    { progress },
                    {
                        where: {
                            user_id,
                            condition_id: id,
                            type_id: type_id,
                        },
                    }
                );
                console.info("countTotalEarnBadgeProgress updateProgress", updated);
            } else {
                // Create new progress entry
                const created = await GamiFicationProgress.create({
                    user_id,
                    condition_id: id,
                    type_id: type_id,
                    progress
                });
                console.info("countTotalEarnBadgeProgress updateProgress", created);
            }
        }
        ));
        return 0;
    }
    catch (e) {
        console.error("Error countTotalEarnBadgeProgress:", e, user_id)
        return 1;
    }
}
