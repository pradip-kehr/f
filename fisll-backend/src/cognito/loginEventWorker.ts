import { initDb } from "../../db/models";
import { Users } from "../../db/models/Users";
import { getSequelize } from "../../db/sequelize";
import { getAppSecrets } from "../comman/secrets";
import { storeUserLogActivity } from "../helper";

export const handler = async (event: any) => {
    console.log("event========== loginEventWorker +++++", event);
    await getAppSecrets();
    const sequelize = await getSequelize();
    initDb(sequelize);

    for (const record of event.Records) {
        const data = JSON.parse(record.body);
        console.log("data========== loginEventWorker +++++", data);
        const user = await Users.findOne({
            where: { username: data.username }
        });
        console.log("user========== loginEventWorker +++++", user);
        if (!user) continue;

        await storeUserLogActivity(
            user.id,
            "last_login",
            {
                type: "login",
                clientType: data.clientType,
                created_at: data.time,
            },
            process.env.USER_LOG_ACTIVITY_TABLE!
        );
    }
};







// import { initDb } from "../../db/models";
// import { getSequelize } from "../../db/sequelize";
// import { storeUserLogActivity } from "../helper";
// import { Users } from "../../db/models/Users";
// import { getAppSecrets } from "../comman/secrets";

// export async function triggerUserLoginEvent(event: any) {

//     console.log("event==========+++++", event);
//     try {

//         const sequelize = await getSequelize();
//         initDb(sequelize);
//         const username = event.userName;
//         const clientType = event.request?.clientMetadata?.clientType || "";
//         const tableName = process.env.USER_LOG_ACTIVITY_TABLE;

//         const user = await Users.findOne({ where: { username } });
//         console.log("user==========+++++", user);
//         if (!user || !tableName) return;
//         const userInfo = {
//             type: "login",
//             clientType,
//             created_at: new Date().toISOString(),
//         };

//         const logggg = await storeUserLogActivity(user.id, "Test_last_login", userInfo, tableName);
//         console.log("logggg==========", logggg);
//     } catch (error) {
//         console.error("error==========", error);
//     }
// }
