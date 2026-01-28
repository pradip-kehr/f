import { useParams } from "react-router";
import { useCreateSection, } from "@/services/course";
import { Box, Chip, LinearProgress, ListItem, ListItemIcon, ListItemText, Typography, useTheme } from "@mui/material";
import { formatFileSize, getStatusColor, STATUS } from "@/util";
import { UploadingSection } from ".";
import { Close as CloseIcon, DragIndicator, } from "@mui/icons-material"
import { useEffect, useRef, useState } from "react";
import Uppy from "@uppy/core"
import XHRUpload from "@uppy/xhr-upload"
import { useVideoDetail } from "@/hooks/useVideoDetail";
import { COURSE_STATUS_VALUES } from "@/services/course/types";
import { getTypeIcon } from "@/components/common/getTypeIcon";

type Props = {
    section: UploadingSection
    removeUploadContent: (section_id: string, module_id: string) => void
}
const UploadSectionTile = ({ section: uploadSection, removeUploadContent }: Props) => {
    const theme = useTheme();
    const [section, setSection] = useState<UploadingSection>(uploadSection);
    const { id: course_id } = useParams<{ id: string }>();
    const { mutateAsync: createSection } = useCreateSection({ course_id: course_id || "" });
    const [uploadProgress, setUploadProgress] = useState(0)
    const uploadStartTimeRef = useRef<number | null>(null);
    const { duration } = useVideoDetail(section.file)
    const durationRef = useRef<number | null>(duration);
    useEffect(() => {
        durationRef.current = duration;
    }, [duration])
    const [uppy] = useState(() => new Uppy({
        restrictions: {
            maxNumberOfFiles: 1,
            // allowedFileTypes: ['video/*'],
        },
        autoProceed: true,
    }).use(XHRUpload, {
        endpoint: section.uploadSectionUrl || "",
        method: 'PUT',
        formData: false,
        headers: {
            'Content-Type': section?.file?.type || "",
            'Content-MD5': section?.hash || "",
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
        setSection({ ...uploadSection, status: STATUS.uploading.value });
    }, [uploadSection])
    useEffect(() => {
        uppy.on('upload', () => {
            setUploadProgress(0); // Reset progress
            uploadStartTimeRef.current = Date.now();
        });
        uppy.on("upload-error", () => {
            console.log("error")
            handleUploadAction("error");
        })
        uppy.on('upload-progress', (_file, progress) => {
            // const now = Date.now();
            // const elapsed = (now - (uploadStartTimeRef.current ?? now)) / 1000; // seconds

            // const bytesUploaded = progress?.bytesUploaded;
            // const bytesTotal = progress?.bytesTotal || 1;

            // const speed = bytesUploaded / (elapsed || 1); // bytes/sec
            // const remaining = (bytesTotal - bytesUploaded) / (speed || 1); // seconds
            const percent = (progress.bytesUploaded / (progress.bytesTotal || 0)) * 100;
            setUploadProgress(percent);

        });
        uppy.on('complete', (result) => {
            console.log('Upload complete:', result);
            if ((result?.failed?.length || 0) <= 0 && (result?.successful?.length || 0) > 0) {
                saveDetails();
            }
        });
        return () => {
            uppy.clear();
        };
    }, [uppy]);
    const handleUploadAction = (action: "pause" | "resume" | "cancel" | "retry" | 'completed' | 'error') => {
        setSection(value => {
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
                    return { ...value, status: "uploading", progress: 0, error: undefined }
                case "completed":
                    return { ...value, status: "completed", progress: 0, error: undefined }
                case "error":
                    return { ...value, status: "error", progress: 0, error: undefined }

                default:
                    return value
            }
        })

    }
    const saveDetails = () => {
        const data = {
            module_id: section?.module_id,
            title: section?.title,
            duration: durationRef?.current || 0,
            description: section?.description,
            type: section?.type,
            source: section?.source,
            order: section?.order,
            status: section?.status,
            questions: section?.questions,
            task_type: section?.task_type,
            task_interval: section?.task_interval,
            task_count: section?.task_count,
            referral_count: section?.referral_count,
        }
        createSection(data).then((res) => {
            if (!res) {
                handleUploadAction("error");
            } else {
                removeUploadContent(section.id || "", section?.module_id);
                handleUploadAction("completed");
            }
        }).catch((error) => {
            console.error("Error", error)
            handleUploadAction("error");
        });
    }
    useEffect(() => {
        if (section?.file && uppy?.getFiles()?.length <= 0)
            uppy.addFile(section?.file)
    }, [section])
    const removeUpload = () => {
        uppy.clear()
        removeUploadContent(section.id || "", section?.module_id);
    }
    return (
        <ListItem
            sx={{
                py: 2,
                px: 0,
                background: `linear-gradient(45deg, ${getStatusColor(section.status).color}20, ${getStatusColor(section.status).color}40, ${getStatusColor(section.status).color}20)`,
                backgroundSize: "200% 200%",
                animation: [COURSE_STATUS_VALUES.processing.value, COURSE_STATUS_VALUES.uploading.value].includes(section.status) ? "gradientShift 3s ease-in-out infinite" : "none",
                "@keyframes gradientShift": {
                    "0%": { backgroundPosition: "0% 50%" },
                    "50%": { backgroundPosition: "100% 50%" },
                    "100%": { backgroundPosition: "0% 50%" },
                },
                borderRadius: 2,
                border: `1px solid ${getStatusColor(section.status)}`,
            }}
        >
            <ListItemIcon>
                <DragIndicator sx={{ color: "text.disabled", mr: 1 }} />
                {getTypeIcon(section.type)}
            </ListItemIcon>
            <ListItemText
                primary={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {section.title}
                        </Typography>
                        <Chip
                            label={section.status}
                            size="small"
                            sx={{
                                backgroundColor: getStatusColor(section.status).color,
                                textTransform: "capitalize",
                                color: "white"
                            }}
                        />
                    </Box>
                }
                secondary={
                    <Box>
                        <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                {formatFileSize(section?.file?.size || 0)}
                            </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ flexGrow: 1 }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={uploadProgress}
                                    sx={{
                                        height: 6,
                                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                                        "& .MuiLinearProgress-bar": {
                                            backgroundColor: theme.palette.primary.main,
                                            animation: section.status === "uploading" ? "progressGlow 2s ease-in-out infinite" : "none",
                                            "@keyframes progressGlow": {
                                                "0%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                                "50%": { boxShadow: "0 0 20px rgba(255, 255, 255, 0.8)" },
                                                "100%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                            },
                                        },
                                    }}
                                />
                            </Box>
                            <Typography
                                variant="body2"
                                sx={{ minWidth: 40, color: '#f44336', fontWeight: 600, cursor: "pointer" }}
                                onClick={removeUpload}
                            >
                                <CloseIcon />
                            </Typography>
                        </Box>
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
        </ListItem >
    )
}
export default UploadSectionTile;
