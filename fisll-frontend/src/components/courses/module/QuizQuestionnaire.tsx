import React from 'react';
import {
    Accordion, AccordionSummary, AccordionDetails,
    Typography, TextField, Button, Radio,
    RadioGroup, FormControlLabel, IconButton,
    Select, MenuItem, FormControl, InputLabel,
    Switch, Box,
    Chip,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { Question, QuestionType, QuizQuestionnaireProps } from '@/services/quiz/type'
import { getStatusColor } from '@/util';
import QuestionRowSkeleton from './quiz-loader';
import { COURSE_CONTENT_TYPES } from '@/services/course/types';

const QuizQuestionnaire: React.FC<QuizQuestionnaireProps> = ({ questions, setQuestions, questionLoader, type, disabled }) => {

    const addQuestion = () => {
        const newQuestion: Question = {
            id: crypto.randomUUID(),
            question_text: `Question ${questions.length + 1}`,
            correct_answer: 'A',
            is_required: false,
            question_options: [
                { key: 'A', value: 'Option 1' },
                { key: 'B', value: 'Option 2' }
            ],
            question_description: '',
            question_type: 'radio',
            order_number: questions.length + 1,
            status: 'active',
            expanded: true
        };
        setQuestions([...questions, newQuestion]);
    };

    // Delete a question
    const deleteQuestion = (id: string) => {
        const newQuestions = questions.filter(q => q.id !== id)
            .map((q, index) => ({ ...q, order_number: index + 1 }));
        setQuestions(newQuestions);
    };

    // Toggle accordion
    const toggleQuestion = (id: string) => {
        setQuestions(questions.map(q =>
            q.id === id ? { ...q, expanded: !q.expanded } : q
        ));
    };

    // Update question text
    const updateQuestionText = (id: string, text: string) => {
        setQuestions(questions.map(q =>
            q.id === id ? { ...q, question_text: text } : q
        ));
    };

    // Add option to question
    const addOption = (questionId: string) => {
        setQuestions(questions.map(q => {
            if (q.id === questionId) {
                const lastKey = q.question_options.length > 0
                    ? q.question_options[q.question_options.length - 1].key
                    : 'A';
                const newKey = String.fromCharCode(lastKey.charCodeAt(0) + 1);
                return {
                    ...q,
                    question_options: [
                        ...q.question_options,
                        { key: newKey, value: `Option ${newKey}` }
                    ]
                };
            }
            return q;
        }));
    };

    // Delete option from question
    const deleteOption = (questionId: string, optionIndex: number) => {
        setQuestions(questions.map(q => {
            if (q.id === questionId) {
                const newOptions = q.question_options.filter((_, i) => i !== optionIndex);
                // If we deleted the correct answer, reset it to first option or empty
                const deletedOptionKey = q.question_options[optionIndex].key;
                let newCorrectAnswer = q.correct_answer;
                if (newCorrectAnswer === deletedOptionKey) {
                    newCorrectAnswer = newOptions.length > 0 ? newOptions[0].key : '';
                }
                return {
                    ...q,
                    question_options: newOptions,
                    correct_answer: newCorrectAnswer
                };
            }
            return q;
        }));
    };

    // Update option text
    const updateOptionText = (questionId: string, optionIndex: number, text: string) => {
        setQuestions(questions.map(q =>
            q.id === questionId
                ? {
                    ...q,
                    question_options: q.question_options.map((opt, i) =>
                        i === optionIndex ? { ...opt, value: text } : opt
                    )
                }
                : q
        ));
    };

    // Set correct answer
    const setCorrectAnswer = (questionId: string, answerKey: string) => {
        setQuestions(questions.map(q =>
            q.id === questionId ? { ...q, correct_answer: answerKey } : q
        ));
    };

    // Update question description
    const updateQuestionDescription = (id: string, description: string) => {
        setQuestions(questions.map(q =>
            q.id === id ? { ...q, question_description: description } : q
        ));
    };

    // Change question type
    const changeQuestionType = (id: string, type: QuestionType) => {
        setQuestions(questions.map(q =>
            q.id === id ? { ...q, question_type: type } : q
        ));
    };

    // Toggle question status
    const toggleQuestionStatus = (id: string) => {
        setQuestions(questions.map(q =>
            q.id === id ? { ...q, status: q.status === 'active' ? 'inactive' : 'active' } : q
        ));
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
            <Typography variant="h4" gutterBottom>
                Questionnaire Builder
            </Typography>
            {questionLoader && [...new Array(3)].map((_,index)=>{
                return <QuestionRowSkeleton key={index} />
            })}
            {questions?.map((question,index) => (
                <Accordion
                    component="div"
                    key={question?.id||""}
                    expanded={question.expanded}
                    //   onClick={() => toggleQuestion(question?.id||"")} 
                    sx={{
                        mb: 2,
                        border: '1px solid #ccc',
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                        '&:hover': {
                            border: '1px solid #ccc',
                            boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
                        },
                    }}
                >
                    <AccordionSummary component="div" onClick={(e) => { e.stopPropagation(); toggleQuestion(question?.id||"") }} expandIcon={<ExpandMoreIcon />}>
                        <Box sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexGrow: 1,
                            gap: 2
                        }}>
                            <Typography variant="subtitle1" sx={{ minWidth: '40px' }}>
                                {index + 1}.
                                {/* {question.order_number}. */}
                            </Typography>
                            <Typography sx={{ flexGrow: 1 }}>
                                {question.question_text || '(Untitled question)'}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Switch
                                    checked={question.status === 'active'}
                                    disabled={disabled}
                                    onChange={(e) => { e.stopPropagation(); toggleQuestionStatus(question?.id||"") }}
                                    color="success"
                                />
                                <IconButton
                                    onClick={(e) => { e.stopPropagation(); deleteQuestion(question?.id||"") }}
                                    disabled={disabled}
                                    sx={{ color: 'error.main' }}
                                >
                                    <DeleteIcon  />
                                </IconButton>
                            </Box>
                            <Chip
                                label={question.status}
                                size="small"
                                sx={{
                                    backgroundColor: getStatusColor(question.status).color,
                                    textTransform: "capitalize",
                                    color: "white",
                                    mr: 2
                                }}
                            />
                        </Box>
                    </AccordionSummary>

                    <AccordionDetails>
                        <Box sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            mb: 2
                        }}>
                        </Box>

                        <TextField
                            fullWidth
                            label="Question Text"
                            value={question.question_text}
                            onChange={(e) => { e.stopPropagation(); updateQuestionText(question?.id||"", e.target.value) }}
                            margin="normal"
                        />

                        <TextField
                            fullWidth
                            label="Question Description"
                            value={question.question_description}
                            onChange={(e) => { e.stopPropagation(); updateQuestionDescription(question?.id||"", e.target.value) }}
                            margin="normal"
                            multiline
                            rows={2}
                        />

                        <FormControl fullWidth margin="normal">
                            <InputLabel>Question Type</InputLabel>
                            <Select
                                disabled={disabled || (type !== COURSE_CONTENT_TYPES.activity.value)}
                                value={question.question_type}
                                label="Question Type"
                                onChange={(e) => changeQuestionType(question?.id||"", e.target.value as QuestionType)}
                            >
                                <MenuItem value="radio">Single Choice (Radio)</MenuItem>
                                <MenuItem value="checkbox">Multiple Choice (Checkbox)</MenuItem>
                                <MenuItem value="text">Text Answer</MenuItem>
                            </Select>
                        </FormControl>

                        {question.question_type !== 'text' && (
                            <>
                                <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>
                                    Answer Options
                                </Typography>

                                <RadioGroup
                                    value={question.correct_answer}
                                    // disabled={disabled} // RadioGroup doesn't have a disabled prop, disable individual radios
                                    onChange={(e) => { e.stopPropagation(); setCorrectAnswer(question?.id||"", e.target.value) }}
                                >
                                    {question.question_options.map((option, index) => (
                                        <Box
                                            key={`${question?.id||""}-${option.key}`}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                mb: 1,
                                                p: 1,
                                                backgroundColor: question.correct_answer === option.key
                                                    ? 'rgba(76, 175, 80, 0.1)'
                                                    : 'transparent',
                                                borderRadius: 1
                                            }}
                                        >
                                            <FormControlLabel
                                                value={option.key}
                                                control={<Radio disabled={disabled} />}
                                                label={
                                                    <TextField
                                                        value={option.value}
                                                        onChange={(e) => { e.stopPropagation(); updateOptionText(question?.id||"", index, e.target.value) }}
                                                        disabled={disabled}
                                                        size="small"
                                                        fullWidth
                                                    />
                                                }
                                                sx={{ flexGrow: 1, mr: 0 }}
                                            />
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    minWidth: '24px',
                                                    textAlign: 'center',
                                                    fontWeight: 'bold'
                                                }}
                                            >
                                                {option.key}
                                            </Typography>
                                            <IconButton
                                                onClick={(e) => { e.stopPropagation(); deleteOption(question?.id||"", index) }}
                                                color="error"
                                                disabled={disabled}
                                                size="small"
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Box>
                                    ))}
                                </RadioGroup>

                                <Button
                                    startIcon={<AddIcon />}
                                    onClick={(e) => { e.stopPropagation(); addOption(question?.id||"") }}
                                    sx={{ mt: 1 }}
                                    disabled={disabled || question.question_options.length >= 26} // A-Z
                                >
                                    Add Option
                                </Button>
                            </>
                        )}
                    </AccordionDetails>
                </Accordion>
            ))}
            {/* <pre>{JSON.stringify(questions, null, 2)}</pre> */}
            <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={(e) => { e.stopPropagation(); addQuestion() }}
                disabled={disabled}
                sx={{ mt: 2 }}
            >
                Add Question
            </Button>
        </div>
    );
};

export default QuizQuestionnaire;
