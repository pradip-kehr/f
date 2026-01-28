import { Dispatch, SetStateAction, useEffect, useState } from "react"
import {
    TextField,
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    IconButton,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    useTheme,
    alpha,
    Avatar,
    InputAdornment,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    ListItemButton,
    Collapse,
    Paper,
    Divider,
    Button,
    CircularProgress,
    capitalize,
    Chip,
    Alert,
} from "@mui/material"
import { STATUS } from "@/util"
import { Controller, useForm } from "react-hook-form"
import useDebounce from "@/hooks/useDebounce"

import { useGetCourseList } from "@/services/course"
import { getSearchHashTags } from "@/services/hashtags"
import { CourseDataType } from "@/services/course/types"
import { ChallengeType } from "@/services/challenges/type"
import { useCreateChallenge, useUpdateChallenge } from "@/services/challenges"

import TagInput, { OptionType } from "@/components/common/TagInput"
import { CourseCardSkeleton } from "@/components/courses/course-management"

import Close from "@mui/icons-material/Close";
import StarIcon from "@mui/icons-material/Star";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

interface ChallengeFormData {
    title: string
    description: string
    instructions: string
    category: string
    xp: number
    status: string
    course_id: string
    tags: string[]
    auto_approve: boolean
}

const defaultFormData: ChallengeFormData = {
    title: "",
    description: "",
    category: "",
    xp: 0,
    course_id: "",
    status: STATUS.draft.value,
    instructions: "",
    tags: [],
    auto_approve: true
}

type Props = {
    onClose: () => void;
    nextStep: () => void;
    challengeData?: ChallengeType;
    setChallangeData: Dispatch<SetStateAction<ChallengeType | undefined>>;
}

const ChallangeDetail = ({ onClose, nextStep, setChallangeData, challengeData }: Props) => {
    const theme = useTheme();
    const [selectedCourse, setSelectedCourse] = useState<Partial<CourseDataType>>();
    const {
        reset,
        getValues,
        control,
        handleSubmit: handleSubmitForm,
        setValue,
        watch,
        setError,
        clearErrors,
        formState: { errors, },
    } = useForm<ChallengeFormData>({
        defaultValues: { ...defaultFormData }
    });
    const [pageSize] = useState(10);
    const [page, setPage] = useState(1);
    const [courseSearchQuery, setCourseSearchQuery] = useState("")
    const [courseSearchOpen, setCourseSearchOpen] = useState(false)
    const debouncedSearch = useDebounce(courseSearchQuery, 500, () => {
        setCourses([]);
        setPage(1);
    });
    const [courses, setCourses] = useState<CourseDataType[]>([]);

    const { data: courseData, isPending } = useGetCourseList({ page, limit: pageSize, search: debouncedSearch, category: "", status: "" });
    const { mutate: createChallengeHandler, isPending: createChallengeLoader } = useCreateChallenge((challangeData) => {
        setChallangeData(challangeData);
        setCourseSearchQuery("")
        setCourseSearchOpen(false)
        nextStep();
        reset(defaultFormData);
    });
    const { mutate: updateChallengeHandler, isPending: updateChallengeLoader } = useUpdateChallenge(() => {
        setCourseSearchQuery("")
        setCourseSearchOpen(false)
        nextStep();
        reset(defaultFormData);
        onClose?.();
    });

    // Handlers
    const stringifiedCourses = JSON.stringify(courses);
    const stringifiedCourseData = JSON.stringify(courseData?.data);

    const handleSubmit = (data: ChallengeFormData) => {
        if (data.tags?.length <= 0) {
            setError("tags", { message: "Please add atleast one tag" });
            return;
        }
        if (challengeData?.id) {
            updateChallengeHandler({ ...data, tags: data?.tags.join(","), id: challengeData?.id,});
        } else {
            createChallengeHandler({ ...data, tags: data?.tags.join(",") });
        }
    }

    const handleCourseSelect = (course: CourseDataType) => {
        setSelectedCourse(course);
        setValue("course_id", course.id);
        setCourseSearchOpen(false)
        setCourseSearchQuery("")
    }

    const handleRemoveCourse = () => {
        setSelectedCourse(undefined);
        setValue("course_id", "");
    }
    const loadMore = () => {
        setPage((prev) => prev + 1);
    }

    const fetchTagsFromAPI = (input: string): Promise<OptionType[]> => {
        return getSearchHashTags(input).then((tags) => {
            // removes the hashtag symbol if user typed it
            if (input.startsWith("#")) {
                input = input.slice(1);
            }

            return tags.map((tag) => {
                const tagWithoutHashtag = tag.tag_name;
                return { value: tagWithoutHashtag.replace("#", ""), label: tag.tag_name }
            });
        });
    };

    const createTagOnServer = (label: string): OptionType => {
        // In a real app, you might want to save the new tag to the server
        // and get a real ID. For now, we'll just create it locally.
        return { value: label, label: `#${label}` };
    };

    useEffect(() => {
        setCourses(prev => {
            const reponse = courseData?.data || [];
            return [...prev, ...(reponse || [])];

        });
    }, [stringifiedCourseData, courseData?.data]);

    useEffect(() => {
        if (!getValues("course_id") && challengeData?.course) {
            setSelectedCourse({
                ...challengeData?.course,
            });
        };
     
    }, [stringifiedCourses, challengeData?.course_id]);

    useEffect(() => {
        if (!challengeData) return;
        setValue("course_id", challengeData?.course_id || "");
        setValue("title", challengeData?.title);
        setValue("description", challengeData?.description);
        setValue("instructions", challengeData?.instructions || "");
        setValue("xp", challengeData?.xp || 0);
        setValue("auto_approve", challengeData?.auto_approve ?? true);
        setValue("status", challengeData?.status);
        setValue("tags", challengeData?.tags?.split(",") || []);
     
    }, [JSON.stringify(challengeData)]);

    return (
        <>
            <form onSubmit={handleSubmitForm(handleSubmit)}>
                <Box sx={{ mt: 3 }}>
                    <Grid container spacing={3}>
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
                                        placeholder="Enter an engaging challenge title"
                                        error={!!errors.title}
                                        helperText={errors.title?.message}
                                        sx={{ mb: 0 }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="description"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        multiline
                                        rows={4}
                                        label="Description"
                                        placeholder="Describe what participants will do and learn"
                                        error={!!errors.description}
                                        helperText={errors.description?.message}
                                        sx={{ mb: 0 }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="instructions"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        multiline
                                        rows={4}
                                        label="Instructions"
                                        placeholder="Provide instructions for participants"
                                        error={!!errors.instructions}
                                        helperText={errors.instructions?.message}
                                        sx={{ mb: 0 }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="tags"
                                control={control}
                                render={({ field }) => (
                                    <TagInput
                                        label="Tags"
                                        value={(field.value || []).map(tag => ({ label: tag, value: tag }))}
                                        onChange={(newOptions: OptionType[]) => {
                                            const newValues = newOptions.map(option => option.value);
                                            if (newValues.length > 1) {
                                                setError("tags", { message: "Only one tag is allowed" });
                                            } else {
                                                clearErrors("tags");
                                            }
                                            field.onChange(newValues.slice(0, 1));
                                        }}
                                        fetchOptions={fetchTagsFromAPI}
                                        onCreate={createTagOnServer}
                                        error={!!errors.tags}
                                        helperText={errors.tags?.message || "Enter a Tag. Press Enter to add it as a tag."}
                                        allowCreate={field.value?.length < 1}
                                        placeholder="Search or create a tag..."
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="xp"
                                control={control}
                                rules={{
                                    validate: value => !isNaN(parseFloat(`${value || 0}`)) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type="number"
                                        label="XP Reward"
                                        error={!!errors.xp}
                                        helperText={errors.xp?.message}
                                        sx={{ mb: 0 }}
                                        slotProps={{
                                            input: {
                                                startAdornment: <StarIcon sx={{ color: "#f59e0b", mr: 1 }} />,
                                            },
                                        }}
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
                                            {[STATUS.draft.value, STATUS.active.value].map((status) => (
                                                <MenuItem key={status} value={status}>
                                                    {capitalize(status)}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Card
                                sx={{
                                    border: "2px solid",
                                    borderColor: watch("auto_approve") ? "#10b981" : "#f59e0b",
                                    backgroundColor: watch("auto_approve") ? "#10b98110" : "#f59e0b10",
                                    transition: "all 0.3s ease",
                                    cursor: "pointer",
                                    "&:hover": {
                                        transform: "translateY(-2px)",
                                        boxShadow: "0 8px 25px rgba(0,0,0,0.15)",
                                    },
                                }}
                                onClick={() => setValue("auto_approve", !watch("auto_approve"))}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                            <Box
                                                sx={{
                                                    width: 48,
                                                    height: 48,
                                                    borderRadius: "50%",
                                                    background: watch("auto_approve")
                                                        ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                                                        : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    color: "white",
                                                    fontSize: 24,
                                                    transition: "all 0.3s ease",
                                                }}
                                            >
                                                {watch("auto_approve") ? "✓" : "⏳"}
                                            </Box>
                                            <Box>
                                                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                                                    {watch("auto_approve") ? "Auto-Approve Enabled" : "Manual Review Required"}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {watch("auto_approve")
                                                        ? "Video submissions will be automatically approved"
                                                        : "Video submissions require manual review and approval"}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        <Box
                                            sx={{
                                                width: 60,
                                                height: 32,
                                                borderRadius: 16,
                                                backgroundColor: watch("auto_approve") ? "#10b981" : "#e5e7eb",
                                                position: "relative",
                                                transition: "all 0.3s ease",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    width: 28,
                                                    height: 28,
                                                    borderRadius: "50%",
                                                    backgroundColor: "white",
                                                    position: "absolute",
                                                    top: 2,

                                                    left: watch('auto_approve') ? 30 : 2,
                                                    transition: "all 0.3s ease",
                                                    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                                }}
                                            />
                                        </Box>
                                    </Box>

                                    <Alert
                                        severity={watch('auto_approve') ? "success" : "warning"}
                                        sx={{
                                            background: watch('auto_approve')
                                                ? "linear-gradient(135deg, #10b98115 0%, #10b98125 100%)"
                                                : "linear-gradient(135deg, #f59e0b15 0%, #f59e0b25 100%)",
                                            border: `1px solid ${watch('auto_approve') ? "#10b981" : "#f59e0b"}`,
                                            borderRadius: 2,
                                            "& .MuiAlert-icon": {
                                                color: watch('auto_approve') ? "#10b981" : "#f59e0b",
                                            },
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                                            {watch('auto_approve') ? "🚀 Instant Approval" : "👀 Quality Control"}
                                        </Typography>
                                        <Typography variant="body2">
                                            {watch('auto_approve')
                                                ? "User video will be instantly approved upon upload, allowing immediate task completion and reward distribution."
                                                : "All user video will be queued for manual review. Admins must approve each video."}
                                        </Typography>
                                    </Alert>

                                    <Box sx={{ mt: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
                                        <Chip
                                            label={watch('auto_approve') ? "Fast Processing" : "Quality Assurance"}
                                            size="small"
                                            sx={{
                                                backgroundColor: watch('auto_approve') ? "#10b98120" : "#f59e0b20",
                                                color: watch('auto_approve') ? "#10b981" : "#f59e0b",
                                                fontWeight: 600,
                                            }}
                                        />
                                        <Chip
                                            label={watch('auto_approve') ? "No Admin Work" : "Admin Control"}
                                            size="small"
                                            sx={{
                                                backgroundColor: watch('auto_approve') ? "#10b98120" : "#f59e0b20",
                                                color: watch('auto_approve') ? "#10b981" : "#f59e0b",
                                                fontWeight: 600,
                                            }}
                                        />
                                        <Chip
                                            label={watch('auto_approve') ? "Higher Risk" : "Lower Risk"}
                                            size="small"
                                            sx={{
                                                backgroundColor: watch('auto_approve') ? "#ef444420" : "#10b98120",
                                                color: watch('auto_approve') ? "#ef4444" : "#10b981",
                                                fontWeight: 600,
                                            }}
                                        />
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Card
                                sx={{
                                    border: `2px solid ${alpha(theme.palette.primary.main, 0.2)}`,
                                    borderRadius: 3,
                                    backgroundColor: alpha(theme.palette.primary.main, 0.02),
                                }}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                        <SchoolIcon sx={{ color: "primary.main" }} />
                                        <Typography variant="h6" fontWeight={600}>
                                            Game Selection
                                        </Typography>
                                    </Box>

                                    {!watch("course_id") ? (
                                        <Box>
                                            <TextField
                                                fullWidth
                                                placeholder="Search courses by title, instructor, or category..."
                                                value={courseSearchQuery}
                                                onChange={(e) => setCourseSearchQuery(e.target.value)}
                                                onFocus={() => setCourseSearchOpen(true)}
                                                slotProps={{
                                                    input: {
                                                        startAdornment: (
                                                            <InputAdornment position="start">
                                                                <SearchIcon sx={{ color: "text.secondary" }} />
                                                            </InputAdornment>
                                                        ),
                                                        endAdornment: (
                                                            <InputAdornment position="end">
                                                                <IconButton onClick={() => setCourseSearchOpen(!courseSearchOpen)} size="small">
                                                                    {courseSearchOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                                                                </IconButton>
                                                            </InputAdornment>
                                                        ),
                                                    }
                                                }}
                                                sx={{
                                                    "& .MuiOutlinedInput-root": {
                                                        borderRadius: 2,
                                                    },
                                                }}
                                            />

                                            <Collapse in={courseSearchOpen || courseSearchQuery.length > 0}>
                                                <Paper
                                                    sx={{
                                                        mt: 1,
                                                        maxHeight: 400,
                                                        overflow: "auto",
                                                        border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                                                        borderRadius: 2,
                                                    }}
                                                >
                                                    <List sx={{ p: 0 }}>
                                                        {courses?.map((course, index) => (
                                                            <Box key={course.id}>
                                                                <ListItemButton
                                                                    onClick={() => handleCourseSelect(course)}
                                                                    sx={{
                                                                        py: 2,
                                                                        "&:hover": {
                                                                            backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                                                        },
                                                                    }}
                                                                >
                                                                    <ListItemAvatar>
                                                                        <Avatar
                                                                            src={course.thumbnail}
                                                                            sx={{ width: 56, height: 56, borderRadius: 2, mr: 2 }}
                                                                        />
                                                                    </ListItemAvatar>
                                                                    <ListItemText
                                                                        primary={
                                                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                                                <Typography variant="subtitle1" fontWeight={600}>
                                                                                    {course.title}
                                                                                </Typography>
                                                                            </Box>
                                                                        }
                                                                        secondary={
                                                                            <Box>
                                                                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                                                    <PersonIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                                                                                    <Typography variant="caption" color="text.secondary">
                                                                                        {course?.creator?.display_name || ""}
                                                                                    </Typography>
                                                                                    <Typography variant="caption" color="text.secondary">
                                                                                        •
                                                                                    </Typography>
                                                                                    <Typography variant="caption" color="text.secondary">
                                                                                        {course?.category?.title || ""}
                                                                                    </Typography>
                                                                                </Box>
                                                                                <Typography
                                                                                    variant="caption"
                                                                                    color="text.secondary"
                                                                                    sx={{
                                                                                        mb: 2,
                                                                                        display: "-webkit-box",
                                                                                        WebkitLineClamp: 2,
                                                                                        WebkitBoxOrient: "vertical",
                                                                                        overflow: "hidden",
                                                                                    }}
                                                                                >
                                                                                    {course.description}
                                                                                </Typography>
                                                                            </Box>
                                                                        }
                                                                        slotProps={{
                                                                            secondary: {
                                                                                component: 'div'
                                                                            },
                                                                            primary: {
                                                                                component: "div"
                                                                            }
                                                                        }}
                                                                    />
                                                                </ListItemButton>
                                                                {index < courses.length - 1 && <Divider />}
                                                            </Box>
                                                        ))}
                                                        {!isPending && courses?.length === 0 && (
                                                            <ListItem>
                                                                <ListItemText
                                                                    primary={
                                                                        <Typography
                                                                            variant="body2"
                                                                            color="text.secondary"
                                                                            sx={{ textAlign: "center", py: 2 }}
                                                                        >
                                                                            No games found matching your search
                                                                        </Typography>
                                                                    }
                                                                    slotProps={{
                                                                        secondary: {
                                                                            component: 'div'
                                                                        },
                                                                        primary: {
                                                                            component: "div"
                                                                        }
                                                                    }}
                                                                />
                                                            </ListItem>
                                                        )}
                                                        {!isPending && (courses?.length !== 0 && (courseData?.total || 0) > courses.length) &&
                                                            <Button
                                                                variant="outlined"
                                                                startIcon={<AddCircleIcon />}
                                                                fullWidth
                                                                disabled={isPending}
                                                                onClick={loadMore}
                                                                sx={{
                                                                    px: 3,
                                                                    py: 1.5,
                                                                    textTransform: "none",
                                                                    fontWeight: 600,
                                                                    boxShadow: "0 8px 32px rgba(102, 126, 234, 0.3)",
                                                                    "&:hover": {
                                                                        transform: "translateY(-2px)",
                                                                        boxShadow: "0 12px 40px rgba(102, 126, 234, 0.4)",
                                                                    },
                                                                    transition: "all 0.3s ease",
                                                                }}
                                                            >
                                                                Load More...
                                                            </Button>}
                                                        {isPending && [...Array(2)].map((_, i) => (
                                                            <CourseCardSkeleton key={i} />
                                                        ))}
                                                    </List>
                                                </Paper>
                                            </Collapse>
                                        </Box>
                                    ) : (
                                        <Card
                                            sx={{
                                                border: `2px solid ${theme.palette.primary.main}`,
                                                borderRadius: 2,
                                                backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                            }}
                                        >
                                            <CardContent sx={{ p: 2 }}>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                                    <Avatar
                                                        src={selectedCourse?.thumbnail}
                                                        sx={{ width: 64, height: 64, borderRadius: 2 }}
                                                    />
                                                    <Box sx={{ flex: 1 }}>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                            <Typography variant="h6" fontWeight={600}>
                                                                {selectedCourse?.title}
                                                            </Typography>
                                                            <CheckCircleIcon sx={{ color: "primary.main", fontSize: 20 }} />
                                                        </Box>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                                            <PersonIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                                                            <Typography variant="body2" color="text.secondary">
                                                                {selectedCourse?.creator?.display_name || ""}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">
                                                                •
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">
                                                                {selectedCourse?.category?.title || ""}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                    <IconButton
                                                        onClick={handleRemoveCourse}
                                                        sx={{
                                                            color: "error.main",
                                                            "&:hover": {
                                                                backgroundColor: alpha(theme.palette.error.main, 0.1),
                                                            },
                                                        }}
                                                    >
                                                        <Close />
                                                    </IconButton>
                                                </Box>
                                            </CardContent>
                                        </Card>
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                    <Box sx={{ p: 3, position: "sticky", bottom: 0, backgroundColor: "white", display: "flex", gap: 2, justifyContent: "end" }}>
                        <Button
                            onClick={onClose}
                            disabled={createChallengeLoader}
                            variant="outlined"
                            startIcon={<Close />}
                            sx={{
                                textTransform: "none",
                                fontWeight: 600,
                                px: 3,
                                borderRadius: 2,
                            }}
                        >
                            {"Cancel"}
                        </Button>
                        <Button
                            disabled={createChallengeLoader || updateChallengeLoader}
                            type="submit"
                            variant="contained"
                            endIcon={!challengeData?.id && <ArrowForwardIcon />}
                            sx={{
                                textTransform: "none",
                                fontWeight: 600,
                                px: 4,
                                borderRadius: 2,
                            }}
                        >
                            {(createChallengeLoader || updateChallengeLoader) && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                            {challengeData?.id ? "Update Challenge" : "Create Challenge"}
                        </Button>
                    </Box>
                </Box>
            </form>
        </>
    )

}
export default ChallangeDetail;
