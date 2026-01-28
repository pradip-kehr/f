import { col, fn } from "sequelize";
// import { GamiFicationProgress, ModuleConditions } from "../../models";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";

export const getLevelProgress = async ({ user_id, level_id }: { user_id?: string, level_id?: string }) => {
    try {
        if (!user_id || !level_id) return 0;
        const [userProgressSumResult, allLevelConditionCount] = await Promise.all([
            GamiFicationProgress.findOne({
                where: { user_id, type_id: level_id },
                attributes: [[fn("SUM", col("progress")), "total_progress"]],
                raw: true,
            }),
            ModuleConditions.count({
                where: { type_id: level_id },
            })
        ]);
        console.info("userProgressSumResult", userProgressSumResult, allLevelConditionCount, user_id, level_id);

        const totalUserProgress = Number(userProgressSumResult?.total_progress ?? 0);
        const totalProgressPercentage =
            allLevelConditionCount > 0
                ? Math.min(totalUserProgress / allLevelConditionCount, 100)
                : 0;

        console.info(`Total Progress: ${totalProgressPercentage}%`);
        return totalProgressPercentage;
    } catch (e) {
        console.error("Error getLevelProgress:", e)
        return 0;
    }

}
