// import { GamiFicationProgress, ModuleConditions, Users } from "../../models";
import { MODULE_METRICS, OPERATORS_MAP } from "../systemSettings/constants";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { Users } from "../../db/models/Users";

export const countTotalEarnXpProgress = async ({ user_id }: { user_id: string }) => {
    try {
        const [userData, subtitleConditions] = await Promise.all([
            Users.findOne({
                where: {
                    id: user_id,
                },
            }), ModuleConditions.findAll({
                where: {
                    module: MODULE_METRICS.xp.key,
                    metric: MODULE_METRICS.xp.metrics.total_xp.key,
                }
            })
        ]);
        const user = userData?.toJSON()
        const earnedXp = user?.xp_points || 0;
        console.info("countTotalEarnXpProgress earnedXp", earnedXp);
        for (const condition of subtitleConditions) {
            const { id, type_id, value, operator } = condition.get({ plain: true });
            const target = Number(value);
            let progress = 0;
            switch (operator) {
                case OPERATORS_MAP.eq:
                    progress = earnedXp >= target ? 100 : (earnedXp / target) * 100;
                    break;
                case OPERATORS_MAP.gt:
                    progress = earnedXp > target ? 100 : (earnedXp / target) * 100;
                    break;
                case OPERATORS_MAP.gte:
                    progress = earnedXp >= target ? 100 : (earnedXp / target) * 100;
                    break;
                default:
                    progress = 0;
            }
            progress = Math.min(Math.max(progress, 0), 100);
            console.info("countTotalEarnXpProgress progress", progress);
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
                console.info("countTotalEarnXpProgress updateProgress", updated);
            } else {
                // Create new progress entry
                const created = await GamiFicationProgress.create({
                    user_id,
                    condition_id: id,
                    type_id: type_id,
                    progress
                });
                console.info("countTotalEarnXpProgress updateProgress", created);
            }
        }
        return 0;
    }
    catch (e) {
        console.error("Error countTotalEarnXpProgress:", e, user_id)
        return 1;
    }
}
