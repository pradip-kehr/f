import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { createJournal, deleteJournal, getJournals, updateJournal, uploadJournalMedia } from "./groupAPI";
import { createJournalReq, getJournalsRequest } from "./groupsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        journal_id: string
        createJournalRequest: createJournalReq
        getJournalsRequest: getJournalsRequest
        uploadJournalMediaReq: { file_type: string, hash: string }
    };
    source?: string;
    identity: CognitoIdentity
};
export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.log('Group Journal Lambda Warmed up!');
        return 'Group Journal Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createJournal":
            return createJournal(event.arguments.createJournalRequest, event.identity.username);
        case "uploadJournalMedia":
            return uploadJournalMedia(event.arguments.uploadJournalMediaReq, event.identity.username);
        case "getJournals":
            return getJournals(event.arguments.getJournalsRequest, event.identity.username);
        case "deleteJournal":
            return deleteJournal(event.arguments.journal_id, event.identity.username);
        case "updateJournal":
            return updateJournal(event.arguments.createJournalRequest, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
