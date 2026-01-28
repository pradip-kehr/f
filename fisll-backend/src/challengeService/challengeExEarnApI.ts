// import { Challenges, sequelize, UserEarnXP, Users } from "../../models";

import { getSequelize } from "../../db/sequelize";
import { Challenges } from "../../db/models/Challenges";
import { UserEarnXP } from "../../db/models/UserEarnXP";
import { Users } from "../../db/models/Users";

export const updateChallengeXp = async (challenge_id: string, userId: string,) => {
    const sequelize = await getSequelize();
    const result = await sequelize.transaction(async (t) => {
        const [alreadyEarned, challenge] = await Promise.all([
            UserEarnXP.findOne({
                where: { user_id: userId, challenge_id },
                transaction: t,
            }),
            Challenges.findOne({
                where: { id: challenge_id },
                attributes: ["xp"],
                transaction: t,
            }),
        ]);
        console.info("changeChallengeReelStatus already earned:", JSON.stringify(alreadyEarned), JSON.stringify(challenge));
        if (!alreadyEarned && challenge) {
            await Promise.all([
                UserEarnXP.create(
                    {
                        user_id: userId,
                        challenge_id,
                        earned_xp: challenge?.xp || 0,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    },
                    { transaction: t }
                ),
                Users.increment(
                    { xp_points: challenge?.xp || 0 },
                    {
                        where: { id: userId },
                        transaction: t,
                    }
                ),
            ]);
        }
        return {
            success: true,
        };
    });
    console.info("updateChallengeXp result", result);
}
