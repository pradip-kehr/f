import type React from "react"
import { useState, useEffect } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    Avatar,
    Grid,
    Chip,
    IconButton,
    Tab,
    Tabs,
    useTheme,
    useMediaQuery,
    Badge,
    CardMedia,
    alpha,
} from "@mui/material"
import { useNavigate, useParams } from "react-router"
import LikeTab from "./like/like-tab"
import CommentTab from "./comment/comment-tab"
import ViewTab from "./view-tab"
import { useGetReelById } from "@/services/reel"
import { REEL_VISIBILITY, ReelDataType } from "@/services/reel/type"
import { formatDate, formatNumber, getStatusColor, STATUS } from "@/util"
import ReelSkeleton from "./loader"
import VideoPlayer from "../video-dialog"
import AddEditModal from "../add/AddEditModal"
import DeleteModal from "../delete-modal"
import ReportTab from "./report/ReportTab"
import ChallengeReelTab from "./challenge-reel/ChallengeReelTab"

import Flag from "@mui/icons-material/Flag"
import Edit from "@mui/icons-material/Edit"
import Delete from "@mui/icons-material/Delete"
import Comment from "@mui/icons-material/Comment"
import Favorite from "@mui/icons-material/Favorite"
import ArrowBack from "@mui/icons-material/ArrowBack"
import PlayArrow from "@mui/icons-material/PlayArrow"
import Visibility from "@mui/icons-material/Visibility"
import EmojiEvents from "@mui/icons-material/EmojiEvents"

export const ReelDetails = () => {
    const navigate = useNavigate()
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down("md"))
    const [reel, setReel] = useState<ReelDataType | null>(null)
    const [currentTab, setCurrentTab] = useState(0)
    const { id } = useParams()
    const { data: reelDetails, isPending, } = useGetReelById(id || "")
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false)
    const [isReelEditOpen, setIsReelEditOpen] = useState(false);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [playVideoDetails, setPlayVideoDetails] = useState<{ name: string, video_sign_url: string }>({ name: "", video_sign_url: "" });
    const [status, setStatus] = useState<string>('');
    useEffect(() => {
        if (reelDetails?.data?.id) {
            setReel(reelDetails?.data);
            if (reelDetails?.data?.status === STATUS.active.value && reelDetails?.data?.visibility !== REEL_VISIBILITY.public.value) {
                setStatus(reelDetails?.data?.visibility || reelDetails?.data?.status);
            } else {
                setStatus(reelDetails?.data?.status);
            }
        }
    }, [reelDetails])

    const TabPanel = ({ children, value, index }: { children: React.ReactNode; value: number; index: number }) => (
        <div hidden={value !== index}>{value === index && <Box sx={{ pt: 3 }}>{children}</Box>}</div>
    )

    const handleViewReel = (reel?: ReelDataType | null) => {
        if (!reel) return;
        setPlayVideoDetails({ name: reel?.name || "", video_sign_url: reel?.video_sign_url || "" });
        setIsVideoPlayerOpen(true)
    }
    return (
        <Box sx={{ p: 3, maxWidth: "100%", mx: "auto" }}>
            {/* Header */}

            <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                <IconButton
                    onClick={() => navigate('/reels')}
                    sx={{
                        mr: 2,
                        backgroundColor: theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.08)",
                        "&:hover": {
                            backgroundColor: theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.12)",
                        },
                    }}
                >
                    <ArrowBack />
                </IconButton>
                <Box>
                    <Typography variant="h4" fontWeight={700} color="text.primary">
                        Reel Details
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Detailed analytics and user interactions
                    </Typography>
                </Box>
            </Box>
            {isPending ? <ReelSkeleton /> : <Grid container spacing={3}>
                {/* Video Player Section */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                            backdropFilter: "blur(20px)",
                            border: `1px solid ${theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.1)"}`,
                            position: "sticky",
                            top: 20,
                        }}
                    >
                        {/* Video */}
                        <Box sx={{ position: "relative", aspectRatio: "14/14", overflow: "hidden", textAlign: "center" }}>
                            <CardMedia
                                component="img"
                                image={reel?.thumbnail}
                                alt={reel?.name}
                                sx={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                }}
                            />

                            <Box
                                sx={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: "rgba(0, 0, 0, 0.3)",
                                    opacity: 0,
                                    transition: "opacity 0.3s ease",
                                    cursor: "pointer",
                                    "&:hover": { opacity: 1 },
                                }}
                                onClick={() => handleViewReel(reel)}
                            >
                                <IconButton
                                    sx={{
                                        backgroundColor: "rgba(255, 255, 255, 0.9)",
                                        color: "primary.main",
                                        "&:hover": { backgroundColor: "white" },
                                        width: 40,
                                        height: 40,
                                    }}

                                >
                                    <PlayArrow sx={{ fontSize: 24 }} />
                                </IconButton>
                            </Box>
                            <Chip
                                label={status}
                                size="small"
                                sx={{
                                    position: "absolute",
                                    top: 12,
                                    left: 12,
                                    backgroundColor:getStatusColor(STATUS[status as keyof typeof STATUS]?.value),
                                    fontSize: "0.75rem",
                                    textTransform: "capitalize",
                                    zIndex: 10
                                }}
                            />
                            {reel?.is_challenge && <Chip
                                label={"Challenge"}
                                size="small"
                                sx={{
                                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                    color: "white",
                                    fontWeight: 600,
                                    position: "absolute",
                                    top: 12,
                                    right: 12,
                                }}
                            />}
                        </Box>
                        {/* Video Info */}
                        <CardContent sx={{ p: 3 }}>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                                {reel?.category ? <Chip
                                    label={reel?.category}
                                    size="small"
                                    sx={{
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        color: "primary.main",
                                        fontWeight: 600,
                                    }}
                                /> : <div></div>}
                                <div>
                                    <IconButton onClick={() => {
                                        setIsReelEditOpen(true);
                                    }} >
                                        <Edit />
                                    </IconButton>
                                    <IconButton onClick={() => {
                                        setIsDeleteConfirmOpen(true);
                                    }}>
                                        <Delete sx={{ mr: 1 }} color="error" />
                                    </IconButton>
                                </div>
                            </Box>
                            <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                                {reel?.name}
                            </Typography>

                            {/* Creator Info */}
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                <Avatar src={reel?.creator?.user_profile || "./default-profile-image.png"} sx={{ width: 40, height: 40 }} />
                                <Box>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                        <Typography variant="subtitle2" fontWeight={600}>
                                            {reel?.creator?.first_name || ''} {reel?.creator?.last_name || ""}
                                        </Typography>
                                        <Box
                                            sx={{
                                                width: 16,
                                                height: 16,
                                                borderRadius: "50%",
                                                backgroundColor: "#1da1f2",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <Typography sx={{ color: "white", fontSize: "0.6rem" }}>✓</Typography>
                                        </Box>
                                    </Box>
                                    <Typography variant="caption" color="text.secondary">
                                        {reel?.creator?.display_name}
                                    </Typography>
                                </Box>
                            </Box>

                            {/* Stats Grid */}
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                {[
                                    // { label: "Views", value: formatNumber(reel?.total_views || 0), icon: Visibility, color: "#667eea" },
                                    { label: "Likes", value: formatNumber(reel?.total_likes || 0), icon: Favorite, color: "#e53e3e" },
                                    { label: "Comments", value: formatNumber(reel?.total_comments || 0), icon: Comment, color: "#38b2ac" },
                                ].map((stat) => (
                                    <Grid size={{ xs: 6 }} key={stat.label}>
                                        <Box
                                            sx={{
                                                p: 2,
                                                borderRadius: 2,
                                                backgroundColor: `${stat.color}10`,
                                                textAlign: "center",
                                            }}
                                        >
                                            <stat.icon sx={{ color: stat.color, mb: 1 }} />
                                            <Typography variant="h6" fontWeight={700} color="text.primary">
                                                {stat.value}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {stat.label}
                                            </Typography>
                                        </Box>
                                    </Grid>
                                ))}
                            </Grid>

                            {/* Tags */}
                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
                                {(reel?.tags || "").split(",")?.map((tag: string) => {
                                    if (!tag) return null;
                                    return (
                                        <Chip
                                            key={tag}
                                            label={tag?.startsWith("#") ? tag : `#${tag}`}
                                            size="small"
                                            sx={{
                                                fontSize: "0.75rem",
                                                backgroundColor:
                                                    theme.palette.mode === "light" ? "rgba(102, 126, 234, 0.1)" : "rgba(102, 126, 234, 0.2)",
                                                color: "#667eea",
                                            }}
                                        />
                                    )

                                })}
                            </Box>

                            {/* Description */}
                            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                                {reel?.description || ""}
                            </Typography>

                            {/* Created Date */}
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
                                Created: {reel?.createdAt ? formatDate(reel?.createdAt) : ""}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Details Section */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                            backdropFilter: "blur(20px)",
                            border: `1px solid ${theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.1)"}`,
                        }}
                    >
                        {/* Tabs */}
                        <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
                            <Tabs
                                value={currentTab}
                                onChange={(_, newValue) => setCurrentTab(newValue)}
                                variant={isMobile ? "scrollable" : "standard"}
                                scrollButtons="auto"
                                sx={{
                                    px: 3,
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
                                <Tab
                                    label={
                                        <Badge badgeContent={reel?.total_comments || 0} color="primary" max={999}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Comment />
                                                Comments
                                            </Box>
                                        </Badge>
                                    }
                                />
                                <Tab
                                    label={
                                        <Badge badgeContent={reel?.total_likes || 0} color="error" max={999}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Favorite />
                                                Likes
                                            </Box>
                                        </Badge>
                                    }
                                />

                                <Tab
                                    label={
                                        <Badge badgeContent={reel?.total_views || 0} color="success" max={999}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Visibility />
                                                Views
                                            </Box>
                                        </Badge>
                                    }
                                />
                                <Tab
                                    label={
                                        <Badge badgeContent={reel?.total_reports || 0} color="warning" max={999}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Flag />
                                                Reports
                                            </Box>
                                        </Badge>
                                    }
                                />
                                {reel?.is_challenge && <Tab
                                    label={
                                        <Badge badgeContent={reel?.challenge_reels_count || 0} color="secondary" max={999}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <EmojiEvents />
                                                Challenge Reels
                                            </Box>
                                        </Badge>
                                    }
                                />}
                            </Tabs>
                        </Box>
                        {/* Tab Panels */}
                        <Box sx={{ px: 2, pb: 3 }}>
                            {/* Comments Tab */}
                            <TabPanel value={currentTab} index={0}>
                                <CommentTab reel_id={reelDetails?.data?.id || ""} />
                            </TabPanel>

                            {/* Likes Tab */}
                            <TabPanel value={currentTab} index={1}>
                                <LikeTab reel_id={reelDetails?.data?.id} />
                            </TabPanel>

                            <TabPanel value={currentTab} index={2}>
                                <ViewTab reel_id={reelDetails?.data?.id || ""} />
                            </TabPanel>

                            <TabPanel value={currentTab} index={3} >
                                <ReportTab reel_id={reelDetails?.data?.id || ""} />
                            </TabPanel>

                            <TabPanel value={currentTab} index={4}>
                                <ChallengeReelTab reel={reelDetails?.data} handleViewReel={handleViewReel} />
                            </TabPanel>
                        </Box>
                    </Card>
                </Grid>
            </Grid>}
            <VideoPlayer isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={playVideoDetails} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
            <AddEditModal isAddEditOpen={isReelEditOpen} setIsAddEditOpen={setIsReelEditOpen} selectedReel={reel} setSelectedReel={setReel} />
            <DeleteModal isDeleteConfirmOpen={isDeleteConfirmOpen} selectedReel={reel} setIsDeleteConfirmOpen={setIsDeleteConfirmOpen} setSelectedReel={setReel} />
        </Box>
    )
}
