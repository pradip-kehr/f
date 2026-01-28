import { ScanCommand } from "@aws-sdk/client-dynamodb";
import { DASHBOARD_INTERVAL } from "../comman/constance";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { addCustomLog } from "../helper/addCustomeLog";

export async function getReelsLike(interval: string, username: string) {
    let oneDayAgo = new Date();
    let name = ""
    if (interval === DASHBOARD_INTERVAL.day.value) {
        name = "Daily Reels Likes"
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    } else if (interval === DASHBOARD_INTERVAL.week.value) {
        name = "Weekly Reels Likes"
        oneDayAgo.setDate(oneDayAgo.getDate() - 7);
    } else if (interval === DASHBOARD_INTERVAL.month.value) {
        name = "Monthly Reels Likes"
        oneDayAgo.setMonth(oneDayAgo.getMonth() - 1);
    }
    try {

        let lastEvaluatedKey;
        let allItems: any[] = [];
        do {
            const result: any = await ddbDocClient.send(
                new ScanCommand({
                    TableName: process.env.REEL_LIKE_TABLE!,
                    FilterExpression: "createdAt >= :createdAt",
                    ExpressionAttributeValues: {
                        ":createdAt": {
                            S: oneDayAgo.toISOString(),
                        },
                    },
                    ExclusiveStartKey: lastEvaluatedKey, // pagination
                })
            );
            allItems = allItems.concat(result.Items || []);
            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);

        console.info("ReelsLikePerDay", JSON.stringify({
            allItems,
        }));
        if (!allItems) {
            return [];
        }
        const grouped = allItems?.reduce((acc: any, item: any) => {
            const createdAt = item.createdAt.S;
            const date = createdAt.split("T")[0]; // YYYY-MM-DD
            acc[date] = (acc[date] || 0) + 1;
            return acc;
        }, {});
        const series = {
            name: name,
            data: Object.entries(grouped).map(([date, count]) => {
                return {
                    x: new Date(date).getTime(), // timestamp
                    y: count
                }
            })
        };
        return series;
    } catch (error) {
        console.error("ReelsLikePerDay", error);
        const customLogData = {
            service_type: "Dashboard getReelsLike",
            error,
            interval,
        }
        await addCustomLog(customLogData);
        return [];
    }
}

