/* eslint-disable @typescript-eslint/no-unused-vars */
import { useRef, Dispatch, SetStateAction, useState, useEffect } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    IconButton,
    Chip,
    LinearProgress,
    useTheme,
    Fade,
    CircularProgress,
    Tooltip,
} from "@mui/material"
import { REEL_STATUS, SaveReelType, UploadState } from "@/services/reel/type"
import { formatFileSize, getStatusColor } from "@/util"
import Uppy from "@uppy/core"
import XHRUpload from "@uppy/xhr-upload"
import { useSaveReelData } from "@/services/reel"
import { getFileExtension } from "@thirteen-13/string-utility"
import { useLeavePageWarning } from "@/hooks/use-leave-page-warning"

import Close from "@mui/icons-material/Close"
import Cancel from "@mui/icons-material/Cancel"
import ErrorIcon from "@mui/icons-material/Error"
import VideoFile from "@mui/icons-material/VideoFile"
import CheckCircle from "@mui/icons-material/CheckCircle"
import PauseCircle from "@mui/icons-material/PauseCircle"
import CloudUpload from "@mui/icons-material/CloudUpload"

interface UploadReelTile {
    upload: UploadState,
    setUploads: Dispatch<SetStateAction<UploadState[]>>
}

const UploadReelTile = ({ upload, setUploads }: UploadReelTile) => {
    const theme = useTheme()
    const [_isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0)
    const [_uploadSpeed, setUploadSpeed] = useState(0); // in bytes/sec
    const [_remainingTime, setRemainingTime] = useState(0); // in seconds
    const uploadStartTimeRef = useRef<number | null>(null);
    const { mutateAsync: saveReelData } = useSaveReelData();
    useLeavePageWarning({ enabled: true, message: "Reel upload is in progress. Are you sure you want to leave?" });
    const [uppy] = useState(() => new Uppy({
        restrictions: {
            maxNumberOfFiles: 1,
            allowedFileTypes: ['video/*'],
        },
        autoProceed: true,
    }).use(XHRUpload, {
        endpoint: upload?.videoUploadUrl,
        method: 'PUT',
        formData: false,
        headers: {
            'Content-Type': `video/${getFileExtension(upload?.file?.name) || "mp4"}`,
            'Content-MD5': upload?.hash || "",
        },
        getResponseData(_xhr) {
            if (_xhr?.status !== 200) {
                throw new Error('S3 did not respond with 200 OK');
            }
            return {
                url: "objectUrl",
            };
        },
    }));
    useEffect(() => {
        uppy.on('upload', () => {
            setIsUploading(true);
            setUploadProgress(0);
            uploadStartTimeRef.current = Date.now();
            setUploadSpeed(0);
            setRemainingTime(0);
        });
        uppy.on("upload-error", () => {
            console.log("error")
            handleUploadAction(upload?.id, "error");
        })
        uppy.on('upload-progress', (_file, progress) => {
            const now = Date.now();
            const elapsed = (now - (uploadStartTimeRef.current ?? now)) / 1000; // seconds

            const bytesUploaded = progress?.bytesUploaded;
            const bytesTotal = progress?.bytesTotal || 1;

            const speed = bytesUploaded / (elapsed || 1); // bytes/sec
            const remaining = (bytesTotal - bytesUploaded) / (speed || 1); // seconds
            const percent = (progress.bytesUploaded / (progress.bytesTotal || 0)) * 100;

            setUploadProgress(percent);
            setUploadSpeed(speed);
            setRemainingTime(remaining);

        });
        uppy.on('complete', (result) => {
            console.log('Upload complete:', result);
            if ((result?.failed?.length || 0) <= 0 && (result?.successful?.length || 0) > 0) {
                saveVideoDetails();
            }
        });
        return () => {
            uppy.clear();
        };
    }, [uppy]);
    useEffect(() => {
        if (upload?.file && uppy?.getFiles()?.length <= 0)
            uppy.addFile(upload?.file)
    }, [upload])
    const saveVideoDetails = () => {
        const data: SaveReelType = {
            id: upload?.id,
            videoUrl: upload?.videoUrl,
            category: upload?.category,
            description: upload?.description,
            name: upload?.name,
            tags: upload?.tags,
            duration: upload?.duration || 0,
            thumbnail: upload?.thumbnail || "",
            has_audio: upload?.has_audio,
            visibility: upload?.visibility,
        }

        console.log(data, "Upload Data");

        saveReelData(data).then((res) => {
            if (!res) {
                handleUploadAction(upload?.id, "error");
            } else {
                handleUploadAction(upload?.id, "completed");
            }
        }).catch((error) => {
            console.error("Error", error)
            handleUploadAction(upload?.id, "error");
        });
    }
    const handleUploadAction = (uploadId: string, action: "pause" | "resume" | "cancel" | "retry" | 'completed' | 'error') => {
        setUploads(prev => {
            return prev?.map((value) => {
                if (value?.id === uploadId) {
                    switch (action) {
                        case "pause":
                            uppy.pauseAll();
                            return { ...value, status: "paused" }
                        case "resume":
                            uppy.resumeAll()
                            return { ...value, status: "uploading" }
                        case "cancel":
                            uppy.cancelAll()
                            return { ...value, status: "cancelled" }
                        case "retry":
                            uppy.retryAll()
                            setUploadProgress(0);
                            setUploadSpeed(0);
                            setRemainingTime(0);
                            return { ...value, status: "uploading", progress: 0, error: undefined }
                        case "completed":
                            return { ...value, status: "completed", progress: 0, error: undefined }
                        case "error":
                            return { ...value, status: "error", progress: 0, error: undefined }

                        default:
                            return value
                    }
                }
                return value;
            })/* .filter((value) => value?.status !== "cancelled") */

        })

    }

    const removeUpload = (uploadId: string) => {
        uppy.clear()
        setUploads((prev) => prev.filter((u) => u.id !== uploadId))
    }

    const getStatusIcon = () => {
        switch (upload.status) {
            case "uploading":
                return <CloudUpload sx={{ color: "white" }} />
            case "paused":
                return <PauseCircle sx={{ color: "white" }} />
            case "completed":
                return <CheckCircle sx={{ color: "white" }} />
            case "error":
                return <ErrorIcon sx={{ color: "white" }} />
            case "cancelled":
                return <Cancel sx={{ color: "white" }} />
            default:
                return <CloudUpload sx={{ color: "white" }} />
        }
    }

    return (
        <Fade in timeout={300}>
            <Card
                sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    borderRadius: 3,
                    overflow: "hidden",
                    background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                    backdropFilter: "blur(20px)",
                    border: `1px solid ${theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.1)"}`,
                    transition: "all 0.3s ease",
                    "&:hover": {
                        transform: "translateY(-8px)",
                        boxShadow: "0 12px 40px rgba(0, 0, 0, 0.15)",
                    },
                }}
            >
                {/* Upload Preview */}
                <Box sx={{ position: "relative", aspectRatio: "8/14", overflow: "hidden", textAlign: "center" }}>                    {/* Background with animated gradient */}
                    <Box
                        sx={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: `linear-gradient(45deg, ${getStatusColor(upload.status).color}20, ${getStatusColor(upload.status).color}40, ${getStatusColor(upload.status).color}20)`,
                            backgroundSize: "200% 200%",
                            animation: [REEL_STATUS.processing.value, REEL_STATUS.uploading.value].includes(upload.status) ? "gradientShift 3s ease-in-out infinite" : "none",
                            "@keyframes gradientShift": {
                                "0%": { backgroundPosition: "0% 50%" },
                                "50%": { backgroundPosition: "100% 50%" },
                                "100%": { backgroundPosition: "0% 50%" },
                            },
                        }}
                    />

                    {/* Thumbnail or placeholder */}
                    <Box
                        sx={{
                            position: "absolute",
                            top: "50%",
                            left: "50%",
                            transform: "translate(-50%, -50%)",
                            textAlign: "center",
                            zIndex: 2,
                        }}
                    >
                        <Box
                            sx={{
                                width: 80,
                                height: 80,
                                borderRadius: "50%",
                                backgroundColor: getStatusColor(upload.status).color,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                mb: 2,
                                position: "relative",
                                animation: upload.status === "uploading" ? "pulse 2s ease-in-out infinite" : "none",
                                "@keyframes pulse": {
                                    "0%": { transform: "scale(1)", opacity: 1 },
                                    "50%": { transform: "scale(1.1)", opacity: 0.8 },
                                    "100%": { transform: "scale(1)", opacity: 1 },
                                },
                            }}
                        >
                            {getStatusIcon()}
                            {upload.status === "uploading" && (
                                <CircularProgress
                                    variant="determinate"
                                    value={upload.progress}
                                    size={90}
                                    thickness={3}
                                    sx={{
                                        position: "absolute",
                                        color: "white",
                                        opacity: 0.8,
                                    }}
                                />
                            )}
                        </Box>

                        <Typography variant="h6" fontWeight={600} color="white" sx={{ textShadow: "0 2px 4px rgba(0,0,0,0.5)" }}>
                            {upload.status === "uploading" && `${Math.round(uploadProgress)}%`}
                            {upload.status === "paused" && "Paused"}
                            {upload.status === "completed" && "Completed"}
                            {upload.status === "error" && "Failed"}
                            {upload.status === "cancelled" && "Cancelled"}
                        </Typography>

                        {/* {upload.status === "uploading" && (
                            <Typography variant="caption" color="info" sx={{ opacity: 0.9, display: "block", mt: 1 }}>
                                {formatFileSize(uploadSpeed * 1024)}/s • {formatTime(remainingTime)} left
                            </Typography>
                        )} */}
                    </Box>

                    {/* Progress bar at bottom */}
                    {(upload.status === "uploading" || upload.status === "paused") && (
                        <LinearProgress
                            variant="determinate"
                            value={uploadProgress}
                            color="info"
                            sx={{
                                position: "absolute",
                                bottom: 0,
                                left: 0,
                                right: 0,
                                height: 6,
                                backgroundColor: "rgba(255, 255, 255, 0.2)",
                                "& .MuiLinearProgress-bar": {
                                    backgroundColor: "white",
                                    animation: upload.status === "uploading" ? "progressGlow 2s ease-in-out infinite" : "none",
                                    "@keyframes progressGlow": {
                                        "0%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                        "50%": { boxShadow: "0 0 20px rgba(255, 255, 255, 0.8)" },
                                        "100%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                    },
                                },
                            }}
                        />
                    )}

                    {/* Status badge */}
                    <Chip
                        label={upload.status.charAt(0).toUpperCase() + upload.status.slice(1)}
                        size="small"
                        sx={{
                            position: "absolute",
                            top: 12,
                            left: 12,
                            backgroundColor: getStatusColor(upload.status).color,
                            color: "white",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            animation: upload.status === "uploading" ? "bounce 1s ease-in-out infinite" : "none",
                            "@keyframes bounce": {
                                "0%, 100%": { transform: "translateY(0)" },
                                "50%": { transform: "translateY(-2px)" },
                            },
                        }}
                    />

                    {/* Close button */}
                    <IconButton
                        size="small"
                        onClick={() => removeUpload(upload.id)}
                        sx={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            backgroundColor: "rgba(0, 0, 0, 0.5)",
                            color: "white",
                            "&:hover": { backgroundColor: "rgba(0, 0, 0, 0.7)" },
                        }}
                    >
                        <Close sx={{ fontSize: 16 }} />
                    </IconButton>
                </Box>

                {/* Upload Info */}
                <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                        <VideoFile sx={{ color: "text.secondary", fontSize: 20 }} />
                        <Typography
                            variant="subtitle2"
                            fontWeight={600}
                            sx={{
                                flex: 1,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                            }}
                        >
                            {upload.name}
                        </Typography>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                            {formatFileSize(upload.file.size)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {upload.file.type}
                        </Typography>
                    </Box>

                    {/* Action buttons */}
                    <Box sx={{ display: "flex", gap: 1, justifyContent: "center" }}>
                        {/* {upload.status === "uploading" && (
                            <Tooltip title="Pause Upload">
                                <IconButton
                                    size="small"
                                    onClick={() => handleUploadAction(upload.id, "pause")}
                                    sx={{
                                        backgroundColor: "#ff9800",
                                        color: "white",
                                        "&:hover": { backgroundColor: "#f57c00" },
                                    }}
                                >
                                    <Pause sx={{ fontSize: 16 }} />
                                </IconButton>
                            </Tooltip>
                        )}

                        {upload.status === "paused" && (
                            <Tooltip title="Resume Upload">
                                <IconButton
                                    size="small"
                                    onClick={() => handleUploadAction(upload.id, "resume")}
                                    sx={{
                                        backgroundColor: "#4caf50",
                                        color: "white",
                                        "&:hover": { backgroundColor: "#388e3c" },
                                    }}
                                >
                                    <PlayCircle sx={{ fontSize: 16 }} />
                                </IconButton>
                            </Tooltip>
                        )} */}

                        {/* {upload.status === "error" && (
                            <Tooltip title="Retry Upload">
                                <IconButton
                                    size="small"
                                    onClick={() => handleUploadAction(upload.id, "retry")}
                                    sx={{
                                        backgroundColor: "#2196f3",
                                        color: "white",
                                        "&:hover": { backgroundColor: "#1976d2" },
                                    }}
                                >
                                    <Refresh sx={{ fontSize: 16 }} />
                                </IconButton>
                            </Tooltip>
                        )} */}

                        {/* {(upload.status === "uploading" || upload.status === "paused") && (
                            <Tooltip title="Cancel Upload">
                                <IconButton
                                    size="small"
                                    onClick={() => handleUploadAction(upload.id, "cancel")}
                                    sx={{
                                        backgroundColor: "#f44336",
                                        color: "white",
                                        "&:hover": { backgroundColor: "#d32f2f" },
                                    }}
                                >
                                    <Cancel sx={{ fontSize: 16 }} />
                                </IconButton>
                            </Tooltip>
                        )} */}

                        {upload.status === "completed" && (
                            <Tooltip title="Upload Complete">
                                <IconButton
                                    size="small"
                                    disabled
                                    sx={{
                                        backgroundColor: "#4caf50",
                                        color: "white",
                                    }}
                                >
                                    <CheckCircle sx={{ fontSize: 16 }} />
                                </IconButton>
                            </Tooltip>
                        )}
                    </Box>

                    {upload.error && (
                        <Typography variant="caption" color="error" sx={{ display: "block", mt: 1, textAlign: "center" }}>
                            {upload.error}
                        </Typography>
                    )}
                </CardContent>
            </Card>
        </Fade>
    )
}
export default UploadReelTile;
