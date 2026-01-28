// import { CourseModules, Courses, CourseSubscribers, ModuleSections, Users } from "../../models";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { ModuleSections } from "../../db/models/ModuleSections";
import { Users } from "../../db/models/Users";
import { updateSectionProgress } from "../courseProgress/courseprogress";
import { sendNotification } from "../pushNotification";
import { STARTER_LEVEL } from "../starterprograms/starterType";
import { COURSE_STATUS } from "../models/course";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
// import AWS from "aws-sdk";
// const dynamo = new AWS.DynamoDB.DocumentClient();
const client = new DynamoDBClient({ region: process.env.AWS_REGION! });
const dynamo = DynamoDBDocumentClient.from(client);
export const handler = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    for (const record of event.Records) {
        try {
            const data = record?.body ? JSON.parse(record.body) : {};
            console.info("Tenant User Background Worker Called", data);
            switch (data?.functionName) {
                case "referralCheck":
                    await referralCheck(data?.data);
                    break;
                default:
                    console.info("Unknown function name", data?.functionName);
            }
        } catch (error) {
            console.error("Error in handler:", error);
        }
    }
}

const referralCheck = async (user: any) => {
    try {
        // 1. Get all subscribed courses and referral tasks
        const subscriptions: any = await Courses.findAll({
            include: [
                {
                    model: CourseModules,
                    as: "course_modules",
                    required: true,
                    attributes: ["id"],
                    include: [
                        {
                            model: ModuleSections,
                            as: "sections",
                            required: true,
                            attributes: ["id", "type", "task_type", "referral_count"],
                            where: {
                                type: "task",
                                task_type: "referral",
                            },
                        },
                    ],
                },
                {
                    model: CourseSubscribers,
                    as: 'subscribers',
                    required: true,
                    attributes: ["id"],
                    where: {
                        user_id: user.id,
                    },
                },
            ],
            where: {
                is_active: COURSE_STATUS.active,
                level: STARTER_LEVEL.member
            }
        });

        if (!subscriptions || subscriptions.length === 0) {
            console.info("No referral-based tasks found for this user");
            return;
        }

        // 2. Count how many users signed up with this user’s referral_code (once for all)
        const referralUsersCount = await Users.count({
            where: { referral_by: user.referral_code },
        });
        for (const sub of subscriptions) {
            const modules = sub.course_modules;
            for (const module of modules || []) {
                const sections = module.sections;
                const sectionPromises = (sections || []).map(async (section: any) => {
                    const required = section.referral_count || 0;
                    const isSectionCompleted = referralUsersCount >= required;
                    if (isSectionCompleted) {
                        const response = await updateSectionProgress({
                            section_id: section.id,
                            user_id: user.id,
                            progress: 100,
                        });
                        if (referralUsersCount == required) {
                            const notification = await sendNotification({
                                firebaseToken: user.fcm_token,
                                title: 'Referral Task Completed',
                                body: 'You’ve successfully completed your referral task.',
                                extra: {
                                    type: 'referral',
                                },
                            });
                            const params: any = {
                                TableName: process.env.NOTIFICATIONS_TABLE_NAME,
                                Item: {
                                    pk: `user-${user.id}`,
                                    sk: Date.now(),
                                    title: 'Referral Task Completed',
                                    message: 'You’ve successfully completed your referral task.',
                                    course_id: sub.id,
                                    module_id: module.id,
                                    section_id: section.id,
                                    type: "referral",
                                    status: 'unread',
                                    react_at: null,
                                    created_at: new Date().toISOString(),
                                },
                                ReturnConsumedCapacity: 'TOTAL',
                                ReturnItemCollectionMetrics: 'SIZE',
                            };
                            // const response = await dynamo.put(params).promise();
                            const response = await dynamo.send(new PutCommand(params));

                        }
                        return response;
                    }
                    return null;
                });
                await Promise.all(sectionPromises);
            }
        }
    } catch (error) {
        console.error("Error in referralCheck", error);
    }
}
