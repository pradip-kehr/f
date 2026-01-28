// import { GamiFicationProgress, ModuleConditions } from "../../models";
import { MODULE_METRICS } from "../systemSettings/constants";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";

export const checkLevelCompleted = async ({ user_id, level_id }: { user_id: string, level_id: string, }) => {
    try {
        console.info("checkLevelCompleted", user_id, level_id);
        const levelConditionInfo = await ModuleConditions.findAll({
            where: {
                value: level_id,
                module: MODULE_METRICS.level.key,
                metric: MODULE_METRICS.level.metrics.level_completed.key,
            }
        })
        console.info("checkLevelCompleted levelConditionInfo", JSON.stringify(levelConditionInfo));
        if (!levelConditionInfo?.length) {
            console.info(
                "checkLevelCompleted levelCondition is not available",
                JSON.stringify(levelConditionInfo)
            );
            return 1;
        }
        console.info("checkLevelCompleted levelConditionInfo", JSON.stringify(levelConditionInfo));
        await Promise.all(levelConditionInfo.map(async (levelCondition) => {
            const created = await GamiFicationProgress.create({
                user_id,
                condition_id: levelCondition.id,
                type_id: levelCondition.type_id,
                progress: 100,
            });
            console.info("checkLevelCompleted createProgress", created);
        }));
        //     console.log("checkLevelCompleted createProgress", created);
        // const [totalProgressPercentage, gamificationProgressEntry] = await Promise.all([
        //     // GamiFicationProgress.findOne({
        //     //     where: { user_id, type_id: levelConditionInfo.type_id },
        //     //     attributes: [[fn("SUM", col("progress")), "total_progress"]],
        //     //     raw: true,
        //     // }),
        //     // ModuleConditions.count({
        //     //     where: { type_id: levelConditionInfo.type_id },
        //     // }),
        //     getLevelProgress({ user_id, level_id: levelConditionInfo.type_id }),
        //     GamiFicationProgress.findOne({
        //         where: {
        //             user_id,
        //             condition_id: levelConditionInfo.id,
        //             type_id: levelConditionInfo.type_id,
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
        //                 condition_id: levelConditionInfo.id,
        //                 type_id: levelConditionInfo.type_id,
        //             },
        //         }
        //     );
        //     console.log("checkLevelCompleted updateProgress", updated);
        // } else {
        //     // Create new progress entry
        //     const created = await GamiFicationProgress.create({
        //         user_id,
        //         condition_id: levelConditionInfo.id,
        //         type_id: levelConditionInfo.type_id,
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




