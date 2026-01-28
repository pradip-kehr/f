import { useGetCourseModuleReviewReplies, useStoreCourseModuleReview } from "@/services/course";
import { CourseModuleReviewDataType } from "@/services/course/types";
import { formatDate } from "@/util";
import { Avatar, Box, Button, CircularProgress, Collapse, Divider, Paper, Stack, TextField, Typography, useTheme } from "@mui/material";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import SendIcon from "@mui/icons-material/Send"
import { ReviewSkeleton } from "./Reviews";
import DeleteIcon from '@mui/icons-material/Delete';

type Props = {
    review_id: string;
    expandedReview: string | null;
    setExpandedReview: React.Dispatch<React.SetStateAction<string | null>>;
    replies_count: number;
    openDeleteModal: (review_id: string) => void;
};

const ReviewReply = ({ review_id, expandedReview, setExpandedReview, replies_count, openDeleteModal }: Props) => {
    const theme = useTheme();
    const [replies, setReplies] = useState<CourseModuleReviewDataType[]>([]);
    const [replyText, setReplyText] = useState<Record<string, string>>({})
    const { moduleId } = useParams<{ moduleId: string }>();
    const { data: courseModuleReviews, isPending: isCourseModuleReviewPending } = useGetCourseModuleReviewReplies({
        module_id: moduleId || "", parent_id: review_id, page: 1, pageSize: replies_count, search: "", order: "asc"
    });
    const { mutate: addReply, isPending } = useStoreCourseModuleReview(() => {
        setReplyText({
            ...replyText,
            [review_id]: "",
        });
    });
    useEffect(() => {
        setReplies(courseModuleReviews?.data || []);
    }, [courseModuleReviews]);
    const handleAddReply = (review_id: string) => {
        if (isPending || replyText[review_id] === "") return;
        addReply({
            parent_id: review_id,
            content: replyText[review_id],
            module_id: moduleId || "",
            reply_count: replies_count,
        });
        setExpandedReview(review_id);
    }
    return (
        <div>
            <Collapse in={expandedReview === review_id} timeout="auto">
                <Box sx={{ mt: 3, mb: 2 }}>
                    <Divider sx={{ mb: 2 }} />
                    <Stack spacing={2} sx={{ pl: 3 }}>
                        {isCourseModuleReviewPending ? <ReviewSkeleton count={1} /> :
                            replies.map((reply) => (
                                <Paper
                                    key={reply.id}
                                    sx={{
                                        p: 2,
                                        backgroundColor: "#F9FAFB",
                                        borderLeft: `3px solid ${theme.palette.primary.main}`,
                                        transition: "all 0.3s ease",
                                        "&:hover": {
                                            boxShadow: "0 2px 8px rgba(139, 92, 246, 0.1)",
                                        },
                                    }}
                                >
                                    <Box sx={{ display: "flex", gap: 1.5, mb: 1 }}>
                                        <Avatar src={reply.creator.profile_url} sx={{ bgcolor: "primary.main", width: 40, height: 40 }}>
                                            {reply?.creator?.first_name || ""} {reply?.creator?.last_name || ""}
                                        </Avatar>
                                        <Box sx={{ flex: 1 }}>
                                            <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                    {reply?.creator?.display_name || ""}
                                                </Typography>
                                            </Box>
                                            <Typography variant="caption" sx={{ color: "#6B7280" }}>
                                                {formatDate(reply.createdAt)}
                                            </Typography>
                                        </Box>
                                        <DeleteIcon sx={{ color: "error.main", fontSize: 20, cursor: "pointer" }} onClick={() => openDeleteModal(reply.id)} />
                                    </Box>
                                    <Typography variant="body2" sx={{ color: "#4B5563", lineHeight: 1.6 }}>
                                        {reply.content}
                                    </Typography>
                                </Paper>
                            ))}
                    </Stack>
                    <Box sx={{ mt: 3, pl: 3 }}>
                        <Divider sx={{ mb: 2 }} />
                        <TextField
                            fullWidth
                            placeholder="Write a reply..."
                            value={replyText[review_id] || ""}
                            onChange={(e) =>
                                setReplyText({
                                    ...replyText,
                                    [review_id]: e.target.value,
                                })
                            }
                            multiline
                            rows={2}
                            size="small"
                        />
                        <Box sx={{ display: "flex", gap: 1, mt: 1, justifyContent: "flex-end" }}>
                            <Button
                                variant="contained"
                                size="small"
                                endIcon={<SendIcon />}
                                onClick={() => handleAddReply(review_id)}
                                disabled={isPending}
                                sx={{
                                    backgroundColor: theme.palette.primary.main,
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        backgroundColor: theme.palette.primary.dark,
                                        transform: "translateY(-2px)",
                                        boxShadow: "0 4px 12px rgba(139, 92, 246, 0.3)",
                                    },
                                }}
                            >
                                {isPending && <CircularProgress size={15} color='inherit' sx={{ mr: 1 }} />}
                                Reply
                            </Button>
                        </Box>
                    </Box>
                </Box>
            </Collapse>

        </div>
    )
}

export default ReviewReply;
