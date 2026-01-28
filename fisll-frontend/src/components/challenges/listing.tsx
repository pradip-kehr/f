import { useEffect, useState } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    Button,
    Grid,
    Chip,
    Avatar,
    Menu,
    MenuItem,
    useTheme,
    alpha,
    TextField,
    InputAdornment,
    Paper,
} from "@mui/material"
import { useNavigate } from "react-router"

import { formatNumber, getStatusColor, STATUS } from "@/util"
import { CreateChallengeDialog } from "./add-edit"
import { useGetChallengeListStats, useGetChallenges } from "@/services/challenges"
import { ChallengeIntroVideoUploadState, ChallengeType } from "@/services/challenges/type"
import ChallengeLisingLoader from "./listing-skeleton"

import CustomPagination from "@/components/common/CustomPagination"
import DotUpDownLoader from "@/components/common/dot-loader"

import useDebounce from "@/hooks/useDebounce"
import UploadProcessIntroVideo from "./upload-process-intro-video"

import Add from "@mui/icons-material/Add"
import Edit from "@mui/icons-material/Edit"
import Delete from "@mui/icons-material/Delete"
import School from "@mui/icons-material/School"
import Person from "@mui/icons-material/Person"
import Search from "@mui/icons-material/Search"
import PlayArrow from "@mui/icons-material/PlayArrow"
import Visibility from "@mui/icons-material/Visibility"
import AutoAwesome from "@mui/icons-material/AutoAwesome"
import EmojiEvents from "@mui/icons-material/EmojiEvents"

const ChallengeManagement = () => {
    const theme = useTheme()
    const [challenges, setChallenges] = useState<ChallengeType[]>([])
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [filter, setFilter] = useState<"all" | keyof typeof STATUS>("all")
    const navigate = useNavigate()
    // const [reelUploads, setReelUploads] = useState<UploadState[]>([]);
    const [challengeUploads, setChallengeUploads] = useState<ChallengeIntroVideoUploadState[]>([])
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(12)
    const [searchQuery, setSearchQuery] = useState("")
    const debouncedSearch = useDebounce(searchQuery, 500, () => {
        setPage(1)
    })
    const { data, isPending } = useGetChallenges({
        page,
        pageSize,
        search: debouncedSearch,
        status: filter === "all" ? "" : filter,
    })
    const { data: challengeStats, isPending: challengeStatsPending } = useGetChallengeListStats()
    useEffect(() => {
        setChallenges(data?.data || [])
    }, [JSON.stringify(data?.data)])

    const handleMenuClose = () => {
        setAnchorEl(null)
    }
    
    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    return (
        <Box sx={{ p: 3, backgroundColor: "background.default", minHeight: "100vh" }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                color: "white",
                                aspectRatio: 1,
                                flex: "0 0 40px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <EmojiEvents />
                        </Box>
                        <Box>
                            <Typography variant="h4" fontWeight={700} color="text.primary">
                                Challenge Management
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Create and manage engaging challenges for your community
                            </Typography>
                        </Box>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                            py: 1.5,
                            textTransform: "none",
                            fontWeight: 600,
                            boxShadow: "0 8px 32px rgba(102, 126, 234, 0.3)",
                            "&:hover": {
                                transform: "translateY(-2px)",
                                boxShadow: "0 12px 40px rgba(102, 126, 234, 0.4)",
                            },
                            transition: "all 0.3s ease",
                        }}
                        onClick={() => setCreateDialogOpen(true)}
                    >
                        Create Challenge
                    </Button>
                </Box>

                {/* Stats Cards */}
                <Grid container spacing={3} sx={{ mb: 3 }}>
                    {[
                        {
                            label: "Total Challenges",
                            value: challengeStats?.total || 0,
                            color: "#667eea",
                            icon: <PlayArrow />,
                        },
                        {
                            label: "Active",
                            value: challengeStats?.total_active || 0,
                            color: "#10b981",
                            icon: <PlayArrow />,
                        },
                        { label: "Draft", value: challengeStats?.total_draft || 0, color: "#f59e0b", icon: <Edit /> },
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
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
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

                {/* Filter Tabs */}
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", flexDirection: "column" }}>
                    <TextField
                        placeholder="Search Challenges..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ flexGrow: 1, mb: 2 }}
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
                    <Box sx={{ display: "flex", gap: 1, mb: 0 }}>
                        {[
                            { key: "all", label: "All Challenges" },
                            { key: "active", label: "Active" },
                            { key: "draft", label: "Draft" },
                        ].map((tab) => (
                            <Button
                                key={tab.key}
                                variant={filter === tab.key ? "contained" : "outlined"}
                                onClick={() => setFilter(tab.key as any)}
                                sx={{
                                    borderRadius: 2,
                                    px: 3,
                                    py: 1,
                                    textTransform: "none",
                                    fontWeight: 600,
                                    ...(filter === tab.key
                                        ? {
                                              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                              color: "white",
                                              border: "none",
                                              "&:hover": {
                                                  transform: "translateY(-2px)",
                                                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                              },
                                              transition: "all 0.3s ease",
                                          }
                                        : {
                                              borderColor: alpha(theme.palette.primary.main, 0.3),
                                              color: "text.primary",
                                              // "&:hover": {
                                              //     backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                              //     borderColor: theme.palette.primary.main,
                                              // },
                                          }),
                                }}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </Box>
                </Box>
            </Box>

            {/* Challenge Cards */}
            <Grid container spacing={3}>
                {!isPending &&
                    challenges?.map((challenge) => {
                        const tags = challenge?.tags?.split(",")
                        {
                            /* const uploadChallengeReelData = reelUploads.find((reel) => reel.id === challenge.id); */
                        }
                        {
                            /* if (uploadChallengeReelData) { */
                        }
                        {
                            /*     return <UploadChallengeReel challenge={challenge} key={challenge.id} setReelUploads={setReelUploads} reelUploadData={uploadChallengeReelData} /> */
                        }
                        {
                            /* } */
                        }
                        const isChallengeUploads = challengeUploads.find((upload) => upload.id === challenge.id)
                        return (
                            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={challenge.id}>
                                <Card
                                    sx={{
                                        borderRadius: 3,
                                        overflow: "hidden",
                                        cursor: "pointer",
                                        transition: "all 0.3s ease",
                                        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                                        height: 300, // Fixed height for all cards
                                        display: "flex",
                                        flexDirection: "column",
                                        "&:hover": {
                                            transform: "translateY(-8px)",
                                            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
                                            borderColor: "transparent",
                                        },
                                    }}
                                    onClick={() => {
                                        navigate(`/challenges/${challenge.id}`)
                                    }}
                                >
                                    <CardContent sx={{ p: 3, flex: 1, display: "flex", flexDirection: "column" }}>
                                        {/* Header with Status and XP */}
                                        <Box
                                            sx={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "flex-start",
                                                mb: 2,
                                            }}
                                        >
                                            <Chip
                                                label={challenge.status.toUpperCase()}
                                                size="small"
                                                sx={{
                                                    backgroundColor: getStatusColor(challenge.status).backgroundColor,
                                                    color: getStatusColor(challenge.status).color,
                                                    fontWeight: 600,
                                                    fontSize: "0.75rem",
                                                }}
                                            />
                                            {challenge.auto_approve && (
                                                <Chip
                                                    icon={<AutoAwesome color="secondary" sx={{ color: "#fff" }} />}
                                                    label={challenge.auto_approve ? "Auto Approved" : "Manual Approved"}
                                                    size="small"
                                                    sx={{
                                                        backgroundColor: "#f59e0b",
                                                        color: "#fff",
                                                        fontWeight: 600,
                                                        fontSize: "0.75rem",
                                                    }}
                                                />
                                            )}
                                        </Box>

                                        {/* Title and Category */}
                                        <Box sx={{ mb: 2 }}>
                                            <Typography
                                                variant="h6"
                                                fontWeight={700}
                                                color="text.primary"
                                                sx={{ mb: 0.5 }}
                                            >
                                                {challenge.title}
                                            </Typography>

                                            {/* <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}> */}
                                            {/*     <Chip label={challenge.category} size="small" variant="outlined" sx={{ fontSize: "0.75rem" }} /> */}
                                            {/* </Box> */}
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{
                                                    mb: 2,
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden",
                                                }}
                                            >
                                                {challenge.description}
                                            </Typography>

                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    mb: 2,
                                                }}
                                            >
                                                <Box>
                                                    <Box
                                                        sx={{ display: "flex", alignItems: "center", gap: 0.5, my: 1 }}
                                                    >
                                                        <Person sx={{ fontSize: 14, color: "text.secondary" }} />
                                                        <Typography variant="caption" color="text.secondary">
                                                            Created by {challenge?.creator?.display_name}
                                                        </Typography>
                                                    </Box>
                                                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                                                        {tags?.slice(0, 2)?.map(
                                                            (tag: string) =>
                                                                tag && (
                                                                    <Chip
                                                                        key={tag}
                                                                        label={tag.startsWith("#") ? tag : `#${tag}`}
                                                                        size="small"
                                                                        sx={{
                                                                            fontSize: "0.6rem",
                                                                            height: 16,
                                                                            backgroundColor:
                                                                                theme.palette.mode === "light"
                                                                                    ? "rgba(102, 126, 234, 0.1)"
                                                                                    : "rgba(102, 126, 234, 0.2)",
                                                                            color: "#667eea",
                                                                        }}
                                                                    />
                                                                ),
                                                        )}
                                                        {(tags?.length || 0) > 2 && (
                                                            <Typography
                                                                variant="caption"
                                                                color="text.secondary"
                                                                sx={{ fontSize: "0.6rem" }}
                                                            >
                                                                +{(tags?.length || 0) - 2} more
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                    <Box
                                                        sx={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            mt: 1,
                                                            gap: 0.5,
                                                            backgroundColor: alpha("#f59e0b", 0.1),
                                                            borderRadius: 2,
                                                            px: 1.5,
                                                            py: 0.5,
                                                            border: `1px solid ${alpha("#f59e0b", 0.2)}`,
                                                        }}
                                                    >
                                                        <EmojiEvents sx={{ fontSize: 16, color: "#f59e0b" }} />
                                                        <Typography variant="body2" fontWeight={700} color="#f59e0b">
                                                            {challenge?.xp} XP
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                                <Box sx={{ textAlign: "center" }}>
                                                    <Typography variant="h6" fontWeight={700} color="primary.main">
                                                        {formatNumber(challenge?.total_tag_reels || 0)}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Reels
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </Box>

                                        {/* Stats */}
                                        {/* <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}> */}
                                        {/* <Box sx={{ textAlign: "center" }}> */}
                                        {/*     <Typography variant="h6" fontWeight={700} color="success.main"> */}
                                        {/*         {challenge?.total_active_reels || 0} */}
                                        {/*     </Typography> */}
                                        {/*     <Typography variant="caption" color="text.secondary"> */}
                                        {/*         Approved */}
                                        {/*     </Typography> */}
                                        {/* </Box> */}
                                        {/* <Box sx={{ textAlign: "center" }}> */}
                                        {/*     <Typography variant="h6" fontWeight={700} color="warning.main"> */}
                                        {/*         {challenge?.total_active_reels || 0} */}
                                        {/*     </Typography> */}
                                        {/*     <Typography variant="caption" color="text.secondary"> */}
                                        {/*         In Review */}
                                        {/*     </Typography> */}
                                        {/* </Box> */}
                                        {/* </Box> */}
                                        {isChallengeUploads && (
                                            <UploadProcessIntroVideo
                                                challengeUploads={isChallengeUploads}
                                                setChallengeUploads={setChallengeUploads}
                                            />
                                        )}

                                        {/* Spacer to push attached course to bottom */}
                                        <Box sx={{ flex: 1 }} />

                                        {/* Attached Course or Placeholder */}
                                        <Box
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 1.5,
                                                p: 2,
                                                backgroundColor: challenge.course?.id
                                                    ? alpha(theme.palette.primary.main, 0.05)
                                                    : alpha(theme.palette.grey[500], 0.05),
                                                borderRadius: 2,
                                                border: `1px solid ${
                                                    challenge.course?.id
                                                        ? alpha(theme.palette.primary.main, 0.1)
                                                        : alpha(theme.palette.grey[500], 0.1)
                                                }`,
                                                minHeight: 56, // Consistent height for this section
                                            }}
                                        >
                                            {challenge.course?.id ? (
                                                <>
                                                    <Avatar
                                                        src={challenge.course?.thumbnail}
                                                        sx={{ width: 32, height: 32 }}
                                                    />
                                                    <Box sx={{ flex: 1 }}>
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            sx={{ display: "block" }}
                                                        >
                                                            Attached Game
                                                        </Typography>
                                                        <Typography
                                                            variant="body2"
                                                            fontWeight={600}
                                                            color="text.primary"
                                                            sx={{
                                                                mb: 2,
                                                                display: "-webkit-box",
                                                                WebkitLineClamp: 1,
                                                                WebkitBoxOrient: "vertical",
                                                                overflow: "hidden",
                                                            }}
                                                        >
                                                            {challenge.course?.title}
                                                        </Typography>
                                                    </Box>
                                                    <School sx={{ color: "primary.main", fontSize: 20 }} />
                                                </>
                                            ) : (
                                                <>
                                                    <Box
                                                        sx={{
                                                            width: 32,
                                                            height: 32,
                                                            borderRadius: "50%",
                                                            backgroundColor: alpha(theme.palette.grey[500], 0.1),
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                        }}
                                                    >
                                                        <Avatar src={""} sx={{ width: 32, height: 32 }} />
                                                    </Box>
                                                    <Box sx={{ flex: 1 }}>
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            sx={{
                                                                display: "block",
                                                                mb: 2,
                                                                WebkitBoxOrient: "vertical",
                                                                overflow: "hidden",
                                                            }}
                                                        >
                                                            No Game Attached
                                                            <br />
                                                            Standalone Challenge
                                                        </Typography>
                                                    </Box>
                                                    <School sx={{ color: "grey.400", fontSize: 16 }} />
                                                </>
                                            )}
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        )
                    })}
                {isPending &&
                    [...new Array(3)].map((_, i) => (
                        <Grid size={{ xs: 12, md: 6, lg: 4 }} key={i}>
                            <ChallengeLisingLoader />
                        </Grid>
                    ))}
                {!isPending && challenges?.length === 0 && (
                    <Grid size={{ xs: 12 }}>
                        <Paper
                            sx={{
                                textAlign: "center",
                                py: 8,
                                border: "2px dashed",
                                borderColor: "divider",
                                borderRadius: 3,
                            }}
                        >
                            <EmojiEvents sx={{ fontSize: 80, color: "text.disabled", mb: 2 }} />
                            <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                                No Challenges Found
                            </Typography>
                            <Typography variant="body2" color="text.disabled">
                                {searchQuery
                                    ? "Try adjusting your filters or search query"
                                    : "Currently there are no challenges available"}
                            </Typography>
                        </Paper>
                    </Grid>
                )}
            </Grid>
            <CustomPagination<ChallengeType>
                filteredData={challenges || []}
                page={page}
                limit={pageSize}
                total={challengeStats?.total || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Challenges"
                pageSizeOptions={[12, 24, 48, 96]}
            />

            {/* Action Menu */}
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            >
                <MenuItem onClick={handleMenuClose}>
                    <Visibility sx={{ mr: 1 }} />
                    View Details
                </MenuItem>
                <MenuItem onClick={handleMenuClose}>
                    <Edit sx={{ mr: 1 }} />
                    Edit Challenge
                </MenuItem>
                <MenuItem onClick={handleMenuClose}>
                    <Delete sx={{ mr: 1, color: "error.main" }} />
                    Delete Challenge
                </MenuItem>
            </Menu>
            <CreateChallengeDialog
                open={createDialogOpen}
                onClose={() => setCreateDialogOpen(false)}
                onSubmit={() => {}}
                challengeUploads={challengeUploads}
                setChallengeUploads={setChallengeUploads}
            />
            {/* setReelUploads={setReelUploads} */}
            {/* reelUploads={reelUploads} */}
        </Box>
    )
}
export default ChallengeManagement
