// import { QuestionAnswer, Users } from "../../models";
// import { Questions } from "../../models";
import { QuestionAnswer } from "../../db/models/QuestionAnswer";
import { Users } from "../../db/models/Users";
import { Questions } from "../../db/models/Questionnaire";
import { CreateQuestionnaireReq, GetQuestionsAnswersReq, SaveQuestionnaireAnswerReq, UploadQuestionArgType } from "../models/questionnaire";
import { PutSignedUrlFunction } from "../helper";
import { addCustomLog } from "../helper/addCustomeLog";

export const createQuestionnaire = async (req: CreateQuestionnaireReq[], username?: string) => {
    try {
        if (!req?.length) {
            return {
                message: "Invalid Questions details",
                success: false
            }
        }
        const promises = req.map(async (item: CreateQuestionnaireReq) => {
            if (item.status === "deleted") {
                await Questions.destroy({
                    where: { id: item.id },
                })
                return null;
            } else {
                const [question] = await Questions.upsert({
                    id: item.id,
                    section_id: item.section_id,
                    question_text: item.question_text,
                    question_description: item.question_description,
                    question_type: item.question_type,
                    question_options: item.question_options,
                    is_required: item.is_required,
                    correct_answer: item.correct_answer,
                    order_number: item.order_number,
                    status: item.status,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                })
                return question
            }
        })
        const questionnaire = await Promise.all(promises).then(arr => arr.filter(Boolean));
        console.info("questionnaire", questionnaire);
        return {
            message: "Questionnaire is updated successfully",
            success: true,
            data: questionnaire
        };
    } catch (error) {
        console.error("createQuestionnaire error", error);
        const customLogData = {
            service_type: "questionnaire",
            type: "create_questionnaire_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Questionnaire is not created. please try again",
            success: false
        }
    }
}
export const getQuestionnaire = async (req: GetQuestionsAnswersReq, username: string) => {
    try {
        const userData = await Users.findOne({
            where: { username: username },
        });
        const user = userData?.toJSON()
        console.info("getQuestionnaire req", req);
        const { section_id } = req;
        if (!section_id?.trim()) {
            return {
                message: "Invalid Section id",
                success: false
            }
        }
        const questionnaire = await Questions.findAll(
            {
                include: [
                    {
                        model: QuestionAnswer,
                        as: 'answers',
                        where: { user_id: user?.toJSON()?.id },
                        required: false,
                    }
                ],
                where: { section_id },
                order: [
                    ['order_number', 'ASC']
                ],
                raw: false,
            }
        );
        console.info("Questionnairequestionnaire", JSON.stringify(questionnaire));
        return {
            message: "Questionnaire is fetched successfully",
            success: true,
            data: questionnaire
        };
    } catch (error) {
        console.error("getQuestionnaire error", error);
        const customLogData = {
            service_type: "questionnaire",
            type: "get_questionnaire_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Questionnaire is not fetched. please try again",
            success: false
        }
    }
}
export const saveQuestionnaireAnswer = async (req: SaveQuestionnaireAnswerReq, username: string) => {
    try {
        const { question_id, answer, user_id } = req;
        if (!question_id?.trim()) {
            return {
                message: "Invalid Question id",
                success: false
            }
        }
        const questionAnswer = await QuestionAnswer.findOne({
            where: { question_id, user_id },
            raw: true,
        });
        if (questionAnswer) {
            const updateQuestionAnswer = await QuestionAnswer.update({
                answer: answer,
                updatedAt: new Date(),
            }, {
                where: { question_id, user_id },
                returning: true,
            });
            console.info("updateQuestionAnswer", updateQuestionAnswer);
            return {
                message: "Question answer is updated successfully",
                success: true,
                data: updateQuestionAnswer[1][0]
            };
        }
        const saveAwsQuestionnaireAnswer = await QuestionAnswer.create({
            question_id: question_id,
            answer: answer,
            user_id: user_id,
            createdAt: new Date(),
            updatedAt: new Date(),
        })
        return {
            message: "Question answer is saved successfully",
            success: true,
            data: saveAwsQuestionnaireAnswer
        };
    } catch (error) {
        console.error("saveQuestionnaireAnswer error", error);
        const customLogData = {
            service_type: "questionnaire",
            type: "save_questionnaire_answer_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Question answer is not saved. please try again",
            success: false
        }
    }
}

export const uploadQuestionDocumentSignURL = async (req: UploadQuestionArgType, username: string) => {
    try {
        const { file_type, content_type, question_id, hash } = req;
        if (!file_type?.trim() || !content_type?.trim() || !question_id?.trim()) {
            return {
                message: "Invalid file type or content type or question id",
                success: false
            }
        }
        const params = {
            Bucket: process.env.FISLL_ASSETS_BUCKET!,
            Key: `course-question-answers/${question_id}-${Date.now()}.${file_type}`,
            Expires: 3600,
            ContentType: content_type,
            ContentMD5: hash,
        };
        const signUrl = await PutSignedUrlFunction(params)
        return {
            message: "Document sign URL is generated successfully",
            success: true,
            data: signUrl
        };
    } catch (error) {
        console.error("uploadQuestionDocumentSignURL error", error);
        const customLogData = {
            service_type: "questionnaire",
            type: "upload_question_document_sign_url_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Document sign URL is not generated. please try again",
            success: false
        }
    }
}
