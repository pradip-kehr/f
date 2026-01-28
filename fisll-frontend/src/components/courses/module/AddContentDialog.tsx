import type React from "react"
import { useEffect, useState } from "react"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Button,
    Box,
    Grid,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Typography,
    IconButton,
    Card,
    CardContent,
    CircularProgress,
} from "@mui/material"
import { Controller, useForm } from "react-hook-form"
import { capitalize } from "@thirteen-13/string-utility"

import QuizQuestionnaire from "./QuizQuestionnaire"
import { GetQuestionnaireService } from "@/services/quiz"
import { Question, QuestionOption, SectionData } from "@/services/quiz/type"
import { useCreateSection, useGenerateCourseUploadUrl, useUpdateSection, } from "@/services/course"
import { COURSE_CONTENT_TYPES, COURSE_STATUS, ModuleSectionDataType, TASK_TYPES } from "@/services/course/types"

import VideoPicker from "@/components/common/video/video-picker"
import TaskFields from "./task-fields"
import { getAcceptedFileTypes, STATUS } from "@/util"
import { UploadingSection } from "../details"
import { useParams } from "react-router"

import Close from "@mui/icons-material/Close";
import QuizIcon from "@mui/icons-material/Quiz";
import PollIcon from "@mui/icons-material/Poll";
import LinkIcon from "@mui/icons-material/Link";
import ImageIcon from "@mui/icons-material/Image";
import GroupsIcon from "@mui/icons-material/Groups";
import AssignmentIcon from "@mui/icons-material/Assignment";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import HeadphonesIcon from "@mui/icons-material/Headphones";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import FormatColorTextIcon from "@mui/icons-material/FormatColorText";
import { getTypeIcon } from "@/components/common/getTypeIcon"

const contentTypes = [
    { type: COURSE_CONTENT_TYPES.video.value, label: COURSE_CONTENT_TYPES.video.label, icon: <PlayCircleIcon />, color: COURSE_CONTENT_TYPES.video.color },
    { type: COURSE_CONTENT_TYPES.audio.value, label: COURSE_CONTENT_TYPES.audio.label, icon: <HeadphonesIcon />, color: COURSE_CONTENT_TYPES.audio.color },
    { type: COURSE_CONTENT_TYPES.image.value, label: COURSE_CONTENT_TYPES.image.label, icon: <ImageIcon />, color: COURSE_CONTENT_TYPES.image.color },
    { type: COURSE_CONTENT_TYPES.pdf.value, label: COURSE_CONTENT_TYPES.pdf.label, icon: <PictureAsPdfIcon />, color: COURSE_CONTENT_TYPES.pdf.color },
    { type: COURSE_CONTENT_TYPES.text.value, label: COURSE_CONTENT_TYPES.text.label, icon: <FormatColorTextIcon />, color: COURSE_CONTENT_TYPES.text.color },
    { type: COURSE_CONTENT_TYPES.quiz.value, label: COURSE_CONTENT_TYPES.quiz.label, icon: <QuizIcon />, color: COURSE_CONTENT_TYPES.quiz.color },
    { type: COURSE_CONTENT_TYPES.survey.value, label: COURSE_CONTENT_TYPES.survey.label, icon: <PollIcon />, color: COURSE_CONTENT_TYPES.survey.color },
    { type: COURSE_CONTENT_TYPES.task.value, label: COURSE_CONTENT_TYPES.task.label, icon: <AssignmentIcon />, color: COURSE_CONTENT_TYPES.task.color },
    { type: COURSE_CONTENT_TYPES.meeting.value, label: COURSE_CONTENT_TYPES.meeting.label, icon: <GroupsIcon />, color: COURSE_CONTENT_TYPES.meeting.color },
    { type: COURSE_CONTENT_TYPES.activity.value, label: COURSE_CONTENT_TYPES.activity.label, icon: <GroupsIcon />, color: COURSE_CONTENT_TYPES.activity.color },

];
interface AddContentDialogProps {
    open: boolean
    onClose: () => void
    module_id: string
    selectedContent: ModuleSectionDataType | null
    addCourseSections: (data: UploadingSection) => void
}
const defaultFormData: SectionData = {
    title: "",
    description: "",
    module_id: "",
    type: "video" as keyof typeof COURSE_CONTENT_TYPES,
    source: "",
    order: 0,
    questions: [],
    status: STATUS.draft.value,
    task_type: TASK_TYPES.single_time.value,
    task_interval: 1,
    task_count: 1,
    referral_count: 1,
    auto_approve_task: true,
}
type OptionalQuestionType = (Omit<Question, "question_options"> & { question_options?: string })[];

export const AddContentDialog: React.FC<AddContentDialogProps> = ({ addCourseSections, open, onClose, module_id, selectedContent }) => {
    const { data: questionnaireData, isFetching: questionLoader } = GetQuestionnaireService({ section_id: selectedContent?.id || "", type: selectedContent?.type as keyof typeof COURSE_CONTENT_TYPES });
    const { id: course_id } = useParams<{ id: string }>();
    const { mutate: createSection, isPending: createSectionLoader } = useCreateSection({
        onSuccess: () => {
            handleClose();
        }, course_id: course_id || ""
    });
    const { mutate: updateSection, isPending: updateSectionLoader } = useUpdateSection({
        onSuccess: () => {
            handleClose();
        }, course_id: course_id || ""
    });
    function parseOptions(options: string | any): QuestionOption[] {
        if (Array.isArray(options)) {
            return options;
        }
        try {
            return JSON.parse(options.replace(/'/g, '"'));
        } catch (error) {
            console.log(error);
            console.error('Failed to parse question options:', options);
            return [];
        }
    }

    const [questions, setQuestions] = useState<Question[]>([]);
    const [selectedFile, setSelectedFile] = useState<{ file?: File, hash?: string }>();
    const { data: uploadFileSignUrl, mutateAsync: generateSignUrlTouploadCourse, isPending: generateSignUrlLoader } = useGenerateCourseUploadUrl(({ file_path,  }) => {
        if (file_path) {
            setValue("source", file_path || "");
            clearErrors("source");
        }
        else {
            setValue("source", "");
            setSelectedFile(undefined);
        }
    })

    const {
        reset,
        control,
        handleSubmit: handleSubmitForm,
        setValue,
        watch,
        setError,
        clearErrors,
        formState: { errors, },
    } = useForm<SectionData>({
        defaultValues: { ...defaultFormData, module_id }
    });

    function customStringifyOptions(options: { key: string; value: string }[]) {
        return `[${options
            .map((opt) => `{'key':'${opt.key}','value':'${opt.value}'}`)
            .join(',')}]`;
    }

    const submitData = (data: SectionData) => {
        if (data?.source === "" && ((!selectedContent?.id && ![COURSE_CONTENT_TYPES.activity.value, COURSE_CONTENT_TYPES.quiz.value, COURSE_CONTENT_TYPES.survey.value, COURSE_CONTENT_TYPES.task.value].includes(data?.type)) || (selectedContent?.id && ['text'].includes(data.type)))) {
            setError("source", {
                message: "Please enter content source",
            })
            return;
        }

        let questionsData: OptionalQuestionType = questions?.map(({ expanded, ...rest }) => {
            return {
                ...rest,
                question_options: customStringifyOptions(rest.question_options),
            }
        })

        if (data?.type === COURSE_CONTENT_TYPES.quiz.value) {
            const newQuestions = questionsData?.map((question) => question.id);
            const deletedQuestions = questionnaireData?.data?.map((question) => {
                return {
                    id: question.id || "",
                    status: !newQuestions.includes(`${question.id}`) ? STATUS.deleted.value : question.status,
                }
            })?.filter((question) => question?.status === STATUS.deleted.value);
            if (deletedQuestions && deletedQuestions?.length > 0) {
                // i want to resolve delete question undefine error
                questionsData = [...questionsData, ...(deletedQuestions as OptionalQuestionType || [])];
            }
        }
        const reqData = {
            ...data,
            ...([TASK_TYPES.single_time.value, TASK_TYPES.multi_day.value].includes(`${data?.task_type}`) && data?.type === COURSE_CONTENT_TYPES.task.value ?
                { task_interval: data?.task_interval, task_count: data?.task_count } :
                { task_interval: undefined, task_count: undefined, task_type: undefined }
            ),
            ...([TASK_TYPES.referral.value].includes(`${data?.task_type}`) ?
                { referral_count: data?.referral_count, task_type: TASK_TYPES.referral.value } :
                { referral_count: undefined }
            ),
            module_id: selectedContent?.module_id || module_id,
            questions: questionsData
        }
        if (selectedContent?.id) {
            updateSection(reqData);
        } else if (!selectedContent?.id && [COURSE_CONTENT_TYPES.video.value, COURSE_CONTENT_TYPES.audio.value, COURSE_CONTENT_TYPES.image.value, COURSE_CONTENT_TYPES.pdf.value].includes(data.type)) {
            if (!selectedFile) return;
            addCourseSections({
                ...reqData,
                // status: COURSE_STATUS_VALUES.uploading.value,
                file: selectedFile?.file,
                uploadSectionUrl: uploadFileSignUrl?.signedUrl,
                hash: selectedFile?.hash
            });
            handleClose();
        } else {
            createSection(reqData)
        }
    }

    const handleClose = () => {
        reset({ ...defaultFormData, module_id });
        setSelectedFile(undefined)
        onClose()
    }

    const changeSectionType = (type: string) => {
        if (!selectedContent?.id) {
            setSelectedFile(undefined);
            setValue("type", type);
            clearErrors("type");
            setValue("source", "");
            clearErrors("source");
        }
    }
    console.log(module_id);
    useEffect(() => {
        setValue("module_id", module_id)
    }, [module_id]);

    useEffect(() => {
        if (selectedContent) {
            setValue("id", selectedContent?.id)
            setValue("title", selectedContent?.title)
            setValue("description", selectedContent?.description)
            setValue("order", selectedContent?.order || 0)
            setValue("status", selectedContent?.status)
            setValue("type", selectedContent?.type)
            setValue("task_type", selectedContent?.task_type || TASK_TYPES.single_time.value)
            setValue("task_interval", selectedContent?.task_interval || 1)
            setValue("task_count", selectedContent?.task_count || 1)
            setValue("referral_count", selectedContent?.referral_count || 1)
            setValue("auto_approve_task", selectedContent?.auto_approve_task || false);
            if ([COURSE_CONTENT_TYPES.text.value, COURSE_CONTENT_TYPES.meeting.value].includes(selectedContent?.type)) {
                setValue("source", selectedContent?.source)
            }
        }
    }, [selectedContent, open])

    useEffect(() => {
        const questionsData = questionnaireData?.data?.map((question) => ({
            id: question.id,
            question_text: question.question_text,
            correct_answer: question.correct_answer,
            question_options: parseOptions(question.question_options),
            question_description: question.question_description,
            question_type: question.question_type,
            is_required: question.is_required,
            order_number: question.order_number,
            status: question.status,
            expanded: false
        }));
        if (questionsData?.length) {
            setQuestions(questionsData)
        }
    }, [questionnaireData?.data.length])

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    maxHeight: "90vh",
                },
            }}
        >
            <DialogTitle
                sx={{
                    position: "sticky",
                    top: 0,
                    backgroundColor: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    pb: 2,
                    borderBottom: "1px solid",
                    zIndex: 10,
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    {getTypeIcon(watch("type"))}
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {selectedContent?.id ? "Edit Content" : "Add New Content"}
                    </Typography>
                </Box>
                <IconButton onClick={handleClose} sx={{}}>
                    <Close />
                </IconButton>
            </DialogTitle>
            <form onSubmit={handleSubmitForm(submitData)}>
                <DialogContent sx={{ p: 3 }}>
                    <Grid container spacing={3}>
                        {/* Content Type Selection */}
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                Content Type
                            </Typography>
                            <Controller
                                name="type"
                                control={control}
                                render={({ field: { value } }) => (
                                    <Grid container spacing={2} columns={14}>
                                        {contentTypes.map((option) => {
                                            const isSelected = value === option.type;
                                            return (
                                                <Grid size={{ xs: 6, sm: 2 }} key={option.type}>
                                                    <Card
                                                        // onClick={() => onChange(option.type)}
                                                        onClick={() => changeSectionType(option.type)}
                                                        sx={{
                                                            border: "2px solid",
                                                            borderColor: isSelected ? option.color : "divider",
                                                            backgroundColor: isSelected ? `${option.color}10` : "transparent",
                                                            ...(!selectedContent?.id ? {
                                                                cursor: "pointer",
                                                                transition: "all 0.3s ease",
                                                                "&:hover": {
                                                                    borderColor: option.color,
                                                                    backgroundColor: `${option.color}05`,
                                                                },
                                                            } : { cursor: "not-allowed" })
                                                        }}
                                                    >
                                                        <CardContent sx={{ textAlign: "center", py: 2 }}>
                                                            <Box sx={{ color: option.color, mb: 1 }}>{option.icon}</Box>
                                                            <Typography variant="body2" fontWeight={600}>
                                                                {option.label}
                                                            </Typography>
                                                        </CardContent>
                                                    </Card>
                                                </Grid>
                                            );
                                        })}
                                    </Grid>
                                )}
                            />
                        </Grid>

                        {/* Basic Information */}
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="title"
                                control={control}
                                rules={{
                                    required: "Title is required",
                                    maxLength: {
                                        value: 200,
                                        message: "Title must be less than 200 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Title"
                                        placeholder="Enter title..."
                                        error={!!errors.title}
                                        helperText={errors.title?.message}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                            <Controller
                                name="description"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Description"
                                        placeholder="Enter description..."
                                        error={!!errors.description}
                                        helperText={errors.description?.message}
                                        multiline
                                        rows={3}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }} >
                            <Controller
                                name="order"
                                control={control}
                                rules={{
                                    validate: value => !isNaN(parseFloat(`${value}`)) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Order"
                                        type="number"
                                        error={!!errors.order}
                                        helperText={errors.order?.message}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }} >
                            <Controller
                                name="status"
                                control={control}
                                rules={{
                                    required: "Status is required",
                                }}
                                render={({ field }) => (
                                    <FormControl fullWidth>
                                        <InputLabel>Status</InputLabel>
                                        <Select
                                            {...field}
                                            label="Status"
                                            error={!!errors.status}
                                        >
                                            {Object.keys(COURSE_STATUS).map((status) => (
                                                <MenuItem key={status} value={status}>
                                                    {capitalize(status)}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                            />
                        </Grid>
                        {/* Upload Method */}
                        {!selectedContent?.id &&
                            <>
                                {![COURSE_CONTENT_TYPES.activity.value, COURSE_CONTENT_TYPES.quiz.value, COURSE_CONTENT_TYPES.survey.value, COURSE_CONTENT_TYPES.text.value, COURSE_CONTENT_TYPES.task.value, COURSE_CONTENT_TYPES.meeting.value].includes(watch("type")) && (
                                    <Grid size={{ xs: 12 }}>
                                        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                            Content Source
                                        </Typography>
                                        <Typography variant="body2" color="error" sx={{ ml: 2, mb: 2 }}>{errors?.source?.message}</Typography>
                                        <VideoPicker accept_file_types={getAcceptedFileTypes(watch("type") as keyof typeof COURSE_CONTENT_TYPES)} generateVideoUploadUrl={generateSignUrlTouploadCourse} setUploadFile={setSelectedFile} uploadFile={selectedFile} generateSignUrlLoader={generateSignUrlLoader} />
                                    </Grid>
                                )}
                            </>
                        }
                        {watch("type") === COURSE_CONTENT_TYPES.text.value &&
                            <Grid size={{ xs: 12 }}>
                                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                    Content Source
                                </Typography>
                                <Controller
                                    name="source"
                                    control={control}
                                    rules={{
                                        required: "Content source is required",
                                    }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            fullWidth
                                            label="Content"
                                            placeholder="Enter content..."
                                            error={!!errors.source}
                                            helperText={errors.source?.message}
                                            multiline
                                            rows={5}
                                            sx={{ mb: 2 }}
                                        />
                                    )}
                                />
                                {/* <Typography variant="body2" color="error" sx={{ ml: 2, mb: 2 }}>{errors?.source?.message}</Typography> */}
                            </Grid>}
                        {[COURSE_CONTENT_TYPES.survey.value, COURSE_CONTENT_TYPES.quiz.value, COURSE_CONTENT_TYPES.activity.value].includes(watch("type")) &&
                            <Grid size={{ xs: 12 }}>
                                <QuizQuestionnaire type={watch("type")} questions={questions} setQuestions={setQuestions} questionLoader={questionLoader} disabled={selectedContent?.id ? true : false} />
                            </Grid>}
                        {watch("type") === COURSE_CONTENT_TYPES.task.value &&
                            <Grid size={{ xs: 12 }}>
                                <TaskFields setValue={setValue} watch={watch} control={control} errors={errors} />
                            </Grid>}
                        {watch("type") === COURSE_CONTENT_TYPES.meeting.value &&
                            <Grid size={{ xs: 12 }}>
                                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                    Meeting Link
                                </Typography>
                                <Controller
                                    name="source"
                                    control={control}
                                    rules={{
                                        required: "Meeting link is required",
                                    }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            fullWidth
                                            label="Meeting link"
                                            error={!!errors.source}
                                            helperText={errors.source?.message}
                                            sx={{ mb: 2 }}
                                            slotProps={{
                                                input: {
                                                    startAdornment: (
                                                        <Box sx={{ mr: 1, color: COURSE_CONTENT_TYPES?.[watch("type") as keyof typeof COURSE_CONTENT_TYPES]?.color }}>
                                                            <LinkIcon />
                                                        </Box>
                                                    ),
                                                }
                                            }}
                                        />
                                    )}
                                />
                            </Grid>
                        }
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ p: 3, pt: 0, position: "sticky", bottom: 0, backgroundColor: "white" }}>
                    <Button onClick={handleClose} variant="outlined" sx={{ borderRadius: 2 }}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={createSectionLoader || updateSectionLoader}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                        }}
                    >
                        {(createSectionLoader || updateSectionLoader) && <CircularProgress size={15} color='inherit' sx={{ mr: 1 }} />}
                        {selectedContent?.id ? "Update Content" : "Add Content"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}
