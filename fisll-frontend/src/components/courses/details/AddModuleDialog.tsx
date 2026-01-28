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
    useTheme,
    capitalize,
    CircularProgress,
    InputAdornment,
    Tooltip,
} from "@mui/material"
import { useParams } from "react-router"
import { Controller, useForm } from "react-hook-form"
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import { COURSE_STATUS, CourseModuleDataType } from "@/services/course/types"
import { useCreateCourseModule, useUpdateCourseModule } from "@/services/course"

import Sort from "@mui/icons-material/Sort"
import Close from "@mui/icons-material/Close"
import School from "@mui/icons-material/School"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import { InfoOutlined } from "@mui/icons-material"
import LocalLibraryIcon from '@mui/icons-material/LocalLibrary';
import LearningAndKeyTakeways from "./LearningAndKeyTakeways"
interface AddModuleDialogProps {
    open: boolean
    onClose: () => void
    courseModule?: CourseModuleDataType
}

type FormData = {
    id?: string
    title: string
    description: string
    course_id: string
    xp: number
    status: string
    order: string
    min_required_sections: string
}

const DEFAULT_FORM_DATA: FormData = {
    title: "",
    description: "",
    course_id: "",
    xp: 0,
    status: 'draft' as keyof typeof COURSE_STATUS,
    order: "0",
    min_required_sections: "0"
}

export const AddModuleDialog: React.FC<AddModuleDialogProps> = ({ open, onClose, courseModule }) => {
    const theme = useTheme();
    const { id: course_id } = useParams<{ id: string }>();
    const [learningObjectives, setLearningObjectives] = useState<string[]>([]);
    const [keyTakeaways, setKeyTakeaways] = useState<string[]>([]);
    const {
        reset,
        watch,
        control,
        handleSubmit,
        setValue,
        formState: { errors, },
    } = useForm<FormData>({
        defaultValues: { ...DEFAULT_FORM_DATA, course_id },
    });
    const { mutate: createCourseModule, isPending: createCourseModuleLoader } = useCreateCourseModule(() => {
        handleClose();
        reset({ ...DEFAULT_FORM_DATA, course_id });
    });
    const { mutate: updateCourseModule, isPending: updateCourseModuleLoader } = useUpdateCourseModule(() => {
        handleClose();
    });
    useEffect(() => {
        if (courseModule) {
            setValue("id", courseModule?.id)
            setValue("title", courseModule?.title)
            setValue("description", courseModule?.description)
            setValue("order", `${courseModule?.order || 0}`)
            setValue("status", courseModule?.status)
            setValue("xp", courseModule?.xp)
            setValue("course_id", courseModule?.course_id);
            setValue("min_required_sections", `${courseModule?.min_required_sections || 0}`)
            setLearningObjectives(courseModule?.learning_objective || []);
            setKeyTakeaways(courseModule?.key_takeaways || []);
        }
    }, [JSON.stringify(courseModule)])
    const submitData = (data: FormData) => {
        const min_required_sections = parseInt(data.min_required_sections || "0")
        let learning = learningObjectives.filter((item: string) => !!item.trim())
        let key_takeways = keyTakeaways.filter((item: string) => !!item.trim())
        if (courseModule?.id) {
            updateCourseModule({ ...data, id: data.id, order: parseInt(data.order || "0"), min_required_sections, learning_objective: learning, key_takeaways: key_takeways})
        } else {
            createCourseModule({ ...data, order: parseInt(data.order || "0"), min_required_sections, learning_objective: learning, key_takeaways: key_takeways })
        }
    }

    const handleClose = () => {
        reset({ ...DEFAULT_FORM_DATA, course_id });
        onClose()
    }

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3,
                },
            }}
        >
            <form onSubmit={handleSubmit(submitData)}>
                <DialogTitle
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        pb: 2,
                        borderBottom: `1px solid ${theme.palette.divider}`,
                    }}
                >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <School />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {courseModule?.id ? "Edit Module" : "Add Module"}
                        </Typography>
                    </Box>
                    <IconButton onClick={handleClose} sx={{}}>
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 3, my: 2 }}>
                    <Grid container spacing={3}>
                        {/* Basic Information */}
                        <Grid size={{ xs: 12 }} sx={{ mt: 2 }}>
                            <Controller
                                name="title"
                                control={control}
                                rules={{
                                    required: "Course title is required",
                                    maxLength: {
                                        value: 200,
                                        message: "Title must be less than 200 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Module Title"
                                        placeholder="Enter module title..."
                                        error={!!errors.title}
                                        helperText={errors.title?.message}
                                        disabled={createCourseModuleLoader}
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
                                        multiline
                                        rows={4}
                                        fullWidth
                                        label="Description"
                                        placeholder="Describe what this module covers..."
                                        error={!!errors.description}
                                        helperText={errors.description?.message}
                                        disabled={createCourseModuleLoader}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                                <LocalLibraryIcon />
                                Learning Objectives
                            </Typography>
                            <LearningAndKeyTakeways data={learningObjectives} setData={setLearningObjectives} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                                <FormatListBulletedIcon />
                                Key Takeaways
                            </Typography>
                            <LearningAndKeyTakeways data={keyTakeaways} setData={setKeyTakeaways} />
                        </Grid>
                        {/* Order and Status */}
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                                <Sort />
                                Module Settings
                            </Typography>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 4 }}>
                            <Controller
                                name="order"
                                control={control}
                                rules={{
                                    validate: value => !isNaN(parseInt(value)) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Order"
                                        type="number"
                                        placeholder="Module order..."
                                        error={!!errors.order}
                                        helperText={errors?.order?.message}
                                        disabled={createCourseModuleLoader}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 4 }}>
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
                                        >
                                            {Object.keys(COURSE_STATUS)?.map((status) => (
                                                <MenuItem key={status} value={status}>
                                                    {capitalize(status)}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                        <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.status?.message}</Typography>
                                    </FormControl>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <Controller
                                name="min_required_sections"
                                control={control}
                                rules={{
                                    validate: value => !isNaN(parseInt(`${value}`)) || 'Must be a valid number',
                                    max: {
                                        value: 999,
                                        message: "Maximum value you can set is 999"
                                    }
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Minimum Required Sections"
                                        error={!!errors.min_required_sections}
                                        helperText={errors.min_required_sections?.message}
                                        disabled={createCourseModuleLoader}
                                        slotProps={{
                                            input: {
                                                endAdornment: (
                                                    <InputAdornment position="end">
                                                        <Tooltip
                                                            title={
                                                                !watch("min_required_sections")
                                                                    ? 'No minimum requirement set. All sections must be completed to finish this module.'
                                                                    : `This module requires completing at least ${watch("min_required_sections")} section(s) to be marked as complete.`
                                                            }
                                                            placement="top"
                                                        >
                                                            <IconButton size="small" edge="end" tabIndex={-1}>
                                                                <InfoOutlined fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </InputAdornment>
                                                ),
                                            }
                                        }}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                            {/* <Alert severity="info" icon={<Info />} sx={{ mb: 3 }}> */}
                            {/*     {!watch("min_required_sections") */}
                            {/*         ? "No minimum requirement set. All sections must be completed to finish this module." */}
                            {/*         : `This module requires completing at least ${watch("min_required_sections")} section(s) to be marked as complete.`} */}
                            {/* </Alert> */}
                        </Grid>
                        {/* XP Reward */}
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                                <EmojiEvents />
                                Rewards
                            </Typography>
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="xp"
                                control={control}
                                rules={{
                                    validate: value => !isNaN(value) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Experience Points"
                                        error={!!errors.xp}
                                        helperText={errors.xp?.message}
                                        disabled={createCourseModuleLoader}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>
                        {/* Additional Settings */}
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ p: 3, pt: 0, position: "sticky", bottom: 0, backgroundColor: "white" }}>
                    <Button type="button" onClick={handleClose} variant="outlined" sx={{ borderRadius: 2 }}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={createCourseModuleLoader || updateCourseModuleLoader}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                        }}
                    >
                        {(createCourseModuleLoader || updateCourseModuleLoader) && <CircularProgress size={15} color='inherit' sx={{ mr: 1 }} />}
                        {courseModule?.id ? "Update Module" : "Add Module"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}
