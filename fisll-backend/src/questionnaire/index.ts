
import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CognitoIdentity } from "../models/common";
import { CreateQuestionnaireReq, GetQuestionsAnswersReq, SaveQuestionnaireAnswerReq, UploadQuestionArgType } from "../models/questionnaire";
import { createQuestionnaire, getQuestionnaire, saveQuestionnaireAnswer, uploadQuestionDocumentSignURL } from "./questionnaireApis";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        createQuestionnaireReq: CreateQuestionnaireReq[];
        getQuestionnaireReq: GetQuestionsAnswersReq;
        saveQuestionnaireAnswerReq: SaveQuestionnaireAnswerReq;
        uploadQuestionDocumentSignURLArgs: UploadQuestionArgType
    };
    identity: CognitoIdentity;
    source?: string;
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === "aws.events") {
        return "Questionnaire Lambda Warmed up!";
    }
    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createQuestionnaire":
            return createQuestionnaire(event.arguments.createQuestionnaireReq, event.identity.username);
        case "getQuestionnaire":
            return getQuestionnaire(event.arguments.getQuestionnaireReq, event.identity.username);
        case "saveQuestionnaireAnswer":
            return saveQuestionnaireAnswer(event.arguments.saveQuestionnaireAnswerReq, event.identity.username);
        case "uploadQuestionDocumentSignURL":
            return uploadQuestionDocumentSignURL(event.arguments.uploadQuestionDocumentSignURLArgs, event.identity.username);
        default:
            return `Unable to process request for fald: ${event.info.fieldName}`;
    }
};
