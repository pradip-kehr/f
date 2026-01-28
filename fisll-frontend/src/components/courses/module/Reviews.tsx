import { useState, useEffect, useRef } from "react"
import {
    Box,
    Card,
    CardContent,
    Typography,
    Grid,
    TextField,
    Button,
    Chip,
    Avatar,
    Stack,
    Paper,
    IconButton,
    InputAdornment,
    Skeleton,
    alpha,
    useTheme,
} from "@mui/material"
import SearchIcon from "@mui/icons-material/Search"
import ExpandMoreIcon from "@mui/icons-material/ExpandMore"
import ExpandLessIcon from "@mui/icons-material/ExpandLess"
import { ArrowBack, Assignment } from "@mui/icons-material"
import { useNavigate, useParams } from "react-router"
import { useGetCourseModuleById, useGetCourseModuleReviews } from "@/services/course"
import useDebounce from "@/hooks/useDebounce"
import { CourseModuleReviewDataType } from "@/services/course/types"
import { formatDate } from "@/util"
import CustomPagination from "@/components/common/CustomPagination"
import ReviewReply from "./ReviewReply"
import ReplyIcon from "@mui/icons-material/Reply"
import DeleteIcon from '@mui/icons-material/Delete';
import DeleteReview from "./DeleteReview"

const ReviewsPage = () => {
    const theme = useTheme();
    const [reviews, setReviews] = useState<CourseModuleReviewDataType[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10);
    const [sortBy, setSortBy] = useState<"desc" | "asc">("desc");
    const [totalCount, setTotalCount] = useState(0);
    const [expandedReview, setExpandedReview] = useState<string | null>(null)
    const { moduleId } = useParams<{ moduleId: string }>();
    const { data: courseModuleData, isPending: isCourseModulePending } = useGetCourseModuleById(moduleId || "");
    const [expanded, setExpanded] = useState(false);
    const [showButton, setShowButton] = useState(false);
    const textRef = useRef<HTMLParagraphElement | null>(null);
    const navigate = useNavigate();
    const debunceSearchTerm = useDebounce(searchTerm, 500);
    const [selectedReview, setSelectedReview] = useState<string | null>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const { data: courseModuleReviews, isPending: isCourseModuleReviewPending } = useGetCourseModuleReviews({ module_id: moduleId || "", page, pageSize, search: debunceSearchTerm, order: sortBy });
    useEffect(() => {
        setReviews(courseModuleReviews?.data || []);
        setTotalCount(courseModuleReviews?.total || 0);
    }, [courseModuleReviews]);
    useEffect(() => {
        if (textRef.current) {
            const el = textRef.current;
            const isOverflowing = el.scrollHeight > el.clientHeight + 2;
            setShowButton(isOverflowing);
        }
    }, [JSON.stringify(courseModuleData?.data?.description)]);

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }
    const openDeleteModal = (review_id: string) => {
        setIsDeleteConfirmOpen(true)
        setSelectedReview(review_id)
    }
    return (
        <Box>
            <Card
                sx={{
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    p: 3,
                    mb: 4,
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                    <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>
                            <IconButton onClick={() => {
                                navigate(`/games/${courseModuleData?.data?.course?.id}`);
                            }} sx={{ color: "white", mr: 2 }}> <ArrowBack />
                            </IconButton>
                            {isCourseModulePending ? <Skeleton variant="text" width={200} height={20} /> :
                                courseModuleData?.data?.course?.title
                            }
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                            {isCourseModulePending ? <Skeleton variant="text" width={500} height={40} /> :
                                <>{courseModuleData?.data?.title}</>
                            }
                        </Typography>
                        <Typography
                            variant="body1"
                            ref={textRef}
                            sx={{
                                mb: 2,
                                opacity: 0.9,
                                display: "-webkit-box",
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                WebkitLineClamp: expanded ? "none" : 2,
                            }}>
                            {courseModuleData?.data?.description || ""}
                        </Typography>
                        {expanded && (
                            <Grid container>
                                {!!courseModuleData?.data?.learning_objective?.length && (
                                    <Grid size={{ xs: 12, md: 5 }}>
                                        <Typography
                                            variant="h6"
                                            sx={{
                                                mb: 1.5,
                                                opacity: 0.95,
                                                fontWeight: 600,
                                            }}
                                        >
                                            Learning Objectives
                                        </Typography>

                                        <Box
                                            component="ul"
                                            sx={{
                                                pl: 3,
                                                listStyleType: "disc",
                                                m: 0,
                                                display: "flex",
                                                flexDirection: "column",
                                                gap: 1,
                                            }}
                                        >
                                            {courseModuleData?.data?.learning_objective?.map((item, index) => (
                                                <Box component="li" key={index}>
                                                    <Typography
                                                        variant="body1"
                                                        sx={{ opacity: 0.9, lineHeight: 1.5 }}
                                                    >
                                                        {item}
                                                    </Typography>
                                                </Box>
                                            ))}
                                        </Box>
                                    </Grid>)}
                                {!!courseModuleData?.data?.key_takeaways?.length && (
                                    <Grid size={{ xs: 12, md: 5 }}>
                                        <Typography
                                            variant="h6"
                                            sx={{
                                                mb: 1.5,
                                                opacity: 0.95,
                                                fontWeight: 600,
                                            }}
                                        >
                                            Key Takeaways
                                        </Typography>

                                        <Box
                                            component="ul"
                                            sx={{
                                                pl: 3,
                                                listStyleType: "disc",
                                                m: 0,
                                                display: "flex",
                                                flexDirection: "column",
                                                gap: 1,
                                            }}
                                        >
                                            {courseModuleData?.data?.key_takeaways?.map((item, index) => (
                                                <Box component="li" key={index}>
                                                    <Typography
                                                        variant="body1"
                                                        sx={{ opacity: 0.9, lineHeight: 1.5 }}
                                                    >
                                                        {item}
                                                    </Typography>
                                                </Box>
                                            ))}
                                        </Box>
                                    </Grid>)}
                            </Grid>)}
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
                            {isCourseModulePending ?
                                <Skeleton variant="text" width={20} height={20} /> :
                                <Chip label={courseModuleData?.data?.status || ""} sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white", textTransform: "capitalize" }} />
                            }
                        </Box>
                        {showButton && (
                            <Button
                                variant="text"
                                onClick={() => setExpanded((prev) => !prev)}
                                sx={{
                                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '10px 16px',
                                    fontSize: '13px',
                                    fontWeight: '500',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease-in-out',
                                    boxShadow: '0 2px 4px rgba(102, 126, 234, 0.2)',
                                    textTransform: 'none',
                                    letterSpacing: '0.3px',
                                }}
                            >
                                {expanded ? "Show Less" : "Show More"}
                            </Button>
                        )}
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                            {/* {courseModuleData?.data?.task_type && ( */}
                            {/*     <Chip */}
                            {/*         onClick={() => { }} */}
                            {/*         label={`Type: ${courseModuleData?.data?.task_type}`} */}
                            {/*         sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white", textTransform: "capitalize" }} */}
                            {/*     />)} */}
                        </Box>
                    </Box>
                </Box>
            </Card >

            {/* Search and Filter */}
            < Card sx={{ mb: 4, p: 3 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 10 }}>
                        <TextField
                            fullWidth
                            placeholder="Search reviews by author, title, or content..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setPage(1)
                            }}
                            sx={{ flexGrow: 1, mb: 2 }}
                            slotProps={{
                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon sx={{ color: "text.secondary" }} />
                                        </InputAdornment>
                                    ),
                                }
                            }}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 2 }}>
                        <Stack direction="row" spacing={1}>
                            {[{ key: 'desc', label: "Recent" }, { key: 'asc', label: "Oldest" }].map(({ key, label }) => {
                                return (
                                    <Button
                                        key={key}
                                        variant={sortBy === key ? "contained" : "outlined"}
                                        onClick={() => setSortBy(key as 'desc' | 'asc')}
                                        sx={{
                                            borderRadius: 2,
                                            px: 3,
                                            py: 1,
                                            textTransform: "none",
                                            fontWeight: 600,
                                            ...(sortBy === key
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
                                        {label}
                                    </Button>
                                )
                            })}
                        </Stack>
                    </Grid>
                </Grid>
            </Card >

            <Stack spacing={3} sx={{ mb: 4 }}>
                {isCourseModuleReviewPending ? <ReviewSkeleton count={2} /> :
                    reviews.map((review) => (
                        <Card
                            key={review.id}
                            sx={{
                                transition: "all 0.3s ease",
                                "&:hover": {
                                    transform: "translateX(4px)",
                                    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
                                    borderColor: "primary.main",
                                },
                                borderLeft: "4px solid transparent",
                            }}
                        >
                            <CardContent>
                                <Box
                                    sx={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "flex-start",
                                        mb: 2,
                                    }}
                                >
                                    <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
                                        <Avatar src={review.creator.profile_url} sx={{ bgcolor: "primary.main", width: 40, height: 40 }}>
                                            {review?.creator?.first_name || ""} {review?.creator?.last_name || ""}
                                        </Avatar>
                                        <Box>
                                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                                {review?.creator?.display_name || ""}
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                                {formatDate(review.createdAt)}
                                            </Typography>
                                        </Box>
                                    </Box>
                                    <DeleteIcon sx={{ color: "error.main", fontSize: 20, cursor: "pointer" }} onClick={() => openDeleteModal(review.id)} />
                                </Box>
                                <Typography
                                    variant="body1"
                                    sx={{
                                        color: "#4B5563",
                                        mb: 2,
                                        lineHeight: 1.6,
                                    }}
                                >
                                    {review.content}
                                </Typography>
                                {review.reply_count > 0 && (
                                    <Box sx={{ mb: 2 }}>
                                        <Button
                                            size="small"
                                            startIcon={expandedReview === review.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                                            onClick={() =>
                                                setExpandedReview(expandedReview === review.id ? null : review.id)
                                            }
                                            sx={{
                                                color: theme.palette.primary.main,
                                                textTransform: "none",
                                                transition: "all 0.3s ease",
                                                "&:hover": {
                                                    backgroundColor: `${theme.palette.primary.main}15`,
                                                },
                                            }}
                                        >
                                            {review.reply_count} Reply{review.reply_count !== 1 ? "s" : ""}
                                        </Button>
                                    </Box>
                                )}
                                <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                                    {!expandedReview && review.reply_count === 0 && (
                                        <Button
                                            size="small"
                                            variant="text"
                                            startIcon={<ReplyIcon />}
                                            onClick={() => setExpandedReview(review.id)}
                                            sx={{
                                                color: "#6B7280",
                                                transition: "all 0.3s ease",
                                                "&:hover": {
                                                    bgcolor: "#F3F4F6",
                                                    transform: "scale(1.05)",
                                                },
                                            }}
                                        >
                                            Reply
                                        </Button>
                                    )}
                                </Box>
                                {expandedReview === review.id && <ReviewReply openDeleteModal={openDeleteModal} review_id={review.id} expandedReview={expandedReview} setExpandedReview={setExpandedReview} replies_count={review?.reply_count || 0} />}
                            </CardContent>
                        </Card>
                    ))}
                {!isCourseModuleReviewPending && reviews.length === 0 && (
                    <Box
                        sx={{
                            textAlign: "center",
                            py: 8,
                            border: "2px dashed",
                            borderColor: "divider",
                            borderRadius: 3,
                        }}
                    >
                        <Assignment sx={{ fontSize: 80, color: "text.disabled", mb: 2 }} />
                        <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                            No reviews found
                        </Typography>
                    </Box>
                )}
            </Stack>

            {/* Pagination */}
            <CustomPagination
                name="Module Reviews"
                filteredData={reviews || []}
                page={page}
                limit={pageSize}
                total={totalCount || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
            />
            <DeleteReview isDeleteConfirmOpen={isDeleteConfirmOpen} handleDeleteModalClose={() => setIsDeleteConfirmOpen(false)} id={selectedReview || ""} />
        </Box >
    )
}

export default ReviewsPage;
export function ReviewSkeleton({ count = 3 }: { count?: number }) {
    return (
        <Stack spacing={3}>
            {Array.from({ length: count }).map((_, i) => (
                <Paper
                    key={i}
                    elevation={0}
                    sx={{
                        p: 3,
                        borderRadius: 3,
                        border: "1px solid",
                        borderColor: "divider",
                    }}
                >
                    {/* Header */}
                    <Stack direction="row" spacing={2} alignItems="center">
                        <Skeleton variant="circular" width={48} height={48} />

                        <Box flex={1}>
                            <Skeleton variant="text" width="30%" height={20} />
                            <Skeleton variant="text" width="20%" height={18} />
                        </Box>
                    </Stack>

                    {/* Content */}
                    <Box mt={2}>
                        <Skeleton variant="text" width="95%" height={18} />
                        <Skeleton variant="text" width="85%" height={18} />
                        <Skeleton variant="text" width="70%" height={18} />
                    </Box>
                </Paper>
            ))}
        </Stack>
    );
}
