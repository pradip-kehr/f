import { useRef, useState } from "react"
import { toast } from "react-toastify"
import { UseMutateAsyncFunction } from "@tanstack/react-query"
import {
    Box,
    Button,
    Card,
    Chip,
    CircularProgress,
    Fade,
    Grid,
    IconButton,
    Tooltip,
    Typography,
    useTheme,
} from "@mui/material"
import { getFileExtension, removeFileExtension } from "@thirteen-13/string-utility"
import { formatFileSize, hashFileMD5, validateFileType } from "@/util"
import "@uppy/core/dist/style.min.css"
import "@uppy/dashboard/dist/style.min.css"

import Clear from "@mui/icons-material/Clear"
import Image from "@mui/icons-material/Image"
import Article from "@mui/icons-material/Article"
import VideoFile from "@mui/icons-material/VideoFile"
import FileUpload from "@mui/icons-material/FileUpload"
import Headphones from "@mui/icons-material/Headphones"
import CheckCircle from "@mui/icons-material/CheckCircle"
import CloudUpload from "@mui/icons-material/CloudUpload"
import DeleteOutline from "@mui/icons-material/DeleteOutline"

type Props = {
    generateVideoUploadUrl: UseMutateAsyncFunction<
        | {
            file_path: string // return type
            signedUrl: string
        }
        | undefined,
        Error,
        {
            // input type
            name?: string
            content_type?: string
            file_type?: string
            hash?: string
        },
        unknown
    >
    setUploadFile: React.Dispatch<React.SetStateAction<{ file?: File, hash?: string } | undefined>>
    uploadFile: { file?: File, hash?: string } | undefined
    generateSignUrlLoader: boolean
    accept_file_types?: string
    file_name_prefix?: string
}
const VideoPicker = ({
    generateVideoUploadUrl,
    setUploadFile,
    generateSignUrlLoader,
    uploadFile,
    accept_file_types,
    file_name_prefix,
}: Props) => {
    const theme = useTheme()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [generateUrlError, setGenerateUrlError] = useState<boolean>()
    const handleVideoUpload = () => {
        fileInputRef.current?.click()
    }

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (accept_file_types && file?.type && !validateFileType(file.type, accept_file_types)) {
            toast.error(file?.type + " is invalid file type. Please upload a file of type " + accept_file_types)
            return
        }
        if (!!file?.name && !!file?.type) {
            setUploadFile(prev => ({ ...prev, file: file }));
            hashFileMD5(file).then((hash) => {
                console.log("hash", hash)
                setUploadFile(prev => ({ ...prev, hash }))
                generateVideoUploadUrl({
                    name: file_name_prefix ? file_name_prefix : removeFileExtension(file.name),
                    content_type: file.type,
                    file_type: getFileExtension(file?.name),
                    hash
                })
                    .then((res) => {
                        if (!res?.signedUrl) {
                            setGenerateUrlError(true)
                        }
                        setGenerateUrlError(false)
                    })
                    .catch(() => {
                        setGenerateUrlError(true)
                    })
            });
        }
    }

    const handleRemoveFile = () => {
        setUploadFile(undefined)
    }

    return (
        <Grid size={{ xs: 12 }}>
            {!uploadFile ? (
                <Box
                    sx={{
                        border: `2px dashed ${theme.palette.divider}`,
                        borderRadius: 2,
                        p: 4,
                        textAlign: "center",
                        cursor: "pointer",
                        transition: "all 0.3s ease",
                        "&:hover": {
                            borderColor: "primary.main",
                            backgroundColor:
                                theme.palette.mode === "light"
                                    ? "rgba(102, 126, 234, 0.05)"
                                    : "rgba(102, 126, 234, 0.1)",
                        },
                    }}
                    onClick={handleVideoUpload}
                >
                    <CloudUpload sx={{ fontSize: 48, color: "text.secondary", mb: 2 }} />
                    <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>
                        Upload
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Click to select or drag and drop your file
                    </Typography>
                </Box>
            ) : (
                <Fade in timeout={500}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            border: `2px solid ${theme.palette.primary.main}`,
                            background:
                                theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                            backdropFilter: "blur(20px)",
                            transition: "all 0.3s ease",
                            "&:hover": {
                                transform: "translateY(-4px)",
                                boxShadow: `0 12px 40px ${theme.palette.primary.main}40`,
                            },
                        }}
                    >
                        <Box sx={{ display: "flex", p: 2, gap: 2 }}>
                            {/* Video Preview */}
                            <Box
                                sx={{
                                    position: "relative",
                                    width: 120,
                                    height: 160,
                                    borderRadius: 2,
                                    overflow: "hidden",
                                    backgroundColor: theme.palette.grey[100],
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                {
                                    generateSignUrlLoader ? (
                                        <Box sx={{ textAlign: "center" }}>
                                            <CircularProgress
                                                size={40}
                                                sx={{
                                                    color: theme.palette.primary.main,
                                                    animation: "pulse 2s ease-in-out infinite",
                                                    "@keyframes pulse": {
                                                        "0%": { opacity: 1 },
                                                        "50%": { opacity: 0.5 },
                                                        "100%": { opacity: 1 },
                                                    },
                                                }}
                                            />
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                sx={{ display: "block", mt: 1 }}
                                            >
                                                Processing...
                                            </Typography>
                                        </Box>
                                    ) : (
                                        getTypeIcon(uploadFile?.file?.type)
                                    )
                                }
                            </Box>

                            {/* File Info */}
                            <Box sx={{ flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
                                <Box
                                    sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}
                                >
                                    <Box sx={{ flex: 1, mr: 1 }}>
                                        <Typography
                                            variant="h6"
                                            fontWeight={600}
                                            sx={{
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                                mb: 0.5,
                                                width: "500px",
                                            }}
                                        >
                                            {uploadFile?.file?.name}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {formatFileSize(uploadFile?.file?.size || 0)} • {uploadFile?.file?.type}
                                        </Typography>
                                    </Box>

                                    <Tooltip title="Remove File">
                                        <IconButton
                                            size="small"
                                            onClick={handleRemoveFile}
                                            sx={{
                                                backgroundColor: theme.palette.error.main,
                                                color: "white",
                                                "&:hover": {
                                                    backgroundColor: theme.palette.error.dark,
                                                    transform: "scale(1.1)",
                                                },
                                                transition: "all 0.2s ease",
                                            }}
                                        >
                                            <DeleteOutline sx={{ fontSize: 18 }} />
                                        </IconButton>
                                    </Tooltip>
                                </Box>

                                {/* File Status */}
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
                                    {generateSignUrlLoader ? (
                                        <>
                                            <CircularProgress size={16} />
                                            <Typography variant="caption" color="text.secondary">
                                                Processing file...
                                            </Typography>
                                        </>
                                    ) : generateUrlError ? (
                                        <>
                                            <Clear sx={{ fontSize: 16, color: "error.main" }} />
                                            <Typography variant="caption" color="error.main" fontWeight={600}>
                                                Error while processing. upload again.
                                            </Typography>
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle sx={{ fontSize: 16, color: "success.main" }} />
                                            <Typography variant="caption" color="success.main" fontWeight={600}>
                                                Ready to upload
                                            </Typography>
                                        </>
                                    )}
                                </Box>

                                {/* File Actions */}
                                <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<FileUpload />}
                                        onClick={handleVideoUpload}
                                        sx={{
                                            textTransform: "none",
                                            borderRadius: 2,
                                            fontSize: "0.75rem",
                                        }}
                                    >
                                        Replace
                                    </Button>
                                    <Chip
                                        label={
                                            generateSignUrlLoader ? "Processing" : generateUrlError ? "Error" : "Ready"
                                        }
                                        size="small"
                                        color={
                                            generateSignUrlLoader ? "warning" : generateUrlError ? "error" : "success"
                                        }
                                        sx={{
                                            fontWeight: 600,
                                            animation: generateSignUrlLoader ? "pulse 2s ease-in-out infinite" : "none",
                                        }}
                                    />
                                </Box>
                            </Box>
                        </Box>
                    </Card>
                </Fade>
            )}
            <input
                ref={fileInputRef}
                type="file"
                accept={accept_file_types || "video/*"}
                style={{ display: "none" }}
                onChange={handleFileChange}
            />
        </Grid>
    )
}

export default VideoPicker
const getTypeIcon = (type?: string) => {
    switch (true) {
        case type?.includes("video"):
            return <VideoFile sx={{ fontSize: 40, color: "text.secondary" }} />
        case type?.includes("audio"):
            return <Headphones sx={{ fontSize: 40, color: "text.secondary" }} />
        case type?.includes("image"):
            return <Image sx={{ fontSize: 40, color: "text.secondary" }} />
        default:
            return <Article />
    }
}
