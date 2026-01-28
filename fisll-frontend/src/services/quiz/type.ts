import { COURSE_CONTENT_TYPES, } from "../course/types";

// Define types
export type QuestionOption = {
    key: string;
    value: string;
};

export type QuestionStatus = 'active' | 'inactive';

export type QuestionType = 'radio' | 'checkbox' | 'text';

export interface Question {
    id?: string;
    question_text: string;
    correct_answer: string;
    question_options: QuestionOption[];
    question_description?: string;
    is_required?: boolean;
    question_type: QuestionType;
    order_number: number;
    status: QuestionStatus;
    expanded?: boolean;
}

export interface QuizQuestionnaireProps {
    questions: Question[];
    setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
    questionLoader: boolean,
    type?: string,
    disabled?: boolean,
}
export interface GetQuestionRequest {
    section_id: string;
    type?: keyof typeof COURSE_CONTENT_TYPES
    enabled?: boolean
}
export type SectionData = {
    id?: string
    module_id: string
    title: string
    description: string
    type: string
    source: string
    order: number
    questions?: Question[]
    status: string
    task_type?:string;
    task_interval?:number;
    task_count?:number;
    referral_count?:number;
    auto_approve_task?:boolean;
}

export type SectionDataSubmit = {
    id?: string
    module_id: string
    title: string
    description: string
    type: string
    source: string
    order: number
    questions: QuestionSubmit[]
    duration: string
    status: string
}
export interface QuestionSubmit {
    id: string;
    question_text: string;
    correct_answer: string;
    question_options: string;
    question_description: string;
    is_required: boolean;
    question_type: QuestionType;
    order_number: number;
    status: QuestionStatus;
    expanded: boolean;
}


