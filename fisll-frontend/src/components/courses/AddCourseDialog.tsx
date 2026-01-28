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
    useTheme,
    CircularProgress,
    capitalize,
    Chip,
} from "@mui/material"
import { Controller, useForm } from "react-hook-form"
import { COURSE_STATUS, CourseDataType } from "@/services/course/types"
import { useCreateCourse, useGenerateCourseThumbnailUploadUrl, useGetCourseCategories, useUploadCourseIntroVideo, useUploadThumbnail } from "@/services/course"
import { getFileExtension } from "@thirteen-13/string-utility"
import VideoPicker from "@/components/common/video/video-picker"
import { hashFileMD5, STATUS } from "@/util"
import UploadCourseIntroTile from "./details/upload-course-tile"
import { useUploadProcessor } from "@/hooks/use-upload-processor"
import LevelSelector from "../levels/LevelSelector"
import BadgeSelector from "../badges/BadgeSelector"
import TitleSelector from "../title/TitleSelector"

import Close from "@mui/icons-material/Close"
import School from "@mui/icons-material/School"
import VideoFile from "@mui/icons-material/VideoFile"
import CloudUpload from "@mui/icons-material/CloudUpload"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import InstructorDropdown from "./InstructorDropdown"

interface AddCourseDialogProps {
    open: boolean
    onClose: () => void
    course?: CourseDataType
}
type FormData = {
    id?: string
    title: string
    description: string
    category_id: string
    is_active: string
    level_id: string
    badge_id: string
    title_id: string
    thumbnail: string
    video_url: string
    completion_message: string;
}
const DEFAULT_FORM_DATA: FormData = {
    title: "",
    description: "",
    category_id: "",
    is_active: "draft",
    level_id: "",
    badge_id: "",
    title_id: "",
    thumbnail: "",
    video_url: "",
    completion_message: "",
}
export const AddCourseDialog: React.FC<AddCourseDialogProps> = ({ open, onClose, course }) => {
    const theme = useTheme();
    const [thumbnailFile, setThumbnailFile] = useState<File>();
    const [thumbnailHash, setThumbnailHash] = useState<string>("");
    const [courseVideoFile, setCourseVideoFile] = useState<{ file?: File, hash?: string }>();
    const [thumbnailPreview, setThumbnailPreview] = useState<string>("")
    const [instructor_ids, setInstructors] = useState<string[]>([]);
    const { mutate: generatethumnailUploadLink, data: s3ThumbnailUploadUrl, isPending: docUploadUrlLoader } = useGenerateCourseThumbnailUploadUrl()
    const { data: categories, isLoading: categoryLoader } = useGetCourseCategories();
    const { mutate: uploadThumbnail, isPending: loaderThumbnail } = useUploadThumbnail(() => {
        const data = getValues();
        createCourse({ ...data, thumbnail: s3ThumbnailUploadUrl?.file_path, instructor_ids: instructor_ids });
    });
    useEffect(() => { });
    const { data: uploadFileSignUrl, mutateAsync: generateVideoUploadUrl, isPending: generateSignUrlLoader } = useUploadCourseIntroVideo(({ file_path }) => {
        if (file_path) {
            setValue("video_url", file_path || "");
            clearErrors("video_url");
        }
        else {
            setValue("video_url", "");
            setCourseVideoFile(undefined);
        }
    });
    const { mutate: createCourse, isPending: createCourseLoader } = useCreateCourse({
        onSuccess: () => {
            if (uploadFileSignUrl?.signedUrl) {
                setUploadStatus(STATUS.uploading.value);
                startUpload();
            } else {
                handleClose();
                reset(DEFAULT_FORM_DATA);
            }
        }
    });
    const onUploadSuccess = () => {
        setUploadStatus(STATUS.completed.value);
        handleClose();
        reset(DEFAULT_FORM_DATA);
    }
    const { status, startUpload, uploadProgress, setStatus: setUploadStatus, loading: fileUploading } = useUploadProcessor({
        id: "video-upload", file: courseVideoFile?.file, md5_hash: courseVideoFile?.hash || "", uploadUrl: uploadFileSignUrl?.signedUrl || "", onUploadSuccess
    });
    const {
        reset,
        control,
        handleSubmit,
        getValues,
        setValue,
        clearErrors,
        formState: { errors, },
    } = useForm<FormData>({
        defaultValues: DEFAULT_FORM_DATA,
    });
    useEffect(() => {
        if (course) {
            setValue("id", course?.id)
            setValue("title", course?.title)
            setValue("description", course?.description)
            setValue("category_id", course?.category?.id)
            setValue("is_active", course?.is_active)
            setValue("badge_id", course?.badge_id)
            setValue("level_id", course?.level_id)
            setValue("title_id", course?.title_id)
            setValue("completion_message", course?.completion_message)
            setInstructors(course?.instructor_ids || []);
        }
    }, [JSON.stringify(course)])
    useEffect(() => {
        if (s3ThumbnailUploadUrl?.signedUrl && thumbnailFile) {
            const reader = new FileReader()
            reader.onload = (e) => {
                const result = e.target?.result as string
                setThumbnailPreview(result)
            }
            reader.readAsDataURL(thumbnailFile);
        }
    }, [s3ThumbnailUploadUrl])
    const handleThumbnailUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setThumbnailFile(file);
            hashFileMD5(file).then((hash) => {
                setThumbnailHash(hash);
                generatethumnailUploadLink({
                    file_type: getFileExtension(file.name),
                    hash,
                });
            });
        }
    }

    const submitData = (data: FormData) => {
        if (uploadFileSignUrl?.signedUrl) {
            setUploadStatus(STATUS.processing.value);
        }

        if (s3ThumbnailUploadUrl?.signedUrl && thumbnailFile) {
            uploadThumbnail({ uploadUrl: s3ThumbnailUploadUrl!.signedUrl, file: thumbnailFile!, hash: thumbnailHash })
        } else {
            if (data.level_id === "") {
                delete (data as any).level_id;
            }
            if (data.badge_id === "") {
                delete (data as any).badge_id;
            }
            if (data.title_id === "") {
                delete (data as any).title_id;
            }

            createCourse({ ...data, thumbnail: s3ThumbnailUploadUrl?.file_path, instructor_ids: instructor_ids })
        }
    }
    const handleClose = () => {
        reset(DEFAULT_FORM_DATA);
        setThumbnailPreview("")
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
                    maxHeight: "90vh",
                },
            }}
        > <form onSubmit={handleSubmit(submitData)}>
                <DialogTitle
                    component="div"
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        pb: 2,
                        borderBottom: `1px solid ${theme.palette.divider}`,
                        position: "sticky",
                        top: 0,
                        backgroundColor: "white",
                        zIndex: 10,
                    }}
                >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <School />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {course?.id ? "Edit Game" : "Create New Game"}
                        </Typography>
                    </Box>
                    <IconButton onClick={handleClose} sx={{}}>
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 3 }}>
                    <Grid container spacing={3} sx={{ my: 2 }}>
                        {/* Basic Information */}
                        <Grid size={{ xs: 12, md: 8 }}>
                            <Controller
                                name="title"
                                control={control}
                                rules={{
                                    required: "Game title is required",
                                    maxLength: {
                                        value: 200,
                                        message: "Title must be less than 200 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Game Title"
                                        placeholder="Enter game title..."
                                        error={!!errors.title}
                                        helperText={errors.title?.message}
                                        disabled={createCourseLoader}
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
                                        placeholder="Describe what students will learn..."
                                        disabled={createCourseLoader}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />

                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="category_id"
                                        control={control}
                                        rules={{
                                            required: "Category is required",
                                        }}
                                        render={({ field }) => (
                                            <FormControl fullWidth>
                                                <InputLabel>Category</InputLabel>
                                                <Select
                                                    {...field}
                                                    label="Category"
                                                    error={!!errors.category_id}
                                                >
                                                    {categoryLoader ?
                                                        <MenuItem sx={{
                                                            textAlign: "center"
                                                        }}>Loading...</MenuItem> :
                                                        categories?.data?.map((category, index) => (
                                                            <MenuItem key={index} value={category?.id}>
                                                                {category?.title || ""}
                                                            </MenuItem>
                                                        ))}
                                                </Select>
                                                <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.category_id?.message}</Typography>
                                            </FormControl>
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="is_active"
                                        control={control}
                                        render={({ field }) => (
                                            <FormControl fullWidth>
                                                <InputLabel>Status</InputLabel>
                                                <Select
                                                    {...field}
                                                    label="Status"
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
                            </Grid>
                        </Grid>

                        {/* Thumbnail Upload */}
                        <Grid size={{ xs: 12, md: 4 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                Game Thumbnail
                            </Typography>
                            <Card
                                sx={{
                                    height: 200,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    border: "2px dashed",
                                    borderColor: "divider",
                                    cursor: "pointer",
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        borderColor: "primary.main",
                                        backgroundColor: "action.hover",
                                    },
                                }}
                                onClick={() => document.getElementById("thumbnail-upload")?.click()}
                            >
                                {(thumbnailPreview || course?.thumbnail) && !docUploadUrlLoader ? (
                                    <img
                                        src={thumbnailPreview || course?.thumbnail || ""}
                                        alt="Thumbnail preview"
                                        style={{
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            borderRadius: 8,
                                        }}
                                    />
                                ) : (
                                    <Box sx={{ textAlign: "center", p: 2 }}>
                                        {docUploadUrlLoader ?
                                            <CircularProgress size={40} color='inherit' sx={{ mr: 1 }} /> :
                                            <CloudUpload sx={{ fontSize: 48, color: "text.secondary", mb: 1 }} />
                                        }
                                        <Typography variant="body2" color="text.secondary">
                                            Click to upload thumbnail
                                        </Typography>
                                    </Box>
                                )}
                            </Card>
                            <input
                                id="thumbnail-upload"
                                type="file"
                                accept="image/*"
                                onChange={handleThumbnailUpload}
                                style={{ display: "none" }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="completion_message"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        multiline
                                        rows={4}
                                        fullWidth
                                        label="Completion Message"
                                        placeholder="Completion Message"
                                        disabled={createCourseLoader}
                                        sx={{ mb: 2 }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <InstructorDropdown initialValue={course?.instructor_ids || []} onChange={(data) => {
                                setInstructors(data);
                            }} />
                        </Grid>
                        {/* XP Settings */}
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                Upload intro video
                            </Typography>
                            <Box sx={{ display: "flex", p: 2, gap: 2 }}>
                                {course?.video_url && <Box
                                    sx={{
                                        position: "relative",
                                        width: 150,
                                        borderRadius: 2,
                                        overflow: "hidden",
                                        backgroundColor: theme.palette.grey[100],
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <Chip
                                        label={course?.internal_process_status === STATUS.complete.value ? "Uploaded" : course?.internal_process_status}
                                        size="small"
                                        color={"success"}
                                        sx={{
                                            fontWeight: 600,
                                            position: "absolute",
                                            top: 6,
                                            right: 5,
                                            textTransform: "capitalize",
                                        }}
                                    />
                                    <VideoFile sx={{ fontSize: 40, color: "text.secondary" }} />
                                </Box>}
                                {!status ?
                                    <VideoPicker accept_file_types={'video/mp4'} generateVideoUploadUrl={generateVideoUploadUrl} uploadFile={courseVideoFile} generateSignUrlLoader={generateSignUrlLoader} setUploadFile={setCourseVideoFile} />
                                    :
                                    <UploadCourseIntroTile uploadFile={courseVideoFile?.file} progress={uploadProgress} status={status} removeUploadContent={() => { }} />
                                }
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <Typography variant="h6" sx={{ mb: 0, fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                                <EmojiEvents sx={{ mb: 1 }} />
                                Requirements to join
                            </Typography>
                        </Grid>
                        <Grid container sx={{ display: "flex", flexWrap: "nowrap", width: "100%" }}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Controller
                                    name="level_id"
                                    control={control}
                                    render={({ field, fieldState: { error } }) => (
                                        <LevelSelector
                                            label="Level required"
                                            {...field}
                                            error={!!error}
                                            helperText={error?.message}
                                            defaultLevel={course?.level_id && course?.gamification_level as any}
                                        />
                                    )}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Controller
                                    name="badge_id"
                                    control={control}
                                    render={({ field, fieldState: { error } }) => (
                                        <BadgeSelector
                                            label="Badge required"
                                            {...field}
                                            error={!!error}
                                            helperText={error?.message}
                                            defaultBadge={course?.badge_id && course?.gamification_badge as any}
                                            excludeId={course?.gamification_badge?.id}
                                        />
                                    )}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Controller
                                    name="title_id"
                                    control={control}
                                    render={({ field, fieldState: { error } }) => <TitleSelector label="Title required" {...field} error={!!error} helperText={error?.message} defaultTitle={course?.title_id && course?.gamification_title as any} />}
                                />
                            </Grid>
                        </Grid>
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ p: 3, pt: 0, position: "sticky", bottom: 0, backgroundColor: "white", zIndex: 50 }}>
                    <Button type="button" onClick={handleClose} variant="outlined" sx={{ borderRadius: 2 }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        type="submit"
                        disabled={createCourseLoader || loaderThumbnail || fileUploading}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                        }}
                    >
                        {(createCourseLoader || loaderThumbnail || fileUploading) && <CircularProgress size={15} color='inherit' sx={{ mr: 1 }} />}
                        {course?.id ? "Update Game" : "Create Game"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}
