
export type CreateQuestionnaireReq = {
    id?: string;
    section_id: string;
    question_text: string;
    question_description: string;
    question_type: string;
    question_options: string;
    is_required: boolean;
    correct_answer: string;
    status: string;
    order_number: number;
}
export type GetQuestionsAnswersReq = {
    section_id: string;
}
export type SaveQuestionnaireAnswerReq = {    
    question_id: string;
    answer: string;    
    user_id: string;
}
export type UploadQuestionArgType = {
    file_type: string;
    content_type: string;
    question_id: string;
    hash: string;
}


