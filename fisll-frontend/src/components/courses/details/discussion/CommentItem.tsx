import type React from "react"
import { startTransition, useEffect, useOptimistic, useState } from "react"
import {
    Box,
    Paper,
    Stack,
    Typography,
    Avatar,
    IconButton,
    TextField,
    Button,
    Chip,
    useTheme,
    CircularProgress,
} from "@mui/material"
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined"
import ThumbUpIcon from "@mui/icons-material/ThumbUp"
import SendIcon from "@mui/icons-material/Send"
import ImageIcon from "@mui/icons-material/Image"
import CloseIcon from "@mui/icons-material/Close"
import { ForumComment } from "@/services/cohortsGroup/cohortsGroupType"
import { useAppSelector } from "@/hooks/reduxHooks"
import moment from "moment"
import { TextWithLinks } from "@/components/cohortsGroups/LinkPreviewCard"
import { useCreateForumComment, useGenerateForumCommentImageSignUrl, useLikeForumComment, useUploadForumCommentImage } from "@/services/cohortsGroup"
import { useParams } from "react-router"
import { hashFileMD5 } from "@/util"

interface CommentItemProps {
    comment: ForumComment
    depth?: number
    author_user_id?: string
}

function CommentItem({ comment, depth = 0, author_user_id }: CommentItemProps) {
    const theme = useTheme()
    const [like, setLike] = useState({
        isLiked: false,
        likes: 0,
    })
    const [likeOptimistic, setLikeOptimistic] = useOptimistic(like,
        (c, n: boolean) => {
            return {
                isLiked: n,
                likes: c?.isLiked ? (c.likes) - 1 || 0 : c.likes + 1,
            }
        }
    );
    const userId = useAppSelector((store) => store?.user?.details?.id || "");
    const { mutateAsync: likeForumComment } = useLikeForumComment();
    useEffect(() => {
        setLike({
            isLiked: !!comment?.is_liked,
            likes: comment?.like_count || 0,
        });
    }, [JSON.stringify(comment)]);
    const onLike = () => {
        startTransition(async () => {
            let newData = {
                isLiked: !like?.isLiked,
                likes: like?.isLiked ? (like.likes) - 1 || 0 : like.likes + 1,
            }
            setLikeOptimistic(!like?.isLiked);
            const res = await likeForumComment({
                replyId: comment.id,
                userId: userId,
            })
            if (!res) return;
            setLike(newData);
        })
    }
    return (
        <Box
            sx={{
                ml: depth > 0 ? { xs: 2, sm: 4 } : 0,
                borderLeft: depth > 0 ? `2px solid ${theme.palette.divider}` : "none",
                pl: depth > 0 ? { xs: 2, sm: 3 } : 0,
            }}
        >
            <Paper
                sx={{
                    p: 2.5,
                    borderRadius: 2,
                    bgcolor: depth === 0 ? "background.paper" : "action.hover",
                    mb: 2,
                }}
            >
                <Stack direction="row" spacing={2}>
                    <Avatar
                        src={comment?.user?.profile_url}
                        sx={{
                            width: 40,
                            height: 40,
                            bgcolor: comment.user_id === author_user_id ? "secondary.main" : "primary.main",
                            fontWeight: 600,
                        }}
                    >
                        {comment.user.display_name?.charAt(0) || "F"}
                    </Avatar>

                    <Box flex={1}>
                        <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                {comment?.user?.first_name || ""} {comment?.user?.last_name || ""}
                            </Typography>
                            {author_user_id === comment?.user_id && (
                                <Chip
                                    label="Author"
                                    size="small"
                                    sx={{
                                        height: 20,
                                        fontSize: "0.7rem",
                                        bgcolor: "secondary.main",
                                        color: "white",
                                        fontWeight: 600,
                                    }}
                                />
                            )}
                            <Typography variant="caption" color="text.secondary">
                                {moment(new Date(comment.createdAt)).fromNow()}
                            </Typography>
                        </Stack>

                        <Typography variant="body2" sx={{ mb: 1.5, lineHeight: 1.6 }}>
                            <TextWithLinks text={comment.comment || ""} isCurrentUser={false} />
                        </Typography>

                        {comment?.source && (
                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: comment.source ? "1fr" : "repeat(auto-fill, minmax(200px, 1fr))",
                                    gap: 1,
                                    mb: 1.5,
                                    mt: 1.5,
                                }}
                            >
                                {[comment.source].map((image, index) => (
                                    // it's use when there is multiple images
                                    // height: comment.images!.length === 1 ? "auto" : 150,
                                    // maxHeight: comment.images!.length === 1 ? 400 : 150,
                                    <Box
                                        key={index}
                                        component="img"
                                        src={image}
                                        alt={`Comment image ${index + 1}`}
                                        sx={{
                                            width: "100%",
                                            height: "auto",
                                            maxHeight: 400,
                                            objectFit: "cover",
                                            borderRadius: 2,
                                            cursor: "pointer",
                                            transition: "all 0.3s ease",
                                            "&:hover": {
                                                transform: "scale(1.02)",
                                                boxShadow: theme.shadows[8],
                                            },
                                        }}
                                    />
                                ))}
                            </Box>
                        )}

                        <Stack direction="row" spacing={1} alignItems="center">
                            <IconButton size="small" onClick={() => onLike()}>
                                {likeOptimistic.isLiked ? (
                                    <ThumbUpIcon sx={{ fontSize: 18, color: "primary.main" }} />
                                ) : (
                                    <ThumbUpOutlinedIcon sx={{ fontSize: 18 }} />
                                )}
                            </IconButton>
                            <Typography variant="caption" color="text.secondary">
                                {likeOptimistic.likes}
                            </Typography>

                            {/* <Button */}
                            {/*     size="small" */}
                            {/*     startIcon={<ReplyIcon sx={{ fontSize: 16 }} />} */}
                            {/*     onClick={() => setShowReply(!showReply)} */}
                            {/*     sx={{ */}
                            {/*         textTransform: "none", */}
                            {/*         fontSize: "0.8rem", */}
                            {/*         ml: 1, */}
                            {/*         color: "text.secondary", */}
                            {/*     }} */}
                            {/* > */}
                            {/*     Reply */}
                            {/* </Button> */}
                        </Stack>

                        {/* <Collapse in={showReply}> */}
                        {/*     <Box sx={{ mt: 2 }}> */}
                        {/*         {replyImages.length > 0 && ( */}
                        {/*             <Box */}
                        {/*                 sx={{ */}
                        {/*                     display: "flex", */}
                        {/*                     gap: 1, */}
                        {/*                     mb: 1, */}
                        {/*                     flexWrap: "wrap", */}
                        {/*                 }} */}
                        {/*             > */}
                        {/*                 {replyImages.map((image, index) => ( */}
                        {/*                     <Box */}
                        {/*                         key={index} */}
                        {/*                         sx={{ */}
                        {/*                             position: "relative", */}
                        {/*                             width: 80, */}
                        {/*                             height: 80, */}
                        {/*                             borderRadius: 1, */}
                        {/*                             overflow: "hidden", */}
                        {/*                         }} */}
                        {/*                     > */}
                        {/*                         <Box */}
                        {/*                             component="img" */}
                        {/*                             src={image} */}
                        {/*                             alt={`Reply image ${index + 1}`} */}
                        {/*                             sx={{ */}
                        {/*                                 width: "100%", */}
                        {/*                                 height: "100%", */}
                        {/*                                 objectFit: "cover", */}
                        {/*                             }} */}
                        {/*                         /> */}
                        {/*                         <IconButton */}
                        {/*                             size="small" */}
                        {/*                             onClick={() => removeReplyImage(index)} */}
                        {/*                             sx={{ */}
                        {/*                                 position: "absolute", */}
                        {/*                                 top: 2, */}
                        {/*                                 right: 2, */}
                        {/*                                 bgcolor: "rgba(0,0,0,0.6)", */}
                        {/*                                 color: "white", */}
                        {/*                                 p: 0.5, */}
                        {/*                                 "&:hover": { */}
                        {/*                                     bgcolor: "rgba(0,0,0,0.8)", */}
                        {/*                                 }, */}
                        {/*                             }} */}
                        {/*                         > */}
                        {/*                             <CloseIcon sx={{ fontSize: 14 }} /> */}
                        {/*                         </IconButton> */}
                        {/*                     </Box> */}
                        {/*                 ))} */}
                        {/*             </Box> */}
                        {/*         )} */}
                        {/**/}
                        {/*         <Stack direction="row" spacing={1}> */}
                        {/*             <TextField */}
                        {/*                 fullWidth */}
                        {/*                 size="small" */}
                        {/*                 placeholder="Write a reply..." */}
                        {/*                 value={replyText} */}
                        {/*                 onChange={(e) => setReplyText(e.target.value)} */}
                        {/*                 sx={{ */}
                        {/*                     "& .MuiOutlinedInput-root": { */}
                        {/*                         borderRadius: 2, */}
                        {/*                     }, */}
                        {/*                 }} */}
                        {/*             /> */}
                        {/*             <IconButton */}
                        {/*                 component="label" */}
                        {/*                 sx={{ */}
                        {/*                     color: "text.secondary", */}
                        {/*                     "&:hover": { */}
                        {/*                         color: "primary.main", */}
                        {/*                     }, */}
                        {/*                 }} */}
                        {/*             > */}
                        {/*                 <ImageIcon /> */}
                        {/*                 <input type="file" hidden accept="image/*" multiple onChange={handleReplyImageUpload} /> */}
                        {/*             </IconButton> */}
                        {/*             <IconButton */}
                        {/*                 color="primary" */}
                        {/*                 disabled={!replyText.trim()} */}
                        {/*                 sx={{ */}
                        {/*                     bgcolor: "primary.main", */}
                        {/*                     color: "white", */}
                        {/*                     "&:hover": { */}
                        {/*                         bgcolor: "primary.dark", */}
                        {/*                     }, */}
                        {/*                     "&:disabled": { */}
                        {/*                         bgcolor: "action.disabledBackground", */}
                        {/*                     }, */}
                        {/*                 }} */}
                        {/*             > */}
                        {/*                 <SendIcon /> */}
                        {/*             </IconButton> */}
                        {/*         </Stack> */}
                        {/*     </Box> */}
                        {/* </Collapse> */}
                    </Box>
                </Stack>
            </Paper>

            {comment?.replies?.map((reply) => (
                <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
            ))}
        </Box>
    )
}

export function CommentSection({
    comments,
    total_comments,
    author_user_id,
}: {
    comments: ForumComment[]
    total_comments: number
    author_user_id?: string
}) {
    const theme = useTheme()
    const { discussion_id } = useParams<{ discussion_id: string }>();
    const [newComment, setNewComment] = useState("")
    const [commentImages, setCommentImages] = useState<string[]>([])
    const [commentImageFile, setCommentImageFile] = useState<File>();
    const [hash, setHash] = useState<string>("");
    const userDetails = useAppSelector((store) => store?.user?.details);
    const { mutate: generateForumCommentImageSignUrl, isPending: isGenerateImage, data: imageSignUrl } = useGenerateForumCommentImageSignUrl();
    const { mutateAsync: uploadForumCommentImage, isPending: isUploadingImageForum } = useUploadForumCommentImage();
    const { mutate: createForumComment, isPending: isCreateForumComment } = useCreateForumComment(() => {
        setNewComment("")
        setCommentImages([])
        setCommentImageFile(undefined)
    });
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (files) {
            hashFileMD5(files[0]).then((hash) => {
                setHash(hash);
                generateForumCommentImageSignUrl({
                    file_type: files[0].type?.split("/")[1] || "",
                    content_type: files[0].type,
                    user_id: userDetails?.id || "",
                    hash,
                });
            });
            setCommentImageFile(files[0]);
            const newImages = Array.from(files).map((file) => URL.createObjectURL(file))
            setCommentImages((_prev) => [...newImages])
        }
    }

    const removeImage = (index: number) => {
        setCommentImages((prev) => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = () => {
        if (commentImageFile) {
            uploadForumCommentImage({
                uploadUrl: imageSignUrl?.signedUrl || "",
                file: commentImageFile,
                content_type: commentImageFile.type,
                hash: hash,
            }).then(() => {
                setCommentImageFile(undefined);
                createForumComment({
                    forumId: discussion_id || "",
                    comment: newComment,
                    source: imageSignUrl?.file_path || "",
                    userId: userDetails?.id || "",
                })
            })
        } else if (newComment.trim()) {
            createForumComment({
                forumId: discussion_id || "",
                comment: newComment,
                source: "",
                userId: userDetails?.id || "",
            })
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            handleSubmit()
        }
    }

    return (
        <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Comments ({total_comments})
            </Typography>

            <Paper
                sx={{
                    p: 2.5,
                    borderRadius: 3,
                    bgcolor: "background.paper",
                    mb: 3,
                    boxShadow: theme.palette.mode === "dark" ? "0 4px 20px rgba(0,0,0,0.3)" : "0 4px 20px rgba(0,0,0,0.08)",
                }}
            >
                <Stack direction="row" spacing={2} alignItems="flex-start">
                    <Avatar src={userDetails?.profile_url} sx={{ bgcolor: "primary.main", mt: 1 }}>{userDetails?.display_name?.charAt(0) || "F"}</Avatar>
                    <Box flex={1}>
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            onKeyDown={handleKeyPress}
                            placeholder="Share your thoughts..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            sx={{
                                mb: 2,
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: 2,
                                },
                            }}
                        />
                        {commentImages.length > 0 && (
                            <Box
                                sx={{
                                    display: "flex",
                                    gap: 1,
                                    mb: 2,
                                    flexWrap: "wrap",
                                }}
                            >
                                {commentImages.map((image, index) => (
                                    <Box
                                        key={index}
                                        sx={{
                                            position: "relative",
                                            width: 100,
                                            height: 100,
                                            borderRadius: 2,
                                            overflow: "hidden",
                                            border: `2px solid ${theme.palette.divider}`,
                                        }}
                                    >
                                        <Box sx={{ position: "absolute", top: "40%", left: "40%", right: 0, bottom: 0 }}>
                                            {isGenerateImage && <CircularProgress size={20} color="inherit" />}
                                        </Box>
                                        {!isGenerateImage && (
                                            <Box
                                                component="img"
                                                src={image}
                                                alt={`Upload preview ${index + 1}`}
                                                sx={{
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "contain",
                                                }}
                                            />
                                        )}
                                        <IconButton
                                            size="small"
                                            onClick={() => removeImage(index)}
                                            sx={{
                                                position: "absolute",
                                                top: 4,
                                                right: 4,
                                                bgcolor: "rgba(0,0,0,0.7)",
                                                color: "white",
                                                p: 0.5,
                                                "&:hover": {
                                                    bgcolor: "rgba(0,0,0,0.9)",
                                                },
                                            }}
                                        >
                                            <CloseIcon sx={{ fontSize: 16 }} />
                                        </IconButton>
                                    </Box>
                                ))}
                            </Box>
                        )}

                        <Stack direction="row" spacing={1} alignItems="center">
                            <IconButton
                                component="label"
                                sx={{
                                    color: "text.secondary",
                                    border: `1px solid ${theme.palette.divider}`,
                                    borderRadius: 2,
                                    "&:hover": {
                                        bgcolor: "action.hover",
                                        color: "primary.main",
                                        borderColor: "primary.main",
                                    },
                                }}
                            >
                                <ImageIcon />
                                <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
                            </IconButton>

                            <Button
                                variant="contained"
                                onClick={handleSubmit}
                                endIcon={<SendIcon />}
                                type="submit"
                                disabled={(!newComment.trim() && !commentImageFile) || isUploadingImageForum || isCreateForumComment}
                                sx={{
                                    textTransform: "none",
                                    borderRadius: 2,
                                    px: 3,
                                    background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                                    boxShadow: `0 4px 15px ${theme.palette.primary.main}40`,
                                    "&:hover": {
                                        transform: "translateY(-2px)",
                                        boxShadow: `0 6px 20px ${theme.palette.primary.main}60`,
                                    },
                                }}
                            >
                                {(isUploadingImageForum || isCreateForumComment || isUploadingImageForum) && <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />}
                                Post Comment
                            </Button>
                        </Stack>
                    </Box>
                </Stack>
            </Paper>

            <Stack spacing={0}>
                {comments.map((comment) => (
                    <CommentItem key={comment.id} comment={comment} author_user_id={author_user_id} />
                ))}
            </Stack>
        </Box>
    )
}
