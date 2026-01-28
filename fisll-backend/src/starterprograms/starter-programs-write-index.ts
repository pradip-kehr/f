import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { checkAdminAuthorization } from "../helper";
import { CognitoIdentity } from "../models/common";
import { submitCourseTaskRequest, submitReferralEvidenceRequest } from "./starterType";
import { submitCourseTaskFromUser, submitReferralEvidence } from "./startprogramsAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        submitCourseTaskFromUserReq: submitCourseTaskRequest
        submitReferralEvidenceReq: submitReferralEvidenceRequest
    };
    identity: CognitoIdentity,
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('StarterProgramsWriteLambda Warmed up!');
        return 'Starter Programs Write Lambda Warmed up!';
    }
    const username = event?.identity?.username;
    const sequalize = await getSequelize();
    initDb(sequalize);

    switch (event.info.fieldName) {
        case "submitCourseTaskFromUser":
            return await submitCourseTaskFromUser(event.arguments.submitCourseTaskFromUserReq, username);
        case "submitReferralEvidences":
            return await submitReferralEvidence(event.arguments.submitReferralEvidenceReq, username);
        default:
            return `Unknown field: ${event.info.fieldName}`;
    }
}
