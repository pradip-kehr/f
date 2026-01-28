
import { useState, useRef, useEffect, useOptimistic, startTransition } from "react"
import {
    Box,
    Container,
    Typography,
    Stack,
    Chip,
    Avatar,
    Paper,
    useTheme,
    IconButton,
    Button,
    Divider,
    Card,
    Skeleton,
    CardContent,
    CardActions,
} from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined"
import ThumbUpIcon from "@mui/icons-material/ThumbUp"
import CommentOutlinedIcon from "@mui/icons-material/CommentOutlined"
import { CommentSection } from "@/components/courses/details/discussion/CommentItem"
import { Link, useParams } from "react-router"
import { useGetForumDetailById, useLikeForum } from "@/services/cohortsGroup"
import { ForumType } from "@/services/cohortsGroup/cohortsGroupType"
import moment from "moment"
import { TextWithLinks } from "@/components/cohortsGroups/LinkPreviewCard"
import { useAppSelector } from "@/hooks/reduxHooks"
import { Delete, Edit } from "@mui/icons-material"
import DeleteGroupForum from "@/components/cohortsGroupsForums/deleteGroupForum"
import AddForumDialog from "@/components/cohortsGroupsForums/addForumDialog"

export default function DiscussionDetailPage({ is_course }: { is_course?: boolean }) {
    const [, setId] = useState<string>("")
    const theme = useTheme()
    const { id: group_course_id, discussion_id } = useParams<{ discussion_id: string, id: string, }>();
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [openAddForumDialog, setOpenAddForumDialog] = useState(false);
    const [like, setLike] = useState({
        isLiked: false,
        likes: 0,
    })
    const [forumDetail, setForumDetail] = useState<ForumType>();
    const { data: forumData, isPending } = useGetForumDetailById({ forumId: discussion_id || "" });
    const [likeOptimistic, setLikeOptimistic] = useOptimistic(like,
        (c, n: boolean) => {
            return {
                isLiked: n,
                likes: c?.isLiked ? (c.likes) - 1 || 0 : c.likes + 1,
            };
        }
    );
    const userDetails = useAppSelector((store) => store?.user?.details);
    const contentRef = useRef<HTMLDivElement>(null)
    const { mutateAsync: likeForum } = useLikeForum();
    useEffect(() => {
        setForumDetail(forumData?.data);
        setLike({
            isLiked: !!forumData?.data?.liked,
            likes: forumData?.data?.like_count || 0,
        })
    }, [JSON.stringify(forumData)]);

    useEffect(() => {
        const unwrapdiscussion_id = async () => {
            const unwrapped = await Promise.resolve({ id: discussion_id || "" })
            setId(unwrapped.id)
        }
        unwrapdiscussion_id()
    }, [discussion_id])

    const handleLike = () => {
        startTransition(async () => {
            let newData = {
                isLiked: !like?.isLiked,
                likes: like?.isLiked ? (like.likes) - 1 || 0 : like.likes + 1,
            }
            setLikeOptimistic(!like?.isLiked);
            const res = await likeForum({
                forumId: forumDetail?.id || "",
                userId: userDetails?.id || "",
            })
            if (!res) return;
            setLike(newData);
        })
    }

    return (
        <Box
            sx={{
                minHeight: "100vh",
                bgcolor: "background.default",
                pb: 6,
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    bgcolor: "background.paper",
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    py: 2,
                    position: "sticky",
                    top: 0,
                    zIndex: 10,
                    backdropFilter: "blur(8px)",
                    // bgcolor: theme.palette.mode === "dark" ? "rgba(30, 41, 59, 0.9)" : "rgba(255, 255, 255, 0.9)",
                }}
            >
                <Stack direction="row" alignItems="center" spacing={2}>
                    <Link to={is_course ? `/games/${group_course_id || ""}/discussion` : `/cohorts-groups/${group_course_id}`} style={{ textDecoration: "none" }}>
                        <IconButton>
                            <ArrowBackIcon />
                        </IconButton>
                    </Link>
                    <Box sx={{ flex: 1 }} >
                        <Typography variant="h4" sx={{ fontWeight: 600 }}> Discussion </Typography>
                        <Typography variant="subtitle1" >
                            {forumDetail?.course?.title || forumDetail?.group?.name || ""}
                        </Typography>
                    </Box>

                </Stack>
            </Box>
            {isPending ? <ForumPostSkeleton /> :
                <Container maxWidth="lg" sx={{ mt: 3 }}>
                    <Paper
                        ref={contentRef}
                        sx={{
                            p: { xs: 2, sm: 4 },
                            borderRadius: 3,
                            bgcolor: "background.paper",
                            boxShadow: theme.palette.mode === "dark" ? "0 4px 20px rgba(0,0,0,0.3)" : "0 4px 20px rgba(0,0,0,0.08)",
                        }}
                    >
                        {/* Author Info */}
                        <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                            <Avatar
                                src={forumDetail?.user?.profile_url || "./default-avatar.png"}
                                sx={{
                                    width: 48,
                                    height: 48,
                                    bgcolor: "primary.main",
                                    fontWeight: 600,
                                }}
                            >
                                {forumDetail?.user?.display_name?.charAt(0) || "F"}
                            </Avatar>
                            <Box flex={1}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                    {forumDetail?.user?.first_name || ""} {forumDetail?.user?.last_name || ""}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {moment(new Date(forumDetail?.createdAt || "")).fromNow()}
                                </Typography>
                            </Box>
                            {!is_course &&
                                <Box>
                                    <IconButton size="small" onClick={() => {
                                        setOpenAddForumDialog(true)

                                    }}>
                                        <Edit />
                                    </IconButton>
                                    <IconButton size="small" color="error" sx={{ color: "error.main" }} onClick={() => setIsDeleteConfirmOpen(true)}>
                                        <Delete />
                                    </IconButton>
                                </Box>
                            }
                            {/* <IconButton size="small"> */}
                            {/*     <BookmarkBorderIcon /> */}
                            {/* </IconButton> */}
                        </Stack>
                        {/* Title */}
                        <Typography
                            variant="h4"
                            sx={{
                                fontWeight: 700,
                                mb: 2,
                                lineHeight: 1.3,
                            }}
                        >
                            {forumDetail?.title || ""}
                        </Typography>

                        {/* Tags currently i show the category on the tag becuase there is no tag */}
                        <Stack direction="row" spacing={1} mb={3} flexWrap="wrap" useFlexGap>
                            {[...(forumDetail?.category ? [forumDetail?.category] : [])].map((tag) => (
                                <Chip
                                    key={tag}
                                    label={tag}
                                    size="small"
                                    sx={{
                                        borderRadius: 2,
                                        bgcolor: "action.hover",
                                        fontWeight: 500,
                                        "&:hover": {
                                            bgcolor: "action.selected",
                                        },
                                    }}
                                />
                            ))}
                        </Stack>

                        {/* Featured Image */}
                        {forumDetail?.source && (
                            <Box
                                sx={{
                                    width: "100%",
                                    height: { xs: 200, sm: 300 },
                                    borderRadius: 2,
                                    overflow: "hidden",
                                    mb: 3,
                                    bgcolor: "action.hover",
                                }}
                            >
                                <img
                                    src={forumDetail?.source || "/placeholder.svg"}
                                    alt="Discussion"
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "contain",
                                    }}
                                />
                            </Box>
                        )}

                        {/* Description */}
                        <Typography
                            variant="body1"
                            sx={{
                                lineHeight: 1.8,
                                color: "text.primary",
                                mb: 4,
                            }}
                        >
                            <TextWithLinks text={forumDetail?.post_description || ""} isCurrentUser={false} />
                        </Typography>
                        <Divider sx={{ my: 3 }} />
                        {/* Actions */}
                        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                            <Button
                                startIcon={likeOptimistic.isLiked ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />}

                                onClick={handleLike}
                                sx={{
                                    textTransform: "none",
                                    borderRadius: 2,
                                    px: 2,
                                    color: likeOptimistic.isLiked ? "primary.main" : "text.secondary",
                                    bgcolor: likeOptimistic.isLiked ? "action.selected" : "transparent",
                                    "&:hover": {
                                        bgcolor: "action.hover",
                                    },
                                }}
                            >
                                {likeOptimistic.likes}
                            </Button>
                            <Button
                                startIcon={<CommentOutlinedIcon />}
                                sx={{
                                    textTransform: "none",
                                    borderRadius: 2,
                                    px: 2,
                                    color: "text.secondary",
                                    "&:hover": {
                                        bgcolor: "action.hover",
                                    },
                                }}
                            >
                                {forumDetail?.reply_count}
                            </Button>
                        </Stack>
                    </Paper>
                    {/* Comments Section */}
                    <Box sx={{ mt: 4 }}>
                        <CommentSection total_comments={forumDetail?.reply_count || 0} comments={forumDetail?.replies || []} author_user_id={forumDetail?.user?.id} />
                    </Box>
                </Container>
            }
            {/* Content */}
            <DeleteGroupForum open={isDeleteConfirmOpen} onClose={() => setIsDeleteConfirmOpen(false)} initial={forumDetail} groupId={group_course_id || ""} />
            {openAddForumDialog && <AddForumDialog open={openAddForumDialog} onClose={() => setOpenAddForumDialog(false)} initial={forumDetail} groupId={group_course_id || ""} />}
        </Box>
    )
}



function ForumPostSkeleton() {
    return (
        <Container maxWidth="lg" sx={{ mt: 3 }}>
            <Card
                component="article"
                sx={{
                    borderRadius: 4,
                    p: 2,
                    mx: "auto",
                }}
                aria-busy="true"
                aria-label="Loading forum post"
            >
                {/* Header */}
                <Stack direction="row" spacing={2} alignItems="center">
                    <Skeleton variant="circular" width={40} height={40} />
                    <Box flex={1}>
                        <Skeleton width={120} height={18} />
                        <Skeleton width={80} height={14} />
                    </Box>
                </Stack>

                {/* Title */}
                <Box mt={2}>
                    <Skeleton height={32} width="75%" />
                </Box>

                {/* Image */}
                <Box mt={2}>
                    <Skeleton
                        variant="rounded"
                        height={260}
                        width="100%"
                    />
                </Box>

                {/* Content */}
                <CardContent sx={{ px: 0 }}>
                    <Stack spacing={1}>
                        <Skeleton height={18} width="100%" />
                        <Skeleton height={18} width="95%" />
                        <Skeleton height={18} width="90%" />
                        <Skeleton height={18} width="85%" />
                    </Stack>
                </CardContent>

                {/* Actions */}
                <CardActions sx={{ px: 0 }}>
                    <Skeleton width={40} height={32} />
                    <Skeleton width={40} height={32} />
                </CardActions>

                {/* Comments */}
                <Box mt={2}>
                    <Skeleton width={120} height={18} />
                    <Stack direction="row" spacing={2} alignItems="center" mt={1}>
                        <Skeleton variant="circular" width={32} height={32} />
                        <Skeleton
                            variant="rounded"
                            height={40}
                            width="100%"
                        />
                    </Stack>
                </Box>
            </Card>
        </Container>
    );
}
