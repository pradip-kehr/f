import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { getReelReportRequest } from "../models/reels";
import { createReelReport, getReelReport } from "./reelManagementAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        createReelReportReq: { reel_id: string, user_id: string, reason: number }
        getReelReportRequest: getReelReportRequest
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('ReelsReportLambda Warmed up!');
        return 'ReelsReportLambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        // Report Operations
        case "createReelReport":
            return createReelReport(event.arguments.createReelReportReq, event?.identity.username);
        case "getReelReport":
            return getReelReport(event?.arguments?.getReelReportRequest, event.identity.username);
            
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
