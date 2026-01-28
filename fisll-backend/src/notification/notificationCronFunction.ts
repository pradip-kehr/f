import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { sendNotificationBaseOnRules } from "./notificationAPIs";

export const handler: any = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    try {
        if (event.source == 'notification') {
            console.info("notification notification", JSON.stringify(event));
            console.info("notification frequency", event.frequency);
            await sendNotificationBaseOnRules(event.frequency)
        }
        return true
    } catch (error) {
        console.error("Run Cron Mid Day Task Expire Notification Error", error);
        return false
    }
}
