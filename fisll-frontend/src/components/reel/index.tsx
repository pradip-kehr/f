import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    Grid,
    TextField,
    IconButton,
    Chip,
    Avatar,
    Menu,
    MenuItem,
    FormControl,
    Tooltip,
    InputLabel,
    Select,
    useTheme,
    Fade,
    CardMedia,
    alpha,
} from "@mui/material"
import { useNavigate } from "react-router"
import VideoPlayer from "./video-dialog"
import AddEditModal from "./add/AddEditModal"
import { useGetReels } from "@/services/reel"
import { useGetCourseCategories } from "@/services/course"
import { REEL_STATUS, REEL_VISIBILITY, ReelDataType, UploadState } from "@/services/reel/type"
import UploadReelTile from "./upload-reel-tile"
import ReelLoader from "./loader"
import DeleteModal from "./delete-modal"
import { DEFAULT_LIMIT, getStatusColor, STATUS } from "@/util"
import CustomPagination from "../common/CustomPagination"
import DotUpDownLoader from "../common/dot-loader"
import ProcessingTile from "./processing-tile"

import Add from "@mui/icons-material/Add"
import Info from "@mui/icons-material/Info"
import Edit from "@mui/icons-material/Edit"
import Search from "@mui/icons-material/Search"
import Delete from "@mui/icons-material/Delete"
import Comment from "@mui/icons-material/Comment"
import MoreVert from "@mui/icons-material/MoreVert"
import Favorite from "@mui/icons-material/Favorite"
import PlayArrow from "@mui/icons-material/PlayArrow"
import VolumeOff from "@mui/icons-material/VolumeOff"
import TrendingUp from "@mui/icons-material/TrendingUp"
import VideoLibrary from "@mui/icons-material/VideoLibrary"

export const ReelsManagement: React.FC = () => {
    const theme = useTheme()
    const [uploads, setUploads] = useState<UploadState[]>([]);
    // const isMobile = useMediaQuery(theme.breakpoints.down("md"))
    const [reels, setReels] = useState<ReelDataType[]>([])
    const [selectedReel, setSelectedReel] = useState<ReelDataType | null>(null)
    const [isAddEditOpen, setIsAddEditOpen] = useState(false)
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false)
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
    const [menuReel, setMenuReel] = useState<ReelDataType | null>(null)
    // const [reels, setFilteredReels] = useState<ReelDataType[]>([])
    const { data: categories, isLoading: categoryLoader } = useGetCourseCategories();
    const [filterStatus, setFilterStatus] = useState<string>("all")
    const [reelType, setReelType] = useState<string>("all");
    const [filterCategory, setFilterCategory] = useState<string>("all")
    const [searchQuery, setSearchQuery] = useState("")
    const [page, setPage] = useState(1)
    const [pageSize, setRowsPerPage] = useState(DEFAULT_LIMIT)
    const [totalCount, setTotalCount] = useState(0)
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const { data: reelsData, isPending } = useGetReels({ page, pageSize, reelType: (reelType == "all" ? "" : reelType), status: filterStatus, category: filterCategory, search: debouncedSearch });
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            setDebouncedSearch(searchQuery)
            setPage(1);
        }, 400)
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [searchQuery])
    useEffect(() => {
        setReels(reelsData?.data || [])
        setUploads((prev) => {
            return prev?.filter((value) => value?.status !== "completed")
        });
        setTotalCount(reelsData?.total || 0)
    }, [reelsData]);

    const navigate = useNavigate();

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }
    const formatNumber = (num: number) => {
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
        return num.toString()
    }

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60)

        const secs = parseInt(`${seconds % 60}`)
        return `${mins}:${secs.toString().padStart(2, "0")}`
    }
    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, reelId: ReelDataType) => {
        setAnchorEl(event.currentTarget)
        setMenuReel(reelId)
    }

    const handleMenuClose = () => {
        setAnchorEl(null)
        setMenuReel(null)
    }

    const handleEditReel = (reel: ReelDataType) => {
        setSelectedReel(reel)
        setIsAddEditOpen(true)
        handleMenuClose()
    }
    const handleDeleteReel = (reel: ReelDataType) => {
        setSelectedReel(reel)
        setIsDeleteConfirmOpen(true)
        handleMenuClose()
    }

    const handleViewReel = (reel: ReelDataType) => {
        setSelectedReel(reel)
        setIsVideoPlayerOpen(true)
        handleMenuClose()
    }


    const handleAddReel = () => {
        setSelectedReel(null)
        setIsAddEditOpen(true)
    }
    // const handleVideoUpload = () => {
    //     fileInputRef.current?.click()
    // }

    // const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    //     const file = event.target.files?.[0]
    //     if (file) {
    //         setIsUploading(true)
    //         setUploadProgress(0)

    //         // Simulate upload progress
    //         const interval = setInterval(() => {
    //             setUploadProgress((prev) => {
    //                 if (prev >= 100) {
    //                     clearInterval(interval)
    //                     setIsUploading(false)
    //                     setSnackbar({ open: true, message: "Video uploaded successfully", severity: "success" })
    //                     return 100
    //                 }
    //                 return prev + 10
    //             })
    //         }, 200)
    //     }
    // }


    const handleViewDetails = (reel: ReelDataType) => {
        navigate(`/reels/${reel.id}`)
        handleMenuClose()
    }
    const viewVideoDetails = (reel?: ReelDataType) => {
        const reelFind = reels.find((r) => r.id === (reel?.id || menuReel?.id))
        if (reelFind) handleViewDetails(reelFind)
    }

    return (
        <Box sx={{ maxWidth: "100%", mx: "auto" }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                            sx={{
                                p: 0,
                                borderRadius: 2,
                                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                color: "white",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: 40,
                                aspectRatio: 1
                            }}
                        >
                            <VideoLibrary />
                        </Box>
                        <Box>
                            <Typography variant="h4" fontWeight={700} color="text.primary">
                                Reels Management
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Manage and organize all video reels for the app
                            </Typography>
                        </Box>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={handleAddReel}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                            py: 1.5,
                            textTransform: "none",
                            fontWeight: 600,
                            boxShadow: "0 4px 20px rgba(102, 126, 234, 0.4)",
                            "&:hover": {
                                transform: "translateY(-2px)",
                                boxShadow: "0 6px 25px rgba(102, 126, 234, 0.5)",
                            },
                        }}
                    >
                        Add New Reel
                    </Button>
                </Box>

                {/* Stats Cards */}
                <Grid container spacing={3} sx={{ mb: 3 }}>
                    {[
                        { label: "Total Reels", value: reelsData?.total_reels || 0, icon: <VideoLibrary />, color: "#667eea" },
                        {
                            label: "Active Reels",
                            value: reelsData?.total_active || 0,
                            icon: <TrendingUp />,
                            color: "#48bb78",
                        },
                        // {
                        //     label: "Total Views",
                        //     value: "...",
                        //     icon: <Visibility />,
                        //     color: "#ed8936",
                        // },
                        {
                            label: "Total Likes",
                            value: reelsData?.total_likes || 0,
                            icon: <Favorite />,
                            color: "#e53e3e",
                        },
                    ].map((stat, index) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                            <Card
                                sx={{
                                    background: `linear-gradient(135deg, ${alpha(stat.color, 0.1)} 0%, ${alpha(stat.color, 0.05)} 100%)`,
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
                                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <Box>
                                            {isPending ? <DotUpDownLoader size={3} color={stat.color} />
                                                : <Typography variant="h3" fontWeight={700} color={stat.color}>
                                                    {stat.value}
                                                </Typography>}
                                            <Typography variant="body2" color="text.secondary" fontWeight={500} >
                                                {stat.label}
                                            </Typography>
                                        </Box>
                                        <Box
                                            sx={{
                                                p: 0,
                                                borderRadius: 2,
                                                backgroundColor: alpha(stat.color, 0.1),
                                                color: stat.color,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                width: 40,
                                                aspectRatio: 1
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

                {/* Search and Filters */}
                <Card
                    sx={{
                        p: 3,
                        mb: 3,
                        background: theme.palette.mode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(30, 41, 59, 0.9)",
                        backdropFilter: "blur(20px)",
                        border: `1px solid ${theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.1)"}`,
                        borderRadius: 3,
                    }}
                >
                    <Grid container spacing={3} alignItems="center">
                        <Grid size={{ xs: 12, md: 6 }}>
                            <TextField
                                fullWidth
                                placeholder="Search reels..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: <Search sx={{ mr: 1, color: "text.secondary" }} />,
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 2 }}>
                            <FormControl fullWidth>
                                <InputLabel>Type</InputLabel>
                                <Select
                                    value={reelType}
                                    onChange={(e) => setReelType(e.target.value)}
                                    label="Type"
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="all">All</MenuItem>
                                    <MenuItem value="challenge">Challenge</MenuItem>
                                    <MenuItem value="reel">Reel</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, md: 2 }}>
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={filterStatus}
                                    onChange={(e) => setFilterStatus(e.target.value)}
                                    label="Status"
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="all">All Status</MenuItem>
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value={STATUS.in_review.value}>{STATUS.in_review.label}</MenuItem>
                                    <MenuItem value={STATUS?.rejected?.value}>{STATUS?.rejected?.label}</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, md: 2 }}>
                            <FormControl fullWidth> <InputLabel>Category</InputLabel> <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} label="Category" sx={{ borderRadius: 2 }} >
                                <MenuItem value="all">All Categories</MenuItem>
                                {categoryLoader ?
                                    <MenuItem sx={{
                                        textAlign: "center"
                                    }}>Loading...</MenuItem> :
                                    categories?.data?.map((category, index) => (
                                        <MenuItem key={index} value={category?.title}>
                                            {category?.title || ""}
                                        </MenuItem>
                                    ))}
                            </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </Card>
            </Box>
            {/* Reels Grid */}

            <Grid container spacing={3} columns={10} sx={{ display: "flex", flexWrap: "wrap", alignItems: "stretch" }}>
                {uploads.map((upload) => (
                    <Grid size={{ xs: 10, sm: 5, md: 3, lg: 2 }} key={upload.id} sx={{ display: "flex", flexDirection: "column", }}>
                        <UploadReelTile setUploads={setUploads} upload={upload} />
                    </Grid>
                ))}
                {isPending ?
                    <ReelLoader count={5} />
                    :
                    reels.map((reel, index) => {
                        const reelTags = (reel?.tags || "").split(",");
                        if (reel.status === REEL_STATUS?.processing?.value) {
                            return <ProcessingTile reel={reel} key={reel.id} handleMenuOpen={handleMenuOpen} />
                        }
                        let status = reel.status;
                        if (status === STATUS.active.value && reel.visibility !== REEL_VISIBILITY.public.value) {
                            status = reel.visibility;
                        }
                        return (
                            <Grid size={{ xs: 10, sm: 5, md: 3, lg: 2 }} key={reel.id} sx={{ display: "flex", flexDirection: "column", }}>
                                <Fade in timeout={300 + index * 50}>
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
                                        {/* Video Thumbnail */}
                                        <Box sx={{ position: "relative", aspectRatio: "8/14", overflow: "hidden", textAlign: "center" }}>
                                            <CardMedia
                                                component="img"
                                                image={reel.thumbnail}
                                                alt={reel.name}
                                                sx={{
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "cover",
                                                }}
                                            />

                                            {/* <Thumbnail name={reel?.name} videoUrl={`https://d3se98zn5qo70j.cloudfront.net/reels/1753100143557/1753100143557.m3u8`} id={reel?.id} /> */}
                                            {/* <Thumbnail name={reel?.name} videoUrl={reel?.video_sign_url} id={reel?.id} /> */}
                                            {/* Play Button Overlay */}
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

                                            {/* Duration Badge */}
                                            {reel?.duration && <Chip
                                                label={formatDuration(reel?.duration || 0)}
                                                size="small"
                                                sx={{
                                                    position: "absolute",
                                                    bottom: 6,
                                                    right: 6,
                                                    backgroundColor: "rgba(0, 0, 0, 0.7)",
                                                    color: "white",
                                                    fontSize: "0.65rem",
                                                    height: 18,
                                                }}
                                            />}
                                            {!reel?.has_audio && (
                                                <Tooltip title="Video is muted">
                                                    <Box
                                                        sx={{
                                                            position: "absolute",
                                                            bottom: 6,
                                                            left: 6,
                                                            backgroundColor: "rgba(0, 0, 0, 0.7)",
                                                            color: "white",
                                                            borderRadius: "4px",
                                                            p: "2px 4px",
                                                        }}
                                                    >
                                                        <VolumeOff sx={{ fontSize: "0.9rem", verticalAlign: "middle" }} />
                                                    </Box>
                                                </Tooltip>
                                            )}

                                            {/* Status Badge */}
                                            <Chip
                                                label={STATUS?.[status as keyof typeof STATUS]?.label || reel?.status}
                                                size="small"
                                                sx={{
                                                    position: "absolute",
                                                    top: 8,
                                                    left: 8,
                                                    backgroundColor: getStatusColor(status).backgroundColor,
                                                    color: getStatusColor(status).color,
                                                    fontSize: "0.65rem",
                                                    height: 18,
                                                    textTransform: "capitalize",
                                                }}
                                            />

                                            {/* Menu Button */}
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
                                        <CardContent sx={{ p: 1.5, cursor: "pointer" }} onClick={() => viewVideoDetails(reel)}>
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
                                                {reel?.is_challenge && <Chip
                                                    label={"Challenge"}
                                                    size="small"
                                                    sx={{
                                                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                                        color: "white",
                                                        fontWeight: 600,
                                                    }}
                                                />}
                                            </Box>
                                            <Typography
                                                title={reel?.name}
                                                variant="subtitle1"
                                                fontWeight={600}
                                                sx={{
                                                    mb: 1,
                                                    whiteSpace: "nowrap",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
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
                                                    {reel?.creator?.first_name}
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

                                            {/* Stats */}
                                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1.5 }}>
                                                {/* <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                                                    <Visibility sx={{ fontSize: 12, color: "text.secondary" }} />
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.7rem" }}>
                                                        {formatNumber(reel?.total_views || 0)}
                                                    </Typography>
                                                </Box> */}
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                                                    <Favorite sx={{ fontSize: 12, color: "text.secondary" }} />
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.7rem" }}>
                                                        {formatNumber(reel?.total_likes || 0)}
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                                                    <Comment sx={{ fontSize: 12, color: "text.secondary" }} />
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.7rem" }}>
                                                        {formatNumber(reel?.total_comments || 0)}
                                                    </Typography>
                                                </Box>
                                            </Box>

                                            {/* Tags */}
                                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                                                {reelTags?.length > 0 && reelTags?.slice(0, 2)?.map((tag: string) => (tag &&
                                                    <Chip
                                                        key={tag}
                                                        label={tag.startsWith("#") ? tag : `#${tag}`}
                                                        size="small"
                                                        sx={{
                                                            fontSize: "0.6rem",
                                                            height: 16,
                                                            backgroundColor:
                                                                theme.palette.mode === "light" ? "rgba(102, 126, 234, 0.1)" : "rgba(102, 126, 234, 0.2)",
                                                            color: "#667eea",
                                                        }}
                                                    />
                                                ))}
                                                {reelTags?.length > 2 && (
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.6rem" }}>
                                                        +{reelTags?.length - 2} more
                                                    </Typography>
                                                )}
                                            </Box>
                                        </CardContent>
                                    </Card>
                                </Fade>
                            </Grid>
                        )
                    })
                }
            </Grid>

            {/* Empty State */}
            {
                !isPending && !reels?.length && !uploads?.length && (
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
                            {searchQuery || filterStatus !== "all" || filterCategory !== "all"
                                ? "Try adjusting your search or filters"
                                : "Get started by adding your first reel"}
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={handleAddReel}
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
                    </Box>
                )
            }
            <CustomPagination<ReelDataType>
                filteredData={reels || []}
                page={page}
                limit={pageSize}
                total={totalCount || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Reels"
            />
            {/* Context Menu */}
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            >
                {menuReel?.status !== REEL_STATUS?.processing?.value &&
                    [<MenuItem
                        key={1}
                        onClick={() => {
                            const reel = reels.find((r) => r.id === menuReel?.id)
                            if (reel) handleViewReel(reel)
                        }}
                    >
                        <PlayArrow sx={{ mr: 1 }} />
                        View Reel
                    </MenuItem>, <MenuItem
                        key={2}
                        onClick={() => viewVideoDetails()}
                    >
                        <Info sx={{ mr: 1 }} />
                        View Details
                    </MenuItem>,
                    <MenuItem
                        key={3}
                        onClick={() => {
                            const reel = reels.find((r) => r.id === menuReel?.id)
                            if (reel) handleEditReel(reel)
                        }}
                    >
                        <Edit sx={{ mr: 1 }} />
                        Edit
                    </MenuItem>].map((menu) => (
                        menu
                    ))
                }
                <MenuItem
                    onClick={() => {
                        const reel = reels.find((r) => r.id === menuReel?.id)
                        if (reel) handleDeleteReel(reel)
                    }}
                >
                    <Delete sx={{ mr: 1 }} color="error" />
                    Delete
                </MenuItem>
            </Menu>

            {/* Add/Edit Dialog */}
            <AddEditModal setUploads={setUploads} isAddEditOpen={isAddEditOpen} setIsAddEditOpen={setIsAddEditOpen} selectedReel={selectedReel} setSelectedReel={setSelectedReel} />

            {/* Video Player Dialog */}
            <VideoPlayer isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={{ name: selectedReel?.name, video_sign_url: selectedReel?.video_sign_url }} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
            {/* Delete Confirmation Dialog */}
            <DeleteModal isDeleteConfirmOpen={isDeleteConfirmOpen} selectedReel={selectedReel} setIsDeleteConfirmOpen={setIsDeleteConfirmOpen} setSelectedReel={setSelectedReel} />
        </Box >
    )
}
