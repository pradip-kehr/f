import React, { useState } from "react"
import {
    Box,
    Typography,
    Chip,
    Avatar,
    IconButton,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    alpha,
    Skeleton,
    useTheme,
    Stack,
} from "@mui/material"
import { DEFAULT_LIMIT, formatDate, getStatusColor, STATUS } from "@/util"
import { ReelDataType, } from "@/services/reel/type"
import CustomPagination from "@/components/common/CustomPagination"
import { useNavigate } from "react-router"
import { useGetReelsByTag } from "@/services/reel"

import PlayCircle from "@mui/icons-material/PlayCircle"
import Visibility from "@mui/icons-material/Visibility"
import VideoLibrary from "@mui/icons-material/VideoLibrary"

const stageInfo = { label: STATUS.processing.value, color: "#607d8b" };
type ChallengeReelTabProps = {
    reel?: ReelDataType
    handleViewReel: (reel?: ReelDataType | null) => void
}
const ChallengeReelTab = ({ reel, handleViewReel }: ChallengeReelTabProps) => {
    const theme = useTheme();
    const navigate = useNavigate();
    const [page, setPage] = useState(1)
    const [pageSize, setRowsPerPage] = useState(DEFAULT_LIMIT);
    const { data: reelsData, isPending: isReelsPending } = useGetReelsByTag({ page, pageSize, search: reel?.tags || "", status: "all" });

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }

    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }
    return (
        <Box sx={{ p: 3 }}>
            <List>
                {!isReelsPending && reelsData?.data?.map((submission,) => {
                    const reelTags = (submission?.tags || "").split(",");
                    return (
                        <React.Fragment key={submission.id}>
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
                                    ...(submission.status === STATUS.processing.value ? {
                                        background: `linear-gradient(45deg, ${stageInfo.color}15, ${stageInfo.color}25, ${stageInfo.color}15)`,
                                        backgroundSize: "200% 200%",
                                        animation: "gradientShift 4s ease-in-out infinite",
                                        "@keyframes gradientShift": {
                                            "0%": { backgroundPosition: "0% 50%" },
                                            "50%": { backgroundPosition: "100% 50%" },
                                            "100%": { backgroundPosition: "0% 50%" },
                                        }
                                    } : {})
                                }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewReel(submission);
                                }}
                                secondaryAction={submission?.status !== STATUS?.processing.value ?
                                    <Box sx={{ display: "flex", gap: 1 }}>
                                        <IconButton size="small" onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/reels/${submission?.id}`);
                                        }}>
                                            <Visibility />
                                        </IconButton>
                                    </Box> : <></>
                                }
                            >
                                <ListItemAvatar>
                                    <Avatar src={submission?.creator?.user_profile} />
                                </ListItemAvatar>
                                <Box sx={{ position: "relative" }}>
                                    {submission?.status === STATUS?.processing.value ?
                                        <Skeleton variant="rounded" width={80} height={80} sx={{
                                            width: 80,
                                            height: 80,
                                            borderRadius: 2,
                                            objectFit: "cover",
                                            mr: 2,
                                        }} /> :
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
                                        />}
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
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                            <Typography variant="subtitle1" fontWeight={600}>
                                                {submission.name}
                                            </Typography>
                                            <Chip
                                                label={STATUS?.[submission?.status as keyof typeof STATUS].label}
                                                size="small"
                                                sx={{
                                                    backgroundColor: alpha(getStatusColor(submission.status).color, 0.1),
                                                    color: getStatusColor(submission.status).color,
                                                    fontWeight: 600,
                                                }}
                                            />
                                        </Box>
                                    }
                                    secondary={
                                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5, display: "inline" }} onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/users/${submission.creator.username}`)
                                            }}>
                                                By {submission.creator.display_name || submission.creator.first_name} •&nbsp;
                                                {formatDate(submission.createdAt)}
                                            </Typography>
                                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                                                {reelTags?.length > 0 && reelTags?.slice(0, 4)?.map((tag: string) => (tag &&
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
                                                {reelTags?.length > 4 && (
                                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.6rem" }}>
                                                        +{reelTags?.length - 4} more
                                                    </Typography>
                                                )}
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
                            </ListItem>
                        </React.Fragment>
                    )
                })}
                {isReelsPending && [...new Array(3)].map((_, i) => (
                    <ReelLoader key={i} />
                ))}
            </List>
            {
                !isReelsPending && !reelsData?.data?.length && (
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
                    </Box>
                )
            }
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
    )
}
export default ChallengeReelTab;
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
                mb: 1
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
    );
}
