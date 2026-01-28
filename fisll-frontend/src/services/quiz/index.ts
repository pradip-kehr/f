import { useQuery } from "@tanstack/react-query";
import { GetQuestionRequest, Question, } from "./type";
import { apiClient } from "@/util";
import { getQuestionnaire } from "@/graphql/queries";
import { COURSE_CONTENT_TYPES } from "../course/types";

export const GetQuestionnaireService = ({ section_id, type }: GetQuestionRequest) => useQuery({
    queryKey: ["useGetQuestionnaire", { section_id }],
    queryFn: async () => {
        const getQuestionnaireReq = {
            section_id,
        }
        const res = await apiClient.graphql({
            query: getQuestionnaire,
            variables: {
                getQuestionnaireReq
            }
        }) as { data: { getQuestionnaire: { data: Question[]; message: string, success: boolean } } };
        if (res?.data?.getQuestionnaire?.data) {
            return res?.data?.getQuestionnaire;
        }
        return {
            data: [] as Question[],
            message: "Questionnaire fetch failed",
            success: false,
            total: 0
        };
    },
    enabled: !!section_id && [COURSE_CONTENT_TYPES.quiz.value, COURSE_CONTENT_TYPES.survey.value, COURSE_CONTENT_TYPES.activity.value].includes(type || ""),
})

