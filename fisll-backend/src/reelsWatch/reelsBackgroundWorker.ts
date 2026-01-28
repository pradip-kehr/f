// import { ReelsWatch } from "../../models";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { setCacheWithoutTtl, getCache } from "../cache";
// import AWS from 'aws-sdk';
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { PutCommand, PutCommandInput, UpdateCommand, UpdateCommandInput } from "@aws-sdk/lib-dynamodb";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
import { Reels } from "../../db/models/Reels";
export const handler = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    for (const record of event.Records) {
        try {
            const data = record?.body ? JSON.parse(record.body) : {};
            const { user_id, reel_id, watch_time, } = data?.data;
            const reelsWatch = await ReelsWatch.findOne({ where: { user_id: user_id, reel_id: reel_id } });
            if (reelsWatch) {
                await reelsWatch.update({ watch_time: watch_time });
                let previousCacheValue: any = await getCache("user:views", user_id);
                if (previousCacheValue) {
                    previousCacheValue = Array.from(new Set([...(previousCacheValue || []), reel_id]));
                } else {
                    previousCacheValue = [reel_id];
                }
                await setCacheWithoutTtl("user:views", user_id, previousCacheValue);
                const params: UpdateCommandInput = {
                    TableName: process.env.DYNAMODB_REELS_VIEW_TABLE_NAME,
                    Key: {
                        pk: `USER#${user_id}`,
                        sk: `REEL#${reel_id}`,
                    },
                    UpdateExpression: `
                        SET watch_time = :watch_time,
                            user_id = if_not_exists(user_id, :user_id),
                            reel_id = if_not_exists(reel_id, :reel_id),
                            created_at = if_not_exists(created_at, :created_at),
                            expire_at = if_not_exists(expire_at, :expire_at)
                    `,
                    ExpressionAttributeValues: {
                        ":watch_time": watch_time,
                        ":user_id": user_id,
                        ":reel_id": reel_id,
                        ":created_at": new Date().toISOString(),
                        ":expire_at": Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
                    },
                    ReturnValues: "ALL_NEW",
                };
                await ddbDocClient.send(new UpdateCommand(params));
            } else {
                await ReelsWatch.create({ user_id: user_id, reel_id: reel_id, watch_time: watch_time });
                let previousCacheValue: any = await getCache("user:views", user_id);
                if (previousCacheValue) {
                    previousCacheValue = Array.from(new Set([...(previousCacheValue || []), reel_id]));
                } else {
                    previousCacheValue = [reel_id];
                }
                await setCacheWithoutTtl("user:views", user_id, previousCacheValue);
                const params: PutCommandInput = {
                    TableName: process.env.DYNAMODB_REELS_VIEW_TABLE_NAME,
                    Item: {
                        pk: `USER#${user_id}`,
                        sk: `REEL#${reel_id}`,
                        user_id: user_id,
                        reel_id: reel_id,
                        watch_time: watch_time,
                        created_at: new Date().toISOString(),
                        expire_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
                    },
                };
                await ddbDocClient.send(new PutCommand(params));

                const gamificationLevelQueueUrl = process.env.GAMIFICATION_LEVEL_QUEUE_URL!;
                const sqs = new SQSClient({});
                const params2 = {
                    MessageBody: JSON.stringify({
                        reel_id: reel_id,
                        user_id: user_id,
                        event: "REEL_WATCHED",
                        version: "1.0",
                        occurredAt: new Date().toISOString(),
                        type: SYSTEM_SETTINGS_TYPES.LEVELS,
                        module: MODULE_METRICS.reels.key,
                        metric: MODULE_METRICS.reels.metrics.watched.key,
                    }),
                    QueueUrl: gamificationLevelQueueUrl,
                };
                await sqs.send(new SendMessageCommand(params2));

            }
            const reelsWatchCount = await ReelsWatch.count({ where: { reel_id: reel_id } });
            if (reelsWatchCount > 0) {
                await Reels.update({ total_views: reelsWatchCount }, { where: { id: reel_id } });
            }
        } catch (error) {
            console.error("Error in handler:", error);
        }
    }
}

