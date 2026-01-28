import { CognitoIdentity } from "../models/common";
import { getUserMatrix, addUserMatrix, getUserMatrixFromAmplitude, getUserMatrixByUserId, getUserProfileData, getDashbboardAPI, getEventList, getRealTimeUser, getActiveEventList, getSearchUser, getCurrentActiveUser, getAllSession } from "./userMatrixManagementAPI";
import { SubmitSessionRequest } from "../models/usermatrix";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        page: string;
        pageSize: string;
        search: string;
        submitSessionRequest: SubmitSessionRequest;
        start: string;
        end: string;
        userId: string;
        event_type: string;
        m: string;
        timeHistogramConfigBinTimeUnit: string
    };
    source?: string;
    identity: CognitoIdentity
};
exports.handler = async (event: AppSyncEvent) => {
    console.info("eventeventevent", event);
    if (event?.source === 'aws.events') {
        console.info('UserMatrixLambda Warmed up!');
        return 'UserMatrix Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "getUserMatrix":
            return getUserMatrix(event.identity.username, event.arguments.page, event.arguments.pageSize, event.arguments.search);
        case "addUserMatrix":
            return addUserMatrix(event.arguments.submitSessionRequest, event.identity.username);
        case "getUserMatrixFromAmplitude":
            return getUserMatrixFromAmplitude(event.arguments.start, event.arguments.end, event.identity.username);
        case "getUserMatrixByUserId":
            return getUserMatrixByUserId(event.arguments.userId, event.arguments.start, event.arguments.end, event.identity.username);
        case "getUserEvent":
            return getUserProfileData(event.arguments.userId, event.identity.username);
        case "getDashbboardAPI":
            return getDashbboardAPI(event.identity.username);
        case "getEventList":
            return getEventList(event.identity.username);
        case "getRealTimeUser":
            return getRealTimeUser(event.identity.username);
        case "getActiveEventList":
            return getActiveEventList(event.identity.username, event.arguments.start, event.arguments.end, event.arguments.event_type, event.arguments.m);
        case "getSearchUser":
            return getSearchUser(event.arguments.userId, event.identity.username);
        case "getCurrentActiveUser":
            return getCurrentActiveUser(event.identity.username, event.arguments.start, event.arguments.end);
        case "getAllSession":
            return getAllSession(event.identity.username, event.arguments.start, event.arguments.end, event.arguments.timeHistogramConfigBinTimeUnit);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
}
