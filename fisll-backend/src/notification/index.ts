import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { AddNotificationRules, deleteNotificationRule, getNotificationRules, getUserNotifications, readNotification, sendNotificationBaseOnRules, sendNotificationToUserOrGroup } from "./notificationAPIs";
import { getUserNotificationsRequest, notificationRuleRequest, sendNotificationRequest } from "./notificationType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        notificationReq: getUserNotificationsRequest;
        pk: string;
        sk: number;
        page: number;
        pageSize: number;
        notificationRuleReq: notificationRuleRequest;
        frequency: string;
        sendNotificationToUserOrGroupRequest: sendNotificationRequest
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    const username = event?.identity?.username;

    const sequelize = await getSequelize();
    initDb(sequelize);

    switch (event.info.fieldName) {
        case "getUserNotifications":
            return getUserNotifications(event.arguments.notificationReq, username);
        case "readNotification":
            return readNotification(event.arguments.pk, event.arguments.sk, username);
        case "AddNotificationRules":
            return AddNotificationRules(event.arguments.notificationRuleReq, username);
        case "getNotificationRules":
            return getNotificationRules(event.arguments.page, event.arguments.pageSize, username);
        case "deleteNotificationRule":
            return deleteNotificationRule(event.arguments.pk, event.arguments.sk.toString(), username);
        case "sendNotificationBaseOnRules":
            return sendNotificationBaseOnRules(event.arguments.frequency, username);
        case "sendNotificationToUserOrGroup":
            return sendNotificationToUserOrGroup(event.arguments.sendNotificationToUserOrGroupRequest, event.identity.username)
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
}
