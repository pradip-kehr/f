import { ReelDataType } from "@/services/reel/type"
import { alpha, Avatar, Box, Card, CardContent, Chip, CircularProgress, Fade, Grid, IconButton, Skeleton, Typography, useTheme } from "@mui/material"

import Loop from "@mui/icons-material/Loop"
import MoreVert from "@mui/icons-material/MoreVert"
import HourglassEmpty from "@mui/icons-material/HourglassEmpty"

type Props = {
    reel: ReelDataType
    handleMenuOpen: (event: React.MouseEvent<HTMLElement>, reelId: ReelDataType) => void
}
const ProcessingTile = ({ reel, handleMenuOpen }: Props) => {
    const stageInfo = { label: "Processing", icon: Loop, color: "#607d8b" }
    const theme = useTheme()
    return (
        <Grid size={{ xs: 10, sm: 5, md: 3, lg: 2 }} key={reel.id}>
            <Fade in timeout={300}>
                <Card
                    sx={{
                        borderRadius: 3,
                        overflow: "hidden",
                        background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                        backdropFilter: "blur(20px)",
                        border: `2px solid ${stageInfo.color}`,
                        transition: "all 0.3s ease",
                        position: "relative",
                        "&:hover": {
                            transform: "translateY(-4px)",
                            boxShadow: `0 12px 40px ${stageInfo.color}40`,
                        },
                    }}
                >
                    {/* Processing Preview */}
                    <Box sx={{ position: "relative", aspectRatio: "8/14", overflow: "hidden" }}>
                        {/* Animated Background */}
                        <Box
                            sx={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                background: `linear-gradient(45deg, ${stageInfo.color}15, ${stageInfo.color}25, ${stageInfo.color}15)`,
                                backgroundSize: "200% 200%",
                                animation: "gradientShift 4s ease-in-out infinite",
                                "@keyframes gradientShift": {
                                    "0%": { backgroundPosition: "0% 50%" },
                                    "50%": { backgroundPosition: "100% 50%" },
                                    "100%": { backgroundPosition: "0% 50%" },
                                },
                            }}
                        />

                        {/* Skeleton Placeholder */}
                        <Box
                            sx={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                display: "flex",
                                flexDirection: "column",
                                gap: 1,
                                p: 2,
                            }}
                        >
                            <Skeleton
                                variant="rectangular"
                                width="100%"
                                sx={{
                                    borderRadius: 2,
                                    animation: "pulse 2s ease-in-out infinite",
                                    "@keyframes pulse": {
                                        "0%": { opacity: 0.3 },
                                        "50%": { opacity: 0.6 },
                                        "100%": { opacity: 0.3 },
                                    },
                                }}
                            />
                            <Skeleton variant="text" width="80%" height={20} />
                            <Skeleton variant="text" width="60%" height={16} />
                        </Box>

                        {/* Processing Icon */}
                        <Box
                            sx={{
                                position: "absolute",
                                top: "50%",
                                left: "50%",
                                transform: "translate(-50%, -50%)",
                                textAlign: "center",
                                zIndex: 3,
                            }}
                        >
                            <Box
                                sx={{
                                    width: 60,
                                    height: 60,
                                    borderRadius: "50%",
                                    backgroundColor: stageInfo.color,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    mb: 1,
                                    position: "relative",
                                    animation: "rotate 3s linear infinite",
                                    "@keyframes rotate": {
                                        "0%": { transform: "rotate(360deg)" },
                                        "100%": { transform: "rotate(0deg)" },
                                    },
                                }}
                            >
                                <stageInfo.icon sx={{ color: "white", fontSize: 28 }} />
                                <CircularProgress
                                    variant="determinate"
                                    value={0}
                                    size={70}
                                    thickness={3}
                                    sx={{
                                        position: "absolute",
                                        color: "white",
                                        opacity: 0.8,
                                    }}
                                />
                            </Box>
                        </Box>

                        {/* Processing Stage Badge */}
                        <Chip
                            label={stageInfo.label}
                            size="small"
                            sx={{
                                position: "absolute",
                                top: 6,
                                left: 6,
                                backgroundColor: stageInfo.color,
                                color: "white",
                                fontSize: "0.65rem",
                                height: 18,
                                fontWeight: 600,
                                animation: "bounce 2s ease-in-out infinite",
                                "@keyframes bounce": {
                                    "0%, 100%": { transform: "translateY(0)" },
                                    "50%": { transform: "translateY(-2px)" },
                                },
                            }}
                        />
                        <IconButton
                            sx={{
                                position: "absolute",
                                top: 6,
                                right: 6,
                                backgroundColor: "rgba(255, 255, 255, 0.9)",
                                "&:hover": { backgroundColor: "white" },
                                width: 28,
                                height: 28,
                            }}
                            onClick={(e) => handleMenuOpen(e, reel)}
                        >
                            <MoreVert sx={{ fontSize: 16 }} />
                        </IconButton>
                    </Box>
                    {/* Content */}
                    <CardContent sx={{ p: 1.5 }}>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                            {reel?.category && <Chip
                                label={reel?.category}
                                size="small"
                                sx={{
                                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                    color: "primary.main",
                                    fontWeight: 600,
                                }}
                            />}
                        </Box>
                        <Typography
                            variant="subtitle1"
                            fontWeight={600}
                            sx={{
                                mb: 1,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                fontSize: "0.9rem",
                                lineHeight: 1.3,
                            }}
                        >
                            {reel.name}
                        </Typography>

                        {/* Creator Info */}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                            <Avatar src={reel?.creator?.user_profile || "./default-profile-image.png"} sx={{ width: 20, height: 20 }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.75rem" }}>
                                {reel?.creator?.first_name || ""} {reel?.creator?.last_name || ""}
                            </Typography>
                            <Box
                                sx={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: "50%",
                                    backgroundColor: "#1da1f2",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <Typography sx={{ color: "white", fontSize: "0.5rem" }}>✓</Typography>
                            </Box>
                        </Box>

                        {/* Processing Status */}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                            <HourglassEmpty sx={{ fontSize: 14, color: stageInfo.color }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.7rem" }}>
                                Processing video...
                            </Typography>
                        </Box>

                        {/* Tags */}
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                            {reel?.tags?.split(",").slice(0, 2).map((tag) => (
                                <Chip
                                    key={tag}
                                    label={`${tag}`}
                                    size="small"
                                    sx={{
                                        fontSize: "0.6rem",
                                        height: 16,
                                        backgroundColor: `${stageInfo.color}20`,
                                        color: stageInfo.color,
                                    }}
                                />
                            ))}
                            {reel.tags.length > 2 && (
                                <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.6rem" }}>
                                    +{reel.tags.length - 2} more
                                </Typography>
                            )}
                        </Box>

                    </CardContent>
                </Card>
            </Fade>
        </Grid>
    )
}
export default ProcessingTile;
