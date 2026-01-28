import { Op } from "sequelize";
// import { Users } from "../../models";
import { Users } from "../../db/models/Users";
import { sendMutipleNotification } from "../pushNotification";

export const sendNotifications = async ({ userIds, title, body, extra }: { userIds: string[], title: string, body: string, extra: string }, username: string) => {
    try {
        console.info(userIds, "USER IDS");

        const usersData = await Users.findAll({
            where: {
                id: { [Op.in]: userIds },
                username: { [Op.ne]: username }, // NEED_TO_CHECK
                notification: true,
            },
            attributes: ['id', 'fcm_token']
        });
        const users = usersData.map((u) => u.toJSON());
        console.info("sendMutipleNotification users", users);
        const result = await sendMutipleNotification({
            firebaseToken: usersData.map((user: any) => user.fcm_token),
            title,
            body,
            extra: {
                ...JSON.parse(extra || "{}"),
            },
        });
        console.info("sendNotifications result", result);
        return {
            success: true,
            message: "Notifications sent successfully",
        };
    } catch (error) {
        console.error("sendMutipleNotification error", error);
        return {
            success: false,
            message: "Error sending notifications",
        };
    }
}
