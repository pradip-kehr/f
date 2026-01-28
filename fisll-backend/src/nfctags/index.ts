import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { createNfcTag, deleteNfcTag, getNfcTagDetail, getNfcTags, updateNfcTag, validateNfcTag } from "./nfcTagsAPI";
import { getNfcTagsRequest, NFCTagRequest, validateNfcTagRequest } from "./nfcTagsType";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        nfcTagRequest: NFCTagRequest;
        getNfcTagsRequest: getNfcTagsRequest;
        ids: string[];
        id: string;
        validateNfcTagRequest: validateNfcTagRequest
    };
    source?: string;
    identity: CognitoIdentity
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('NfcTags Lambda Warmed up!');
        return 'NfcTags Lambda Warmed up!';
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createNfcTag":
            return createNfcTag(event.arguments.nfcTagRequest, event.identity.username);
        case "updateNfcTag":
            return updateNfcTag(event.arguments.nfcTagRequest, event.identity.username);
        case "deleteNfcTag":
            return deleteNfcTag(event.arguments.ids, event.identity.username);
        case "getNfcTags":
            return getNfcTags(event.arguments.getNfcTagsRequest, event.identity.username);
        case "validateNfcTag":
            return validateNfcTag(event.arguments.validateNfcTagRequest, event.identity.username);
        case "getNfcTagDetail":
            return getNfcTagDetail(event.arguments.id, event.identity.username);
        default:
            return {
                success: false,
                message: `Unknown field, unable to resolve ${event.info.fieldName}`,
            };
    }
}
