import { Box, Card, Chip, Fade, Grid, LinearProgress, Typography, useTheme } from '@mui/material';
import VideoFile from '@mui/icons-material/VideoFile';
import { formatFileSize, getStatusColor, STATUS, } from '@/util';
type Props = {
    uploadFile: File | undefined
    status?: string
    progress?: number;
    removeUploadContent?: () => void
}
const UploadCourseIntroTile = ({ uploadFile, progress: progress, status }: Props) => {
    const theme = useTheme();
    return (
        <Grid size={{ xs: 12 }}>
            <Fade in timeout={500}>
                <Card
                    sx={{
                        borderRadius: 3,
                        overflow: "hidden",
                        border: `2px solid ${theme.palette.primary.main}`,
                        background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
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
                            <VideoFile sx={{ fontSize: 40, color: "text.secondary" }} />
                        </Box>

                        {/* File Info */}
                        <Box sx={{ flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
                            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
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
                                        {uploadFile?.name}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {formatFileSize(uploadFile?.size || 0)} • {uploadFile?.type}
                                    </Typography>
                                </Box>
                            </Box>

                            {/* File Status */}
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
                                <Chip
                                    label={status}
                                    size="small"
                                    sx={{
                                        color: getStatusColor(status).color,
                                        backgroundColor: getStatusColor(status).backgroundColor,
                                        fontWeight: 600,
                                        animation: "pulse 2s ease-in-out infinite"
                                    }}
                                />
                                <Chip
                                    label={`${progress}%`}
                                    size="small"
                                    sx={{
                                        color: getStatusColor(STATUS.pending.value).color,
                                        backgroundColor: getStatusColor(STATUS.pending.value).backgroundColor,
                                        fontWeight: 600,
                                        animation: "pulse 2s ease-in-out infinite"
                                    }}
                                />
                            </Box>
                            <Box sx={{ flexGrow: 1, backgroundColor: "rgba(255, 255, 255, 0.2)" }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={progress}
                                    sx={{
                                        height: 6,
                                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                                        "& .MuiLinearProgress-bar": {
                                            backgroundColor: theme.palette.primary.main,
                                            animation: "progressGlow 2s ease-in-out infinite",
                                            "@keyframes progressGlow": {
                                                "0%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                                "50%": { boxShadow: "0 0 20px rgba(255, 255, 255, 0.8)" },
                                                "100%": { boxShadow: "0 0 5px rgba(255, 255, 255, 0.5)" },
                                            },
                                        },
                                    }}
                                />
                            </Box>
                            {/* File Actions */}
                            <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                            </Box>
                        </Box>
                    </Box>
                </Card>
            </Fade>
        </Grid>
    );
};

export default UploadCourseIntroTile;
