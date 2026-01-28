import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { uploadCourseTaskFromUserRequest, getSectionTasksRequest } from "./starterType";
import { checkStarterProgram, generateCourseTaskDocumentSignedUrl, generateReferralEvidenceDocumentSignedUrl, getReferralEvidence, getSectionTasks } from "./startprogramsAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        courseTaskSignedURL: uploadCourseTaskFromUserRequest
        getSectionTasksReq: getSectionTasksRequest
        getReferralEvidenceReq: getSectionTasksRequest
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('StarterProgramsReadLambda Warmed up!');
        return 'Starter Programs Read Lambda Warmed up!';
    }
    const username = event?.identity?.username;
    const sequalize = await getSequelize();
    initDb(sequalize);

    switch (event.info.fieldName) {
        case "checkStarterProgram":
            return await checkStarterProgram(username);
        case "generateCourseTaskDocumentSignedUrl":
            return await generateCourseTaskDocumentSignedUrl(event.arguments.courseTaskSignedURL, username);
        case "getSectionTasks":
            return await getSectionTasks(event.arguments.getSectionTasksReq, username);
        case "generateReferralEvidenceDocumentSigned":
            return await generateReferralEvidenceDocumentSignedUrl(event.arguments.courseTaskSignedURL, username);
        case "getReferralEvidences":
            return await getReferralEvidence(event.arguments.getReferralEvidenceReq, username);
        default:
            return `Unknown field: ${event.info.fieldName}`;
    }
}
