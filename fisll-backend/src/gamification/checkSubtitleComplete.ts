// import { GamiFicationProgress, ModuleConditions } from "../../models";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { MODULE_METRICS, OPERATORS_MAP, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";

export const checkSubtitleCompleted = async ({ user_id, subtitle_id }: { user_id: string, subtitle_id: string }) => {
    try {
        const subtitleConditionInfo = await ModuleConditions.findAll({
            where: {
                value: subtitle_id,
                module: MODULE_METRICS.badge.key,
                metric: MODULE_METRICS.badge.metrics.specific_subtitle.key,
            }
        })
        if (!subtitleConditionInfo) {
            console.info(
                "checkSubtitleCompleted subtitleConditionInfo not found",
                JSON.stringify(subtitleConditionInfo)
            );
            return 1;
        }
        console.info("checkLevelCompleted levelConditionInfo", JSON.stringify(subtitleConditionInfo));
        await Promise.all(subtitleConditionInfo.map(async (subtitleCondition) => {
            const created = await GamiFicationProgress.create({
                user_id,
                condition_id: subtitleCondition.id,
                type_id: subtitleCondition.type_id,
                progress: 100,
            });
            console.info("checkLevelCompleted createProgress", created);
        }));
        // const [totalProgressPercentage, gamificationProgressEntry] = await Promise.all([
        //     getGamificationProgressFromCondition({ user_id, type_id: subtitleConditionInfo.type_id }),
        //     GamiFicationProgress.findOne({
        //         where: {
        //             user_id,
        //             condition_id: subtitleConditionInfo.id,
        //             type_id: subtitleConditionInfo.type_id,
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
        //                 condition_id: subtitleConditionInfo.id,
        //                 type_id: subtitleConditionInfo.type_id,
        //             },
        //         }
        //     );
        //     console.log("checkSubtitleCompleted updateProgress", updated);
        // } else {
        //     // Create new progress entry
        //     const created = await GamiFicationProgress.create({
        //         user_id,
        //         condition_id: subtitleConditionInfo.id,
        //         type_id: subtitleConditionInfo.type_id,
        //         progress: totalProgressPercentage,
        //     });
        //     console.log("checkSubtitleCompleted createProgress", created);
        // }
        return 0;
    }
    catch (e) {
        console.error("Error checkSubtitleCompleted:", e, user_id)
        return 1;
    }

}


export const countTotalEarnSubtitleProgress = async ({ user_id }: { user_id: string }) => {
    try {
        const [earnedSubtitleCount, subtitleConditions] = await Promise.all([
            UserGamificationHistory.count({
                where: {
                    user_id,
                    type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
                },
            }), ModuleConditions.findAll({
                where: {
                    module: MODULE_METRICS.sub_title.key,
                    metric: MODULE_METRICS.sub_title.metrics.total_sub_title_achieved.key,
                }
            })
        ]);
        console.info("countTotalEarnSubtitleProgress subtitleConditions", subtitleConditions);
        for (const condition of subtitleConditions) {
            const { id, type_id, value, operator } = condition.get({ plain: true });
            const target = Number(value);
            let progress = 0;
            switch (operator) {
                case OPERATORS_MAP.eq:
                    progress = earnedSubtitleCount >= target ? 100 : (earnedSubtitleCount / target) * 100;
                    break;
                case OPERATORS_MAP.gt:
                    progress = earnedSubtitleCount > target ? 100 : (earnedSubtitleCount / target) * 100;
                    break;
                case OPERATORS_MAP.gte:
                    progress = earnedSubtitleCount >= target ? 100 : (earnedSubtitleCount / target) * 100;
                    break;
                default:
                    progress = 0;
            }
            progress = Math.min(Math.max(progress, 0), 100);
            console.info("countTotalEarnSubtitleProgress progress", progress);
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
                console.info("countTotalEarnSubtitleProgress updateProgress", updated);
            } else {
                // Create new progress entry
                const created = await GamiFicationProgress.create({
                    user_id,
                    condition_id: id,
                    type_id: type_id,
                    progress
                });
                console.info("countTotalEarnSubtitleProgress updateProgress", created);
            }
        }
        return 0;
    }
    catch (e) {
        console.error("Error countTotalEarnSubtitleProgress:", e, user_id)
        return 1;
    }
}
