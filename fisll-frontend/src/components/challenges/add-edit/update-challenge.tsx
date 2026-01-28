import { useEffect, useState } from "react"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Box,
    Typography,
    IconButton,
    Fade,
    useTheme,
    Tabs,
    Tab,
    Grid,
    Chip,
    CircularProgress,
    Button,
} from "@mui/material"
import ChallangeDetail from "./challange-detail"
import { ChallengeType } from "@/services/challenges/type"
import { getStatusColor, STATUS } from "@/util"
import VideoPicker from "@/components/common/video/video-picker"
import UploadCourseIntroTile from "@/components/courses/details/upload-course-tile"
import { useGenerateChallengeIntroUploadUrl, useUpdateChallenge } from "@/services/challenges"
import { useUploadProcessor } from "@/hooks/use-upload-processor"
import { useVideoDetail } from "@/hooks/useVideoDetail"

import Close from "@mui/icons-material/Close"
import VideoFile from "@mui/icons-material/VideoFile"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import VideoLibrary from "@mui/icons-material/VideoLibrary"

interface CreateChallengeDialogProps {
    open: boolean
    onClose: () => void
    challengeData?: ChallengeType;
}

export const UpdateChallengeDetails = ({ open, onClose, challengeData }: CreateChallengeDialogProps) => {
    const theme = useTheme();
    const [createdChallenge, setCreatedChallenge] = useState<ChallengeType>();
    const [uploadFile, setUploadFile] = useState<{ file?: File, hash?: string }>();
    const [currentTab, setCurrentTab] = useState(0);
    const [error, setError] = useState<string>("");
    const { data: s3VideoUploadUrl, mutateAsync: generateVideoUploadUrl, isPending: generateSignUrlLoader } = useGenerateChallengeIntroUploadUrl();
    const { duration, isFetching } = useVideoDetail(uploadFile?.file);
    const { mutate: updateChallengeHandler, } = useUpdateChallenge(() => {
        onClose();
    });

    const { status, startUpload, uploadProgress, setStatus: setUploadStatus, loading: fileUploading } = useUploadProcessor({
        id: "video-upload",
        file: uploadFile?.file,
        md5_hash: uploadFile?.hash || "",
        uploadUrl: s3VideoUploadUrl?.signedUrl || "",
        onUploadSuccess: () => {
            if (!s3VideoUploadUrl?.file_path) {
                setUploadStatus(STATUS.error.value);
                return;
            }
            updateChallengeHandler({ video_url: s3VideoUploadUrl?.file_path, id: challengeData?.id });
            setUploadStatus(STATUS.processing.value);
        }
    });

    const handleUploadVideo = () => {
        if (!uploadFile) {
            setError("Please select a video to upload");
            return;
        } else if ((duration || 0) > 600) {
            setError("Video duration should be less than 10 minutes (600 seconds).");
            return;
        }
        setUploadStatus(STATUS.uploading.value);
        startUpload();
    }

    useEffect(() => {
        setCreatedChallenge(challengeData);
    }, [challengeData]);

    const handleClose = () => {
        setCreatedChallenge(undefined);
        onClose()
    }

    return (
        <Dialog
            open={open}
            onClose={() => { }}
            maxWidth="md"
            fullWidth
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: 4,
                    },
                },
            }}
        >
            <DialogTitle
                component={"div"}
                sx={{
                    position: "relative",
                    pb: 2,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 2,
                                backgroundColor: "rgba(255, 255, 255, 0.2)",
                            }}
                        >
                            <EmojiEvents />
                        </Box>
                        <Typography variant="h5" fontWeight={700}>
                            Update Challenge
                        </Typography>
                    </Box>
                    <IconButton onClick={handleClose} sx={{}}>
                        <Close />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 4, pb: 0 }}>
                <Box sx={{ mt: 3 }}>
                    <Fade in timeout={500}>
                        <Box>
                            <Tabs
                                value={currentTab}
                                onChange={(_, newValue) => setCurrentTab(newValue)}
                                sx={{
                                    display: "inline",
                                    borderRadius: "12px 12px 0 0",
                                    "& .MuiTabs-flexContainer": {
                                        gap: 1,
                                        p: 1,
                                    },
                                    "& .MuiTab-root": {
                                        minHeight: 48,
                                        textTransform: "none",
                                        fontWeight: 500,
                                        borderRadius: 2,
                                        color: theme.palette.text.secondary,
                                        transition: "all 0.2s ease-in-out",
                                        "&:hover": {
                                            backgroundColor:
                                                theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                                            color: theme.palette.text.primary,
                                        },
                                        "&.Mui-selected": {
                                            backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                            color: theme.palette.primary.main,
                                            fontWeight: 600,
                                            boxShadow:
                                                theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                            border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                                        },
                                    },
                                    "& .MuiTabs-indicator": {
                                        display: "none", // Hide the default indicator since we're using contained style
                                    },
                                }}
                            >
                                <Tab label="Challenge Details" icon={<EmojiEvents />} iconPosition="start" />
                                <Tab label="Challenge Intro Video" icon={<VideoLibrary />} iconPosition="start" />
                            </Tabs>
                            {currentTab === 0 &&
                                <ChallangeDetail setChallangeData={setCreatedChallenge} challengeData={createdChallenge} onClose={handleClose} nextStep={() => { }} />}
                            {currentTab === 1 &&
                                <Grid size={{ xs: 12 }}>
                                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                                        Upload intro video
                                    </Typography>
                                    <Box sx={{ display: "flex", p: 2, gap: 2 }}>
                                        {challengeData?.video_url && <Box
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
                                                label={STATUS?.[challengeData?.internal_status as keyof typeof STATUS]?.label}
                                                size="small"
                                                sx={{
                                                    color: getStatusColor(challengeData?.internal_status)?.color,
                                                    backgroundColor: getStatusColor(challengeData?.internal_status).backgroundColor,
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
                                            <VideoPicker accept_file_types={'video/*'} generateVideoUploadUrl={generateVideoUploadUrl} uploadFile={uploadFile} generateSignUrlLoader={generateSignUrlLoader} setUploadFile={setUploadFile} />
                                            :
                                            <UploadCourseIntroTile uploadFile={uploadFile?.file} progress={uploadProgress} status={status} removeUploadContent={() => { }} />
                                        }
                                        {error && <Typography variant="body2" color="error" sx={{ ml: 2 }}>{error}</Typography>}
                                    </Box>
                                    <Box sx={{ p: 3, position: "sticky", bottom: 0, backgroundColor: "white", display: "flex", gap: 2, justifyContent: "end" }}>
                                        <Button
                                            disabled={isFetching || fileUploading}
                                            onClick={onClose}
                                            variant="outlined"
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
                                            type='submit'
                                            disabled={isFetching || fileUploading}
                                            variant="contained"
                                            sx={{
                                                textTransform: "none",
                                                fontWeight: 600,
                                                px: 4,
                                                borderRadius: 2,
                                            }}
                                            onClick={() => {
                                                handleUploadVideo();
                                            }}
                                        >
                                            {isFetching && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                                            {"Upload"}
                                        </Button>
                                    </Box>
                                </Grid>}
                        </Box>
                    </Fade>
                </Box>
            </DialogContent>
        </Dialog>
    )
}
