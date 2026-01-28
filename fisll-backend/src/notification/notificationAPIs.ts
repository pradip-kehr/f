import { v4 as uuidv4 } from 'uuid';
// import { ChatUsers, Courses, FriendRequest, GroupMembers, Groups, Reels, Users } from "../../models";
import { ChatUsers } from "../../db/models/ChatUsers";
import { FriendRequest } from "../../db/models/FriendRequest";
import { GroupMembers } from "../../db/models/GroupMembers";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import {
    BatchWriteCommand,
    DeleteCommand,
    DeleteCommandInput,
    DeleteCommandOutput,
    PutCommand,
    PutCommandInput,
    QueryCommand,
    ScanCommand,
    ScanCommandInput,
    ScanCommandOutput,
    UpdateCommand,
    UpdateCommandInput
} from "@aws-sdk/lib-dynamodb";
import { getUserNotificationsRequest, notificationRuleRequest, sendNotificationRequest } from "./notificationType";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { checkAllCoursesProgress } from './checkUserCoursesProgress';
import { sendMutipleNotification } from '../pushNotification';
import { STARTER_LEVEL } from '../starterprograms/starterType';
import { Op } from 'sequelize';
import { GROUP_MEMBER_STATE } from '../group/groupsType';
import { sendNotifications } from './notificationHelper';
import { addCustomLog } from '../helper/addCustomeLog';

const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE!;

export const getUserNotifications = async (getUserNotificationsRequest: getUserNotificationsRequest, username: string) => {
    try {
        console.info("getUserNotificationsRequest", getUserNotificationsRequest);
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
            };
        }
        const params = {
            TableName: NOTIFICATIONS_TABLE,
            KeyConditionExpression: 'pk = :pk',
            ExpressionAttributeValues: {
                ':pk': `USER#${user.id}`,
            },
            ScanIndexForward: false,
            Limit: getUserNotificationsRequest.limit,
            ...(getUserNotificationsRequest.LastEvaluatedKey && {
                ExclusiveStartKey: getUserNotificationsRequest.LastEvaluatedKey,
            }),
        }
        console.info("params getUserNotifications", params);
        const notifications = await ddbDocClient.send(
            new QueryCommand(params)
        );
        console.info("notifications getUserNotifications", notifications);
        return {
            success: true,
            message: "User notifications fetched successfully",
            data: notifications.Items,
            LastEvaluatedKey: notifications.LastEvaluatedKey,
        };
    } catch (e) {
        console.error("getUserNotifications Error", e);
        const customLogData = {
            service_type: "user_notification",
            type: "getUserNotifications_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(e),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to get user notifications",
        };
    }
}
export const readNotification = async (pk: string, sk: number, username: string) => {
    try {
        const params: UpdateCommandInput = {
            TableName: NOTIFICATIONS_TABLE,
            Key: {
                pk: pk,
                sk: sk,
            },
            UpdateExpression: 'set #readed_at = :now, #status = :status',
            ExpressionAttributeNames: {
                '#readed_at': 'readed_at',
                '#status': 'status',
            },
            ExpressionAttributeValues: {
                ':now': new Date().toISOString(),
                ':status': 'read',
            },
            ReturnValues: "ALL_NEW", // Return the updated item    
        }
        console.info("params readNotification", params);
        const notifications = await ddbDocClient.send(
            new UpdateCommand(params)
        );
        console.info("notifications readNotification", notifications);
        return {
            success: true,
            message: "Notification read successfully",
            data: notifications.Attributes,
        };
    } catch (e) {
        console.error("readNotification Error", e);
        const customLogData = {
            service_type: "user_notification",
            type: "readNotification_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(e),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to read notification",
        };
    }
}
export const AddNotificationRules = async (notificationRuleRequest: notificationRuleRequest, username: string) => {
    try {
        const pk = !!notificationRuleRequest.pk ? notificationRuleRequest.pk.split("#")[1] : uuidv4();
        const sk = !!notificationRuleRequest.sk ? notificationRuleRequest.sk : notificationRuleRequest.type;
        const params: PutCommandInput = {
            TableName: process.env.NOTIFICATION_RULES_TABLE!,
            Item: {
                pk: `RULE#${pk}`,
                sk: sk,
                ...notificationRuleRequest,
            },
        }
        console.info("params AddNotificationRules", params);
        const notifications = await ddbDocClient.send(
            new PutCommand(params)
        );
        console.info("notifications AddNotificationRules", notifications);
        return {
            success: true,
            message: "Notification rule added successfully",
            data: notifications.Attributes,
        };
    } catch (e) {
        console.error("AddNotificationRules Error", e);
        const customLogData = {
            service_type: "user_notification",
            type: "AddNotificationRules_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(e),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to add notification rule",
        };
    }
}

export const getNotificationRules = async (page: number = 1, pageSize: number = 10, username: string) => {
    try {
        const params: ScanCommandInput = {
            TableName: process.env.NOTIFICATION_RULES_TABLE!,

        }
        console.info("params getNotificationRules", params);
        const notifications: ScanCommandOutput = await ddbDocClient.send(
            new ScanCommand(params)
        );
        console.info("notifications getNotificationRules", notifications.Items);
        let getPaginate: any = []
        if (!!notifications.Items && notifications.Items.length > 0) {
            getPaginate = notifications.Items.slice((page - 1) * pageSize, page * pageSize);
        }
        return {
            data: getPaginate,
            page: page,
            pageSize: pageSize,
            total: notifications.Items?.length
        }
    } catch (e) {
        console.error("getNotificationRules Error", e);
        const customLogData = {
            service_type: "user_notification",
            type: "getNotificationRules_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(e),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to get notification rules",
            data: null,
        };
    }
}

export const deleteNotificationRule = async (pk: string, sk: string, username: string) => {
    try {
        const params: DeleteCommandInput = {
            TableName: process.env.NOTIFICATION_RULES_TABLE!,
            Key: {
                pk: pk,
                sk: sk,
            },
            ReturnValues: "ALL_OLD",
        }
        console.info("params deleteNotificationRule", params);
        const notifications: DeleteCommandOutput = await ddbDocClient.send(
            new DeleteCommand(params)
        );
        console.info("notifications deleteNotificationRule", notifications);
        return {
            success: true,
            message: "Notification rule deleted successfully",
        };
    } catch (error) {
        console.error("deleteNotificationRule Error", error);
        const customLogData = {
            service_type: "user_notification",
            type: "deleteNotificationRule_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(error),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to delete notification rule",
        };
    }

}

export const sendNotificationBaseOnRules = async (frequency: string, username: string) => {
    try {
        const rules: any = await getActiveRules(frequency);
        if (!rules.length) {
            console.info(`No active ${frequency} rules found.`);
            return;
        }
        const users = await getAllUsers();
        if (!users.length) {
            console.info(`No active users found.`);
            return;
        }
        for (const rule of rules) {
            const filteredUsers = await applyRuleFilter(rule, users);
            console.info("filteredUsers", rule.type, JSON.stringify(filteredUsers));
            if (filteredUsers.length) {
                const tokenExist = filteredUsers.filter((user: any) => user.notification && user.fcm_token);
                const firebaseToken = tokenExist?.map((user: any) => user.fcm_token);
                await sendMutipleNotification({
                    firebaseToken: firebaseToken,
                    title: rule?.title,
                    body: rule?.message,
                    extra: {
                        type: rule.type
                    },
                });
                const tableName = process.env.NOTIFICATIONS_TABLE || "";
                const MAX_BATCH_SIZE = 25;
                for (let i = 0; i < tokenExist.length; i += MAX_BATCH_SIZE) {
                    const batch = tokenExist.slice(i, i + MAX_BATCH_SIZE);
                    console.info("batchbatchbatch", JSON.stringify(batch));
                    const putRequests = batch.map((user: any) => ({
                        PutRequest: {
                            Item: {
                                pk: `USER#${user.id}`,
                                sk: Date.now(),
                                title: rule.title,
                                message: rule.message,
                                type: rule.type,
                                status: "unread",
                                created_at: new Date().toISOString(),
                            },
                        },
                    }));
                    const params = {
                        RequestItems: {
                            [tableName]: putRequests,
                        },
                        ReturnConsumedCapacity: "TOTAL" as const,
                        ReturnItemCollectionMetrics: "SIZE" as const,
                    };
                    try {
                        await ddbDocClient.send(new BatchWriteCommand(params));
                    } catch (e) {
                        console.error("sendNotificationBaseOnRules Error", e);
                    }
                }
            }
        }
    } catch (error) {
        console.error("sendNotificationBaseOnRules Error", error);
        const customLogData = {
            service_type: "user_notification",
            type: "sendNotificationBaseOnRules_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(error),
        };
        await addCustomLog(customLogData);
    }
}

const getAllUsers = async () => {
    const getAllusersData = await Users.findAll(
        {
            where: {
                status: 'active',
            },
            attributes: ['id', 'username', 'notification', 'status', 'fcm_token', 'level', 'last_active'],
        }
    );
    const getAllusers = getAllusersData.map((u) => u.toJSON());
    return getAllusers;
}

const getActiveRules = async (frequency: string) => {
    const result = await ddbDocClient.send(
        new ScanCommand({
            TableName: process.env.NOTIFICATION_RULES_TABLE,
            FilterExpression: "#active = :active AND #frequency = :frequency",
            ExpressionAttributeNames: {
                "#active": "active",
                "#frequency": "frequency",
            },
            ExpressionAttributeValues: {
                ":active": true,
                ":frequency": frequency,
            },
        })
    );
    return result.Items;
};

const applyRuleFilter = async (rule: any, users: any) => {
    const { type, conditions } = rule;
    switch (type) {
        case "general":
            return users;
        case "inactive_user":
            const days = parseInt(conditions?.value || "10", 10);
            const now = new Date();
            return users.filter((u: any) => {
                const lastActive = new Date(u.last_active);
                const diffDays = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24);
                return compare(diffDays, days, conditions?.operator);
            });

        case "course":
            const filtered = await Promise.all(
                users.map(async (u: any) => {
                    const courseProgress = await checkAllCoursesProgress(u.username, undefined, true);
                    const hasMatchingCourse = Array.isArray(courseProgress) && courseProgress.some(course =>
                        course.course_status === "in_progress" &&
                        compare(course.courseCompletionRatio, conditions?.value, conditions?.operator)
                    );
                    if (hasMatchingCourse) {
                        return u;
                    }
                    return null;
                })
            );
            return filtered.filter(Boolean);

        case "starter_course":
            const filteredStarter = await Promise.all(
                users.map(async (u: any) => {
                    const courseProgress = await checkAllCoursesProgress(u.username, STARTER_LEVEL.member, true);
                    const hasMatchingCourse = Array.isArray(courseProgress) && courseProgress.some(course =>
                        course.course_status === "in_progress" &&
                        compare(course.courseCompletionRatio, conditions?.value, conditions?.operator)
                    );
                    if (hasMatchingCourse) {
                        return u;
                    }
                    return null;
                })
            );
            return filteredStarter.filter(Boolean);

        case "not_course_started":
            const filteredNotStarted = await Promise.all(
                users.map(async (u: any) => {
                    const courseProgress = await checkAllCoursesProgress(u.username, undefined, false);
                    const hasMatchingCourse = Array.isArray(courseProgress) && courseProgress.some(course =>
                        course.course_status === "not_started"
                    );
                    if (hasMatchingCourse) {
                        return u;
                    }
                    return null;
                })
            );
            return filteredNotStarted.filter(Boolean);

        case "reel":
            const filteredReel = await Promise.all(
                users.map(async (u: any) => {
                    const reelsCount = await Reels.count({ where: { created_by: u.id, is_challenge: false } });
                    console.info("reelsCount", u.id, reelsCount);
                    const hasMatchingReel = compare(reelsCount, conditions?.value, conditions?.operator);
                    if (hasMatchingReel) {
                        return u;
                    }
                    return null;
                })
            );
            return filteredReel.filter(Boolean);

        case "friends":
            const filteredFriends = await Promise.all(
                users.map(async (u: any) => {
                    const whereClause = {
                        [Op.and]: [
                            {
                                [Op.or]: [
                                    { sender_id: u.id },
                                    { receiver_id: u.id }
                                ],
                                status: 'accepted',
                                deletedAt: null,
                            },
                        ]
                    };
                    const friendsCount = await FriendRequest.count({ where: whereClause });
                    console.info("friendsCount", u.id, friendsCount);
                    const hasMatchingFriends = compare(friendsCount, conditions?.value, conditions?.operator);
                    if (hasMatchingFriends) {
                        return u;
                    }
                    return null;
                })
            );
            return filteredFriends.filter(Boolean);

        default:
            console.warn(`⚠️ Unknown rule type: ${type}`);
            return [];
    }
};

const compare = (userValue: any, ruleValue: any, operator: string = "=") => {
    switch (operator) {
        case ">": return userValue > ruleValue;
        case ">=": return userValue >= ruleValue;
        case "<": return userValue < ruleValue;
        case "<=": return userValue <= ruleValue;
        case "!=": return userValue != ruleValue;
        case "=": return userValue == ruleValue;
        default:
            console.warn(`⚠️ Invalid operator "${operator}"`);
            return false;
    }
};

export const sendNotificationToUserOrGroup = async ({ groups, members, body, extra }: sendNotificationRequest, username: string) => {
    try {
        console.info("Send notification to the group or member");
        // Check the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        if (groups && groups.length > 0) {
            console.info("group_ids", groups);

            let groupNotificationPromises: any[] = [];
            for (const group of groups) {
                const groupMembers = await GroupMembers.findAll({ where: { group_id: group.id, state: GROUP_MEMBER_STATE.JOINED, is_muted: false } });
                console.info(`GROUP MEMBERS OF ${group.id}`, groupMembers)
                const members = groupMembers.map(member => member.user_id);
                console.info(`MEMBERS OF ${group.id}`, members);

                const title = `${user.display_name} \n ${group?.group_name}`;
                const parsedExtra = JSON.parse(extra);

                let extras = {
                    ...parsedExtra,
                    ...group
                }

                extras = JSON.stringify(extras);
                console.info(`TITLE OF ${group.id}}`, title);

                if (members.length > 0) {
                    const sendNotificationPromise = sendNotifications({ userIds: members as string[], title, body, extra: extras }, username);
                    groupNotificationPromises.push(sendNotificationPromise);
                }
            }

            const result = await Promise.allSettled(groupNotificationPromises);
            console.info("RESULT OF GROUP", result)
        }

        if (members && members?.length > 0) {
            console.info(members, "Members");
            let memberNotificationPromises = [];
            // const chat_members = await ChatUsers.findAll({ where: { user_id: { [Op.in]: member_ids } }})
            for (const member of members) {
                // check if the member has set the muted or not
                let is_mute = false;
                const chat_member = await ChatUsers.findOne({ where: { actor_id: member.id, target_user_id: user.id } })
                if (chat_member) {
                    is_mute = chat_member.is_muted;
                }

                if (!is_mute) {
                    const title = `${user.display_name}`;
                    const parsedExtra = JSON.parse(extra);
                    let extras = {
                        ...parsedExtra,
                        ...member
                    }
                    extras = JSON.stringify(extras);
                    console.info(`TITLE OF ${member.id}}`, title);

                    const sendNotificationPromise = sendNotifications({ userIds: [member.id] as string[], title, body, extra: extras }, username);
                    memberNotificationPromises.push(sendNotificationPromise);
                }
            }

            const result = await Promise.allSettled(memberNotificationPromises);
            console.info("RESULT OF MEMBERS", result)
        }

        return {
            success: true,
            message: "Notification sent successfully"
        }
    } catch (err: any) {
        console.error(err, "Error in sending Notification to the group or member");
        const customLogData = {
            service_type: "user_notification",
            type: "sendNotificationToUserOrGroup_failed",
            data: [],
            created_at: new Date().toISOString(),
            error: JSON.stringify(err),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: err.message
        }
    }
}
