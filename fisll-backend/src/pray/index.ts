import { CognitoIdentity } from "../models/common";
import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { createPrayRequest } from "../models/pray";
import { createPray, getPray, getPrayerUsersByDateRange } from "./prayAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        prayReq: createPrayRequest;
        page?: number;
        pageSize?: number;
        search?: string;
        sortBy?: string;
        sortOrder: "asc" | "desc";
        startDate?: string;
        endDate?: string;
    };
    source?: string;
    identity: CognitoIdentity,
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('PrayLambda Warmed up!');
        return 'Pray Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getPray":
            return getPray(event.arguments.page, event.arguments.pageSize, event.arguments.search, event.arguments.sortBy, event.arguments.sortOrder, event.identity?.username);
        case "createPray":
            return createPray(event.arguments.prayReq, event.identity.username);
        case "getPrayerUsersByDateRange":
            return getPrayerUsersByDateRange(event.identity.username, event.arguments.page, event.arguments.pageSize, event.arguments.startDate, event.arguments.endDate, event.arguments.search);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
