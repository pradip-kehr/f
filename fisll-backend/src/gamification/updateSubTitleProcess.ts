import { Sequelize } from "sequelize";
// import { GamiFicationProgress, ModuleConditions, SystemSettingsSubTitle } from "../../models";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import {UserGamificationHistory } from "../../db/models/UserGamificationHistory";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
// import AWS from "aws-sdk";

const sqsClient = new SQSClient({ region: process.env.AWS_REGION! });
export const updateSubTitleProcess = async ({ user }: { user: any }) => {
    try {
        const subTitle = await SystemSettingsSubTitle.findAll({
            attributes: [
                "id",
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
            where: {
                is_active: true,
            },
            include: [
                {
                    model: ModuleConditions,
                    as: 'conditions',
                    required: true,
                    attributes: [],
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: 'userProgress',
                            attributes: [],
                            required: false,
                            where: { user_id: user.id },
                        },
                    ],
                },
                {
                    model: UserGamificationHistory,
                    as: 'userSubtitles',
                    required: false,
                    where: {
                        user_id: user.id,
                        type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
                    },
                },
            ],
            group: ["SystemSettingsSubTitle.id", "userSubtitles.id"],
            having: Sequelize.literal(`
                  (
                    ("SystemSettingsSubTitle"."logic_type" = 'ALL' AND 
                      COUNT("conditions"."id") = SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      )
                    )
                    OR
                    ("SystemSettingsSubTitle"."logic_type" = 'ANY' AND 
                      SUM(
                        CASE 
                          WHEN "conditions->userProgress"."progress" = 100 THEN 1
                          ELSE 0
                        END
                      ) > 0
                    )
                  )
                  AND COUNT("userSubtitles"."id") = 0
            `),
            //     having: Sequelize.literal(`
            //     COUNT("conditions"."id") = SUM(
            //     CASE 
            //         WHEN "conditions->userProgress"."progress" = 100 THEN 1
            //         ELSE 0
            //     END
            //     )
            //     AND COUNT("userSubtitles"."id") = 0
            // `),

        });
        console.info("subTitle", JSON.stringify(subTitle));

        await Promise.all(subTitle.map(async (subtitle) => {
            await UserGamificationHistory.create({
                user_id: user?.id,
                type_id: subtitle?.id,
                type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
            });
            const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
            // const sqs = new AWS.SQS();
            const params = {
                MessageBody: JSON.stringify({
                    subtitle_id: subtitle?.id,
                    event: "SPECIFIC_SUBTITLE_COMPLETED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    user_id: user?.id,
                    type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
                    module: MODULE_METRICS.sub_title.key,
                    metric: MODULE_METRICS.sub_title.metrics.specific_subtitle.key,
                }),
                QueueUrl: gamificationLevelQueueUrl,
            };
            try {
                console.info("subtitle sqs");
                await sqsClient.send(new SendMessageCommand(params));
                // await sqs.sendMessage(params).promise();
            } catch (error) {
                console.error("failed to send message to Gamification Level Queue", error);
            }
        }));
        if (subTitle.length === 0) return 0;
        // const sqs = new AWS.SQS();
        try {

            console.info("subtitle total sqs");
            await sqsClient.send(new SendMessageCommand({
                MessageBody: JSON.stringify({
                    user_id: user?.id,
                    event: "TOTAL_SUBTITLE_ACHIEVED",
                    version: "1.0",
                    occurredAt: new Date().toISOString(),
                    type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
                    module: MODULE_METRICS.sub_title.key,
                    metric: MODULE_METRICS.sub_title.metrics.total_sub_title_achieved.key,
                }),
                QueueUrl: process.env.GAMIFICATION_LEVEL_QUEUE_URL!,
            }));
            // await sqs.sendMessage({
            //     MessageBody: JSON.stringify({
            //         user_id: user?.id,
            //         type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
            //         module: MODULE_METRICS.sub_title.key,
            //         metric: MODULE_METRICS.sub_title.metrics.total_sub_title_achieved.key,
            //     }),
            //     QueueUrl: process.env.GAMIFICATION_LEVEL_QUEUE_URL!,
            // }).promise();
        } catch (error) {
            console.error("failed to send message to Gamification subtitle Queue", error);
        }
        return 0;

    } catch (error) {
        console.error("updateSubTitleProcess Error", error);
        return 1;
    }
}
