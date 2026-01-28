import React, { useState } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    Button,
    Grid,
    Chip,
    Avatar,
    IconButton,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    useTheme,
    alpha,
    Link,
    Skeleton,
    Stack,
    InputAdornment,
    CircularProgress,
    Tooltip,
} from "@mui/material"
import { useNavigate, useParams, Link as RouterLink } from "react-router"
import { DEFAULT_LIMIT, formatDate, getStatusColor, STATUS } from "@/util"

import useDebounce from "@/hooks/useDebounce"
import { AddChallengeReel } from "./add-reel"
import { UpdateChallengeDetails } from "../add-edit/update-challenge"
import ChallengeDetailsSkeleton from "./header-skeleton"
import UploadChallengeReelLoader from "./upload-challenge-reel-loader"
import DeleteChallengeModel from "./DeleteChallengeModal"

import {
    useChangeChallengeReelStatus,
    useGetChallengeById,
    useGetChallengeReelStats,
    useGetReelByChallengeId,
} from "@/services/challenges"
import { REEL_VISIBILITY, ReelDataType, UploadState } from "@/services/reel/type"

import VideoPlayer from "@/components/reel/video-dialog"
import DotUpDownLoader from "@/components/common/dot-loader"
import CustomPagination from "@/components/common/CustomPagination"

import Edit from "@mui/icons-material/Edit"
import Add from "@mui/icons-material/Add"
import Search from "@mui/icons-material/Search"
import Cancel from "@mui/icons-material/Cancel"
import Delete from "@mui/icons-material/Delete"
import Person from "@mui/icons-material/Person"
import ThumbUp from "@mui/icons-material/ThumbUp"
import Comment from "@mui/icons-material/Comment"
import ArrowBack from "@mui/icons-material/ArrowBack"
import PlayCircle from "@mui/icons-material/PlayCircle"
import Visibility from "@mui/icons-material/Visibility"
import CheckCircle from "@mui/icons-material/CheckCircle"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import AutoAwesome from "@mui/icons-material/AutoAwesome"
import VideoLibrary from "@mui/icons-material/VideoLibrary"
import AdminPanelSettings from "@mui/icons-material/AdminPanelSettings"
import { useAppSelector } from "@/hooks/reduxHooks"

const stageInfo = { label: STATUS.processing.value, color: "#607d8b" }
const ChallengeDetail = () => {
    const theme = useTheme()
    const navigate = useNavigate()
    const { id } = useParams<{ id: string }>()

    const [page, setPage] = useState(1)
    const [status, setStatus] = useState<string>("")
    const [searchQuery, setSearchQuery] = useState("")
    const [reelType, setReelType] = useState<string>("all")
    const [pageSize, setRowsPerPage] = useState(DEFAULT_LIMIT)
    const [reviewAction, setReviewAction] = useState<string>()
    const [rejectionReason, setRejectionReason] = useState("")
    const [openEditDialog, setOpenEditDialog] = useState(false)
    const [openReelDialog, setOpenReelDialog] = useState(false)
    const [reelUploads, setReelUploads] = useState<UploadState[]>([])
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false)
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const [videoDetails, setVideoDetails] = useState<{ name: string; video_sign_url: string }>()
    const userDetails = useAppSelector(state => state.user.details);
    const [reviewDialog, setReviewDialog] = useState<{ open: boolean; submission: ReelDataType | null }>({
        open: false,
        submission: null,
    })

    const debouncedSearch = useDebounce(searchQuery, 500)
    const { data: reelsData, isPending: isReelsPending } = useGetReelByChallengeId({
        challenge_id: id || "",
        page,
        pageSize,
        status: status,
        reel_type: reelType,
        search: debouncedSearch,
    })
    const { data: challengeReelStats, isPending: challengeStatsPending } = useGetChallengeReelStats(id)

    const { data: challengeData, isPending } = useGetChallengeById(id)
    const { mutate: changeChallengeReelStatusHandler, isPending: changeChallengeReelStatusPending } =
        useChangeChallengeReelStatus(() => {
            setReviewDialog({ open: false, submission: null })
            setReviewAction(undefined)
            setRejectionReason("")
        })

    // Handlers
    const handleReviewSubmission = (submission: ReelDataType, action: string) => {
        setReviewDialog({ open: true, submission })
        setReviewAction(action)
        setRejectionReason("")
    }

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }

    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }

    const handleReviewSubmit = () => {
        if (!reviewDialog.submission || !reviewAction) return
        changeChallengeReelStatusHandler({
            reelId: reviewDialog.submission?.id,
            userId: reviewDialog.submission?.creator?.id,
            status: reviewAction,
            reel_type: reelType,
            challenge_id: id || "",
        })
    }

    const resetChallengeReelFilter = () => {
        setReelType("all")
        setStatus("")
        setSearchQuery("")
        setPage(1)
        setRowsPerPage(DEFAULT_LIMIT)
    }

    return (
        <Box sx={{ p: 3, backgroundColor: "background.default", minHeight: "100vh" }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                {/* Challenge Hero Section */}
                {isPending ? (
                    <ChallengeDetailsSkeleton />
                ) : (
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            mb: 3,
                        }}
                    >
                        <Box sx={{ position: "relative" }}>
                            <CardContent sx={{ p: 4 }}>
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mb: 3,
                                        justifyContent: "space-between",
                                    }}
                                >
                                    <Box sx={{ display: "flex", alignItems: "center" }}>
                                        <IconButton
                                            onClick={() => navigate("/challenges")}
                                            sx={{ color: "white", mr: 2 }}
                                        >
                                            <ArrowBack />
                                        </IconButton>
                                        <Typography variant="h4" sx={{ fontWeight: 700 }}>
                                            Challenge Details
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: "flex" }}>
                                        <IconButton
                                            onClick={() => {
                                                setIsDeleteConfirmOpen(true)
                                            }}
                                        >
                                            <Delete color="error" sx={{ fontSize: 27 }} />
                                        </IconButton>
                                        <IconButton
                                            onClick={() => {
                                                setOpenEditDialog(true)
                                            }}
                                        >
                                            <Edit sx={{ color: "white", fontSize: 27 }} />
                                        </IconButton>
                                    </Box>
                                </Box>
                                <Grid container spacing={4} alignItems="center">
                                    <Grid size={{ xs: 12, md: 8 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                                            <EmojiEvents sx={{ fontSize: 40 }} />
                                            <Box sx={{ alignItems: "center" }}>
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        gap: 2,
                                                        cursor: "pointer",
                                                        alignItems: "center",
                                                    }}
                                                    onClick={() => {
                                                        if (
                                                            !challengeData?.data?.video_url ||
                                                            challengeData?.data?.internal_status !==
                                                            STATUS.complete.value
                                                        )
                                                            return
                                                        setVideoDetails({
                                                            name: challengeData?.data?.title || "",
                                                            video_sign_url: challengeData?.data?.video_url || "",
                                                        })
                                                        setIsVideoPlayerOpen(true)
                                                    }}
                                                >
                                                    {challengeData?.data?.video_url && (
                                                        <Tooltip
                                                            title={
                                                                challengeData?.data?.internal_status !==
                                                                    STATUS.complete.value
                                                                    ? STATUS?.[
                                                                        challengeData?.data
                                                                            ?.internal_status as keyof typeof STATUS
                                                                    ]?.label
                                                                    : "Play"
                                                            }
                                                        >
                                                            <Box
                                                                sx={{
                                                                    position: "relative",
                                                                    height: "fit-content",
                                                                    ...(challengeData?.data?.internal_status !==
                                                                        STATUS.complete.value
                                                                        ? {
                                                                            borderRadius: 1,
                                                                            overflow: "hidden",
                                                                            height: 60,
                                                                            width: 60,
                                                                            background: "rgba(30, 41, 59, 0.9)",
                                                                            backdropFilter: "blur(20px)",
                                                                            border: `2px solid ${stageInfo.color}`,
                                                                            transition: "all 0.3s ease",
                                                                            "&:hover": {
                                                                                transform: "translateY(-4px)",
                                                                                boxShadow: `0 12px 40px ${stageInfo.color}40`,
                                                                            },
                                                                        }
                                                                        : {}),
                                                                }}
                                                            >
                                                                {challengeData?.data?.thumbnail && (
                                                                    <img
                                                                        src={challengeData?.data?.thumbnail || ""}
                                                                        alt={challengeData?.data?.title || ""}
                                                                        style={{
                                                                            width: 60,
                                                                            height: 60,
                                                                            objectFit: "cover",
                                                                            borderRadius: 12,
                                                                        }}
                                                                    />
                                                                )}
                                                                {challengeData?.data?.video_url && (
                                                                    <>
                                                                        {challengeData?.data?.internal_status !==
                                                                            STATUS.complete.value && (
                                                                                <Chip
                                                                                    label={
                                                                                        challengeData?.data?.internal_status
                                                                                    }
                                                                                    size="small"
                                                                                    sx={{
                                                                                        color: getStatusColor(
                                                                                            challengeData?.data
                                                                                                ?.internal_status,
                                                                                        ).color,
                                                                                        backgroundColor: getStatusColor(
                                                                                            challengeData?.data
                                                                                                ?.internal_status,
                                                                                        ).backgroundColor,
                                                                                        fontWeight: 600,
                                                                                        position: "absolute",
                                                                                        top: 6,
                                                                                        right: 5,
                                                                                        textTransform: "capitalize",
                                                                                    }}
                                                                                />
                                                                            )}
                                                                        <PlayCircle
                                                                            sx={{
                                                                                fontSize: 10,
                                                                                position: "absolute",
                                                                                top: "50%",
                                                                                color: "white",
                                                                                left: "50%",
                                                                                transform: "translate(-50%, -50%)",
                                                                                cursor: "pointer",
                                                                            }}
                                                                        />
                                                                    </>
                                                                )}
                                                            </Box>
                                                        </Tooltip>
                                                    )}
                                                    <Typography variant="h3" fontWeight={700}>
                                                        {challengeData?.data?.title || ""}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 1 }}>
                                                    <Chip
                                                        label={challengeData?.data?.status.toUpperCase()}
                                                        sx={{
                                                            backgroundColor: "rgba(255, 255, 255, 0.2)",
                                                            color: "white",
                                                            fontWeight: 600,
                                                        }}
                                                    />
                                                    {challengeData?.data?.auto_approve && (
                                                        <Chip
                                                            icon={
                                                                <AutoAwesome
                                                                    color="secondary"
                                                                    sx={{ color: "#fff" }}
                                                                />
                                                            }
                                                            label={
                                                                challengeData?.data?.auto_approve
                                                                    ? "Auto Approved"
                                                                    : "Manual Approved"
                                                            }
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: "rgba(255, 255, 255, 0.2)",
                                                                color: "white",
                                                                fontWeight: 600,
                                                            }}
                                                        />
                                                    )}
                                                    {!!challengeData?.data?.xp && (
                                                        <Chip
                                                            label={`${challengeData?.data?.xp || 0} XP`}
                                                            icon={
                                                                <EmojiEvents color="secondary" sx={{ color: "#fff" }} />
                                                            }
                                                            sx={{
                                                                backgroundColor: "rgba(255, 255, 255, 0.2)",
                                                                color: "white",
                                                                fontWeight: 600,
                                                            }}
                                                        />
                                                    )}
                                                </Box>
                                            </Box>
                                        </Box>
                                        <Typography variant="body1" sx={{ mb: 3, opacity: 0.9, lineHeight: 1.6 }}>
                                            {challengeData?.data?.description || ""}
                                        </Typography>
                                        <Stack direction="row" spacing={1} flexWrap="wrap">
                                            {challengeData?.data?.tags
                                                ?.split(",")
                                                .map((t) => t.trim())
                                                .filter(Boolean)
                                                .map((t) => (t.startsWith("#") ? t : `#${t}`))
                                                .map((tag, idx) => (
                                                    <Chip
                                                        key={idx}
                                                        label={tag}
                                                        sx={{
                                                            backgroundColor: "rgba(255, 255, 255, 0.2)",
                                                            color: "white",
                                                            fontWeight: 600,
                                                        }}
                                                    />
                                                ))}
                                        </Stack>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, my: 2 }}>
                                            <Person sx={{ fontSize: 20, opacity: 0.8 }} />
                                            <Typography variant="body1" sx={{ opacity: 0.9 }}>
                                                Created by{" "}
                                                <strong>{challengeData?.data?.creator?.display_name || ""}</strong>
                                            </Typography>
                                        </Box>
                                    </Grid>
                                    {challengeData?.data?.course?.id && (
                                        <Grid size={{ xs: 12, md: 4 }}>
                                            <Card sx={{ p: 3, borderRadius: 2 }}>
                                                <Box sx={{ display: "flex", gap: 3 }}>
                                                    <Box
                                                        component="img"
                                                        src={challengeData?.data?.course?.thumbnail || ""}
                                                        alt={challengeData?.data?.course?.title || ""}
                                                        sx={{
                                                            width: 200,
                                                            height: 120,
                                                            borderRadius: 2,
                                                            objectFit: "cover",
                                                        }}
                                                    />
                                                    <Box sx={{ flex: 1 }}>
                                                        <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
                                                            {challengeData?.data?.course?.title || ""}
                                                        </Typography>
                                                        <Typography
                                                            variant="body2"
                                                            color="text.secondary"
                                                            sx={{
                                                                mb: 2,
                                                                display: "-webkit-box",
                                                                WebkitLineClamp: 1,
                                                                WebkitBoxOrient: "vertical",
                                                                overflow: "hidden",
                                                            }}
                                                        >
                                                            {challengeData?.data?.course?.description || ""}
                                                        </Typography>

                                                        <Button
                                                            variant="contained"
                                                            component={Link}
                                                            startIcon={<Visibility />}
                                                            sx={{
                                                                textTransform: "none",
                                                                fontWeight: 600,
                                                                color: "white !important",
                                                                textDecoration: "none",
                                                            }}
                                                            target="_blank"
                                                            href={`/games/${challengeData?.data?.course?.id}`}
                                                        >
                                                            View
                                                        </Button>
                                                    </Box>
                                                </Box>
                                            </Card>
                                        </Grid>
                                    )}
                                </Grid>
                            </CardContent>
                        </Box>
                    </Card>
                )}

                {/* Stats Cards */}
                <Grid container spacing={3} sx={{ mb: 3 }}>
                    {[
                        {
                            label: "Total Reels",
                            value: challengeReelStats?.total_reels || 0,
                            color: "#667eea",
                            icon: <CheckCircle />,
                        },
                        {
                            label: "Uploaded by Admin",
                            value: challengeReelStats?.admin_reels || 0,
                            color: "#10b981",
                            icon: <AdminPanelSettings />,
                        },
                        {
                            label: "Uploaded by User",
                            value: challengeReelStats?.none_admin_reels || 0,
                            color: "#f59e0b",
                            icon: <Person />,
                        },
                    ].map((stat, index) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                            <Card
                                sx={{
                                    background: `linear-gradient(135deg, ${alpha(stat.color, 0.1)} 0%, ${alpha(
                                        stat.color,
                                        0.05,
                                    )} 100%)`,
                                    border: `1px solid ${alpha(stat.color, 0.2)}`,
                                    borderRadius: 3,
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        transform: "translateY(-4px)",
                                        boxShadow: `0 12px 40px ${alpha(stat.color, 0.2)}`,
                                    },
                                }}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box
                                        sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
                                    >
                                        <Box>
                                            {challengeStatsPending ? (
                                                <DotUpDownLoader size={3} color={stat.color} />
                                            ) : (
                                                <Typography variant="h3" fontWeight={700} color={stat.color}>
                                                    {stat.value}
                                                </Typography>
                                            )}
                                            <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                                {stat.label}
                                            </Typography>
                                        </Box>
                                        <Box
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2,
                                                backgroundColor: alpha(stat.color, 0.1),
                                                color: stat.color,
                                            }}
                                        >
                                            {stat.icon}
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Box>

            {/* Tabs */}
            <Card sx={{ borderRadius: 3, mb: 3 }}>
                {/* Tab Content */}
                <Box sx={{ p: 3 }}>
                    <Box>
                        {/* Filter Buttons */}
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "space-between" }}>
                            <Box sx={{ display: "flex", gap: 1, mb: 3, flexWrap: "wrap" }}>
                                {[
                                    { key: "all", label: "All" },
                                    { key: "admin", label: "Admin" },
                                    {
                                        key: "user",
                                        label: "Users",
                                    },
                                ].map((filter) => (
                                    <Button
                                        key={filter.key}
                                        variant={reelType === filter.key ? "contained" : "outlined"}
                                        onClick={() => {
                                            setReelType(filter.key as any)
                                            setStatus("")
                                        }}
                                        sx={{
                                            borderRadius: 2,
                                            px: 3,
                                            py: 1,
                                            textTransform: "none",
                                            fontWeight: 600,
                                            ...(reelType === filter.key
                                                ? {
                                                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                                    color: "white",
                                                    border: "none",
                                                }
                                                : {
                                                    borderColor: alpha(theme.palette.primary.main, 0.3),
                                                    color: "text.primary",
                                                    "&:hover": {
                                                        backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                                        borderColor: theme.palette.primary.main,
                                                    },
                                                }),
                                        }}
                                    >
                                        {filter.label}
                                    </Button>
                                ))}
                                {[
                                    { key: "in_review", label: "In Review" },
                                    { key: "active", label: "Approved" },
                                    { key: "rejected", label: "Rejected" },
                                ].map((filter) => (
                                    <Button
                                        key={filter.key}
                                        variant={status === filter.key ? "contained" : "outlined"}
                                        onClick={() => {
                                            setReelType("all")
                                            setStatus(filter.key as any)
                                        }}
                                        sx={{
                                            borderRadius: 2,
                                            px: 3,
                                            py: 1,
                                            textTransform: "none",
                                            fontWeight: 600,
                                            ...(status === filter.key
                                                ? {
                                                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                                    color: "white",
                                                    border: "none",
                                                }
                                                : {
                                                    borderColor: alpha(theme.palette.primary.main, 0.3),
                                                    color: "text.primary",
                                                    "&:hover": {
                                                        backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                                        borderColor: theme.palette.primary.main,
                                                    },
                                                }),
                                        }}
                                    >
                                        {filter.label}
                                    </Button>
                                ))}
                            </Box>

                            <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
                                <Button
                                    variant="contained"
                                    startIcon={<Add />}
                                    sx={{
                                        textTransform: "none",
                                        fontWeight: 600,
                                        color: "white !important",
                                        textDecoration: "none",
                                    }}
                                    onClick={() => {
                                        resetChallengeReelFilter()
                                        setOpenReelDialog(true)
                                    }}
                                >
                                    Add new Reel
                                </Button>
                            </Box>
                        </Box>
                        <Grid size={{ xs: 12, md: 6 }} sx={{ mb: 3 }}>
                            <TextField
                                fullWidth
                                placeholder="Search reels..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <Search sx={{ color: "text.secondary" }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />
                        </Grid>
                        <List>
                            {!isReelsPending &&
                                [...reelUploads, ...(reelsData?.data || [])]?.map((data, key) => {
                                    const submission = data as ReelDataType;
                                    const reelTags = (submission?.tags || "").split(",")
                                    let status = submission?.status;
                                    if (status === STATUS.active.value && submission?.visibility !== REEL_VISIBILITY.public.value) {
                                        status = submission?.visibility;
                                    }

                                    return (
                                        <React.Fragment key={key}>
                                            <ListItem
                                                sx={{
                                                    borderRadius: 2,
                                                    mb: 1,
                                                    backgroundColor: alpha(theme.palette.background.paper, 0.5),
                                                    border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
                                                    "&:hover": {
                                                        backgroundColor: alpha(theme.palette.primary.main, 0.02),
                                                        borderColor: alpha(theme.palette.primary.main, 0.2),
                                                    },
                                                    cursor: "pointer",
                                                    "&:hover .playIcon": {
                                                        opacity: 1,
                                                    },
                                                    ...([STATUS?.processing.value, STATUS?.uploading.value].includes(submission?.status)
                                                        ? {
                                                            background: `linear-gradient(45deg, ${stageInfo.color}15, ${stageInfo.color}25, ${stageInfo.color}15)`,
                                                            backgroundSize: "200% 200%",
                                                            animation: "gradientShift 4s ease-in-out infinite",
                                                            "@keyframes gradientShift": {
                                                                "0%": { backgroundPosition: "0% 50%" },
                                                                "50%": { backgroundPosition: "100% 50%" },
                                                                "100%": { backgroundPosition: "0% 50%" },
                                                            },
                                                        }
                                                        : {}),
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    if ([STATUS?.processing.value, STATUS?.uploading.value].includes(submission?.status)) return;
                                                    setVideoDetails({
                                                        name: submission?.name,
                                                        video_sign_url: submission?.video_sign_url,
                                                    })
                                                    setIsVideoPlayerOpen(true)
                                                }}
                                                secondaryAction={
                                                    ![STATUS?.processing.value, STATUS?.uploading.value].includes(submission?.status) ? (
                                                        <Box sx={{ display: "flex", gap: 1 }}>
                                                            {submission.status === STATUS.in_review.value && (
                                                                <>
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation()
                                                                            handleReviewSubmission(
                                                                                submission,
                                                                                STATUS.active.value,
                                                                            )
                                                                        }}
                                                                        title="Approve"
                                                                        sx={{ color: "success.main" }}
                                                                    >
                                                                        <CheckCircle />
                                                                    </IconButton>
                                                                    <IconButton
                                                                        title="Reject"
                                                                        size="small"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation()
                                                                            handleReviewSubmission(
                                                                                submission,
                                                                                STATUS.rejected.value,
                                                                            )
                                                                        }}
                                                                        sx={{ color: "error.main" }}
                                                                    >
                                                                        <Cancel />
                                                                    </IconButton>
                                                                </>
                                                            )}
                                                            <IconButton
                                                                size="small"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    navigate(`/reels/${submission?.id}`)
                                                                }}
                                                            >
                                                                <Visibility />
                                                            </IconButton>
                                                        </Box>
                                                    ) : (
                                                        <></>
                                                    )
                                                }
                                            >
                                                <ListItemAvatar>
                                                    <Avatar src={submission?.creator?.user_profile} />
                                                </ListItemAvatar>
                                                <Box sx={{ position: "relative" }}>
                                                    {[STATUS?.processing.value, STATUS?.uploading.value].includes(submission?.status) ? (
                                                        <Skeleton
                                                            variant="rounded"
                                                            width={80}
                                                            height={80}
                                                            sx={{
                                                                width: 80,
                                                                height: 80,
                                                                borderRadius: 2,
                                                                objectFit: "cover",
                                                                mr: 2,
                                                            }}
                                                        />
                                                    ) : (
                                                        <Box
                                                            component="img"
                                                            src={submission?.thumbnail}
                                                            alt={submission?.name}
                                                            sx={{
                                                                width: 80,
                                                                height: 80,
                                                                borderRadius: 2,
                                                                objectFit: "cover",
                                                                mr: 2,
                                                            }}
                                                        />
                                                    )}
                                                    <PlayCircle
                                                        className="playIcon"
                                                        sx={{
                                                            fontSize: 30,
                                                            position: "absolute",
                                                            top: "50%",
                                                            color: "white",
                                                            left: "52%",
                                                            transform: "translate(-69%, -51%)",
                                                            cursor: "pointer",
                                                            opacity: 0,
                                                            transition: "all 0.3s ease",
                                                        }}
                                                    />
                                                </Box>
                                                <ListItemText
                                                    primary={
                                                        <Box
                                                            sx={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 1,
                                                                mb: 0.5,
                                                            }}
                                                        >
                                                            <Typography variant="subtitle1" fontWeight={600}>
                                                                {submission.name}
                                                            </Typography>
                                                            <Chip
                                                                label={
                                                                    STATUS?.[status as keyof typeof STATUS] .label
                                                                }
                                                                size="small"
                                                                sx={{
                                                                    backgroundColor: alpha(
                                                                        getStatusColor(status).color,
                                                                        0.1,
                                                                    ),
                                                                    color: getStatusColor(status).color,
                                                                    fontWeight: 600,
                                                                }}
                                                            />
                                                        </Box>
                                                    }
                                                    secondary={
                                                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                                            <RouterLink
                                                                to={`/users/${submission?.creator?.username}`}
                                                                style={{ textDecoration: "none", width: "fit-content" }}
                                                            >
                                                                <Typography
                                                                    variant="body2"
                                                                    color="text.secondary"
                                                                    sx={{
                                                                        mb: 0.5,
                                                                        display: "inline",
                                                                        width: "fit-content",
                                                                    }}
                                                                    onClick={() => {
                                                                        // e.stopPropagation();
                                                                        // navigate(`/users/${submission.creator.username}`)
                                                                    }}
                                                                >

                                                                    By{" "}
                                                                    {![STATUS?.processing.value, STATUS?.uploading.value].includes(submission?.status) ?
                                                                        <>
                                                                            {submission?.creator?.display_name ||
                                                                                submission?.creator?.first_name}{" "}
                                                                            •&nbsp;
                                                                            {formatDate(submission?.createdAt)}
                                                                        </>
                                                                        :
                                                                        <>
                                                                            {userDetails?.display_name || userDetails?.first_name}{" "}
                                                                        </>
                                                                    }
                                                                </Typography>
                                                            </RouterLink>
                                                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                                                                {reelTags?.length > 0 &&
                                                                    reelTags?.slice(0, 4)?.map(
                                                                        (tag: string, key) =>
                                                                            tag && (
                                                                                <Chip
                                                                                    key={key}
                                                                                    label={
                                                                                        tag.startsWith("#")
                                                                                            ? tag
                                                                                            : `#${tag}`
                                                                                    }
                                                                                    size="small"
                                                                                    sx={{
                                                                                        fontSize: "0.6rem",
                                                                                        height: 16,
                                                                                        backgroundColor:
                                                                                            theme.palette.mode ===
                                                                                                "light"
                                                                                                ? "rgba(102, 126, 234, 0.1)"
                                                                                                : "rgba(102, 126, 234, 0.2)",
                                                                                        color: "#667eea",
                                                                                    }}
                                                                                />
                                                                            ),
                                                                    )}
                                                                {reelTags?.length > 4 && (
                                                                    <Typography
                                                                        variant="caption"
                                                                        color="text.secondary"
                                                                        sx={{ fontSize: "0.6rem" }}
                                                                    >
                                                                        +{reelTags?.length - 4} more
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                            {submission?.video_sign_url && (
                                                                <Box
                                                                    sx={{
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        gap: 2,
                                                                    }}
                                                                >
                                                                    <Box
                                                                        sx={{
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            gap: 0.5,
                                                                        }}
                                                                    >
                                                                        <ThumbUp
                                                                            sx={{
                                                                                fontSize: 16,
                                                                                color: "text.secondary",
                                                                            }}
                                                                        />
                                                                        <Typography variant="caption">
                                                                            {submission?.total_likes || 0}
                                                                        </Typography>
                                                                    </Box>
                                                                    <Box
                                                                        sx={{
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            gap: 0.5,
                                                                        }}
                                                                    >
                                                                        <Comment
                                                                            sx={{
                                                                                fontSize: 16,
                                                                                color: "text.secondary",
                                                                            }}
                                                                        />
                                                                        <Typography variant="caption">
                                                                            {submission?.total_comments || 0}
                                                                        </Typography>
                                                                    </Box>
                                                                    <Box
                                                                        sx={{
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            gap: 0.5,
                                                                        }}
                                                                    >
                                                                        <Visibility
                                                                            sx={{
                                                                                fontSize: 16,
                                                                                color: "text.secondary",
                                                                            }}
                                                                        />
                                                                        <Typography variant="caption">
                                                                            {submission?.total_views || 0}
                                                                        </Typography>
                                                                    </Box>
                                                                </Box>
                                                            )}
                                                            {!submission?.video_sign_url && (
                                                                <UploadChallengeReelLoader
                                                                    key={submission.id}
                                                                    setReelUploads={setReelUploads}
                                                                    reelUploadData={submission as unknown as UploadState}
                                                                />
                                                            )}
                                                        </Box>
                                                    }
                                                    slotProps={{
                                                        secondary: {
                                                            component: "div",
                                                        },
                                                        primary: {
                                                            component: "div",
                                                        },
                                                    }}
                                                />
                                            </ListItem>
                                        </React.Fragment>
                                    )
                                })}
                            {isReelsPending && [...new Array(3)].map((_, i) => <ReelLoader key={i} />)}
                        </List>
                        {!isReelsPending && !reelsData?.data?.length && !reelUploads?.length && (
                            <Box
                                sx={{
                                    textAlign: "center",
                                    py: 8,
                                    px: 3,
                                }}
                            >
                                <VideoLibrary sx={{ fontSize: 64, color: "text.secondary", mb: 2 }} />
                                <Typography variant="h5" fontWeight={600} color="text.primary" sx={{ mb: 1 }}>
                                    No reels found
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    {searchQuery
                                        ? "Try adjusting your search or filters"
                                        : "Get started by adding your first reel"}
                                </Typography>
                                {reelType !== "user" && (
                                    <Button
                                        variant="contained"
                                        startIcon={<Add />}
                                        onClick={() => setOpenReelDialog(true)}
                                        sx={{
                                            backgroundColor: "primary.main",
                                            borderRadius: 2,
                                            px: 3,
                                            py: 1.5,
                                            textTransform: "none",
                                            fontWeight: 600,
                                        }}
                                    >
                                        Add New Reel
                                    </Button>
                                )}
                            </Box>
                        )}
                        <CustomPagination<ReelDataType>
                            filteredData={reelsData?.data || []}
                            page={page}
                            limit={pageSize}
                            total={reelsData?.total || 0}
                            handlePageSizeChange={handlePageSizeChange}
                            handleChangePage={handleChangePage}
                            name="Reels"
                        />
                    </Box>
                </Box>
            </Card>
            {openReelDialog && (
                <AddChallengeReel
                    open={openReelDialog}
                    onClose={() => setOpenReelDialog(false)}
                    reelUploads={reelUploads}
                    setReelUploads={setReelUploads}
                    challengeData={challengeData?.data}
                />
            )}
            {openEditDialog && (
                <UpdateChallengeDetails
                    open={openEditDialog}
                    onClose={() => setOpenEditDialog(false)}
                    challengeData={challengeData?.data}
                />
            )}
            {isVideoPlayerOpen && (
                <VideoPlayer
                    isVideoPlayerOpen={isVideoPlayerOpen}
                    videoDetails={videoDetails}
                    setIsVideoPlayerOpen={setIsVideoPlayerOpen}
                />
            )}
            {/* Review Dialog */}
            <Dialog
                open={reviewDialog.open}
                onClose={() => {
                    if (changeChallengeReelStatusPending) return
                    setReviewDialog({ open: false, submission: null })
                }}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>
                    {reviewAction === STATUS.active.value ? "Approve Submission" : "Reject Submission"}
                </DialogTitle>
                <DialogContent>
                    {reviewDialog.submission && (
                        <Box>
                            <Typography variant="body1" sx={{ mb: 2 }}>
                                {reviewAction === STATUS.active.value
                                    ? "Are you sure you want to approve this submission?"
                                    : "Are you sure you want to reject this submission?"}
                            </Typography>
                            {reviewAction === "reject" && (
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="Rejection Reason"
                                    value={rejectionReason}
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    sx={{ mt: 2 }}
                                />
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setReviewDialog({ open: false, submission: null })}>Cancel</Button>
                    <Button
                        onClick={handleReviewSubmit}
                        variant="contained"
                        color={reviewAction === "approve" ? "success" : "error"}
                        disabled={reviewAction === "reject" && !rejectionReason.trim()}
                    >
                        {changeChallengeReelStatusPending && (
                            <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />
                        )}
                        {reviewAction === STATUS.active.value ? "Approve" : "Reject"}
                    </Button>
                </DialogActions>
            </Dialog>
            <DeleteChallengeModel
                isDeleteConfirmOpen={isDeleteConfirmOpen}
                setIsDeleteConfirmOpen={setIsDeleteConfirmOpen}
                selectedChallenge={challengeData?.data}
            />
        </Box>
    )
}
export default ChallengeDetail

function ReelLoader() {
    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                p: 3,
                borderRadius: 2,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
                mb: 1,
            }}
        >
            {/* Left section */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                {/* Avatar Skeleton */}
                <Skeleton variant="circular" width={40} height={40} />

                {/* Content */}
                <Stack spacing={0.5}>
                    {/* Name + status */}
                    <Skeleton variant="text" width={100} height={18} />
                    {/* Meta info */}
                    <Skeleton variant="text" width={180} height={14} />
                </Stack>
            </Box>

            {/* Right action (icon) */}
            <Skeleton variant="circular" width={24} height={24} />
        </Box>
    )
}
