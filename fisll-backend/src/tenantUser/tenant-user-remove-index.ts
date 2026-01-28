import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { deleteUserCompletely } from "./delete-user-completly";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        userReq: { id: string };
    };
};

export const handler = async (event: AppSyncEvent) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event?.info?.fieldName) {
        case "deleteUserCompletely":
            return deleteUserCompletely(event.arguments.userReq);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
