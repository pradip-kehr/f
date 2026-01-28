import { useParams } from "react-router"
import { useEffect, useMemo, useState } from "react"
import { downloadFile, formatDate, getStatusColor, STATUS } from "@/util"
import { Avatar, Box, Button, Card, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, TextField, Typography } from "@mui/material"
import { useApproveCourseTaskMutation } from "@/services/course"
import { COURSE_CONTENT_TYPES, CourseTaskType, SectionDataTypeRes, UserWithSectionTask } from "@/services/course/types"

import VideoPlayer from "@/components/reel/video-dialog"
import AudioPlayer from "@/components/common/audio-palyer"
import { getTypeIcon } from "@/components/common/getTypeIcon"

import Close from '@mui/icons-material/Close';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import DownloadIcon from '@mui/icons-material/Download';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

type Props = {
    submissionDetailModalOpen: boolean
    close: () => void
    selectedSubmission: UserWithSectionTask | null
    sectionData?: SectionDataTypeRes
}

const ViewUserSubmission = ({ submissionDetailModalOpen, close, selectedSubmission, sectionData }: Props) => {

    const [tasks, setTasks] = useState<CourseTaskType[]>([]);
    const [comment, setComment] = useState("");
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);
    const [isAudioPlayerOpen, setIsAudioPlayerOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<CourseTaskType>();
    const { mutate: approveCourseTask, isPending } = useApproveCourseTaskMutation(() => {
        close();
        setComment("");
    });
    const { sectionId } = useParams<{ sectionId: string, }>();
    const [buttonType, setButtonType] = useState<"approved" | "rejected">("approved");
    useEffect(() => {
        setTasks(selectedSubmission?.course_tasks?.sort((a, b) => -(new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())) || []);
    }, [selectedSubmission?.course_tasks]);
    const handleApproveTask = (buttonType: "approved" | "rejected") => {
        setButtonType(buttonType);
        if (!sectionId || !selectedSubmission?.id) return;
        approveCourseTask({ user_id: selectedSubmission.id, section_id: sectionId, status: buttonType, comment });
    }
    useEffect(() => {
        setComment(() => tasks?.[0]?.comment || "");
    }, [tasks]);
    const status = useMemo(() => {
        return tasks?.[0]?.status;
    }, [JSON.stringify(tasks)])
    const in_review_count = useMemo(() => {
        return tasks?.filter((task) => task.status === STATUS.in_review.value).length;
    }, [JSON.stringify(tasks)]);
    console.log(comment, tasks);
    return (
        <>
            <Dialog
                open={submissionDetailModalOpen}
                onClose={close}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        maxHeight: "90vh",
                    },
                }}
            >
                {selectedSubmission && (
                    <>
                        <DialogTitle
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 2,
                            }}
                        >
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                <Avatar
                                    src={selectedSubmission.profile_url || "./default-profile-image.png"}
                                    sx={{
                                        width: 48,
                                        height: 48,
                                    }}
                                >
                                    {selectedSubmission?.display_name
                                        ?.split(" ")
                                        ?.map((n) => n[0])
                                        ?.join("")}
                                </Avatar>
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        {selectedSubmission?.display_name || ""}'s Submission
                                    </Typography>
                                    <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                        {selectedSubmission?.email || ""}
                                    </Typography>
                                </Box>
                            </Box>
                            <IconButton onClick={close} sx={{}}>
                                <Close />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent sx={{ p: 3, borderTop: "1px solid", }}>
                            <Box sx={{ pt: 1 }}>
                                <Box sx={{ mb: 3 }}>
                                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                        Submitted Files ({tasks?.length || 0})
                                    </Typography>
                                    <Grid container spacing={2}>
                                        {tasks?.map((file, index) => {
                                            {/* const task_status = file.status === "approved" && file.auto_approved ? `auto_approved` : file.status; */ }
                                            let task_status = file.status;
                                            if (file.status === STATUS.approved.value && file.auto_approved) {
                                                task_status = STATUS.auto_approved.value;
                                            } else if (file.status === STATUS.rejected.value && file.auto_approved) {
                                                task_status = STATUS.auto_rejected.value;
                                            }
                                            return (
                                                <Grid size={{ xs: 12, sm: 6 }} key={index}>
                                                    <Card
                                                        sx={{
                                                            p: 2,
                                                            border: "1px solid",
                                                            borderColor: "divider",
                                                            transition: "all 0.3s ease",
                                                            "&:hover": {
                                                                boxShadow: 2,
                                                                transform: "translateY(-2px)",
                                                            },
                                                        }}
                                                    >
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                                                            {getTypeIcon(file.content_file_type)}
                                                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                                    Task {index + 1}
                                                                </Typography>
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {formatDate(file.createdAt)}
                                                                </Typography>
                                                            </Box>
                                                            <Chip
                                                                icon={
                                                                    file.auto_approved ? (
                                                                        <AutoAwesomeIcon color="secondary" sx={{ color: "#fff" }} />
                                                                    ) : undefined
                                                                }
                                                                label={STATUS[(task_status as keyof typeof STATUS)]?.label}
                                                                size="small"
                                                                sx={{
                                                                    backgroundColor: getStatusColor(task_status).backgroundColor,
                                                                    color: getStatusColor(task_status).color,
                                                                    textTransform: "capitalize",
                                                                }}
                                                            />
                                                        </Box>
                                                        {file.status === STATUS.approved.value &&
                                                            <Box sx={{ display: "flex", justifyContent: "end", gap: 1, mb: 1 }}>
                                                                {[COURSE_CONTENT_TYPES.video.value, COURSE_CONTENT_TYPES.audio.value].includes(file.content_file_type) ?

                                                                    <Button size="small" variant="outlined" startIcon={<VisibilityIcon />} onClick={() => {
                                                                        setSelectedTask(file)
                                                                        if (file.content_file_type === COURSE_CONTENT_TYPES.video.value) {
                                                                            setIsVideoPlayerOpen(true);
                                                                        } if (file.content_file_type === COURSE_CONTENT_TYPES.audio.value) {
                                                                            setIsAudioPlayerOpen(true);
                                                                        }
                                                                    }} >
                                                                        View
                                                                    </Button> :
                                                                    <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={() => {
                                                                        downloadFile(file.source, "Task File");
                                                                    }}>
                                                                        Download
                                                                    </Button>}
                                                            </Box>
                                                        }
                                                        {COURSE_CONTENT_TYPES.image.value === file.content_file_type &&
                                                            <Box sx={{ mb: 1 }}>
                                                                <img
                                                                    src={file.source || ""}
                                                                    style={{
                                                                        width: "100%",
                                                                        height: 120,
                                                                        objectFit: "cover",
                                                                        borderRadius: 8,
                                                                    }}
                                                                />
                                                            </Box>
                                                        }
                                                        <Box sx={{ textAlign: "right" }}>
                                                        </Box>
                                                    </Card>
                                                </Grid>
                                            )
                                        })}
                                    </Grid>
                                </Box>

                                {/* Admin Feedback Section */}
                                <Box sx={{ mb: 3 }}>
                                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                        Feedback
                                    </Typography>
                                    {status === STATUS.in_review.value && sectionData?.task_count == in_review_count ? (
                                        <TextField
                                            fullWidth
                                            placeholder="Feedback"
                                            value={comment}
                                            onChange={(e) => { setComment(e.target.value) }}
                                            multiline
                                            minRows={4}
                                            sx={{ mb: 2 }}
                                        />) : comment ? (
                                            <Card sx={{ p: 2, backgroundColor: "#06b6d408", border: "1px solid #06b6d420" }}>
                                                <Typography variant="body1">{comment}</Typography>
                                            </Card>
                                        ) : (
                                        <Card sx={{ p: 2, backgroundColor: "grey.50" }}>
                                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
                                                No feedback provided yet
                                            </Typography>
                                        </Card>
                                    )}
                                </Box>
                            </Box>
                        </DialogContent>
                        <DialogActions sx={{ p: 3, pt: 0 }}>
                            <Button onClick={close} variant="outlined" disabled={isPending}>
                                Close
                            </Button>
                            {status === STATUS.in_review.value && (sectionData?.task_count || 0) <= in_review_count && (
                                <>
                                    <Button
                                        variant="contained"
                                        startIcon={<ThumbDownIcon />}
                                        onClick={() => handleApproveTask("rejected")}
                                        disabled={isPending}
                                        sx={{
                                            backgroundColor: "#ef4444",
                                            "&:hover": { backgroundColor: "#dc2626" },
                                        }}
                                    >
                                        {isPending && buttonType === "rejected" && <CircularProgress size={18} sx={{ mr: 1, color: "white" }} />}
                                        Reject
                                    </Button>
                                    <Button
                                        variant="contained"
                                        startIcon={<ThumbUpIcon />}
                                        disabled={isPending}
                                        onClick={() => handleApproveTask("approved")}
                                        sx={{
                                            backgroundColor: "#10b981",
                                            "&:hover": { backgroundColor: "#059669" },
                                        }}
                                    >
                                        {isPending && buttonType === "approved" && <CircularProgress size={18} sx={{ mr: 1, color: "white" }} />}
                                        Approve
                                    </Button>
                                </>
                            )}
                        </DialogActions>
                    </>
                )}
            </Dialog>
            <VideoPlayer isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={{ name: "Video", video_sign_url: selectedTask?.source }} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
            <AudioPlayer open={isAudioPlayerOpen} onClose={() => setIsAudioPlayerOpen(false)} details={{ name: "Audio", source: selectedTask?.source }} />
        </>
    )
}
export default ViewUserSubmission;
