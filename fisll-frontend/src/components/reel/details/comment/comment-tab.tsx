import { Avatar, Badge, Box, Card, Divider, Fade, IconButton, Typography, useTheme } from "@mui/material"
import { memo, startTransition, useEffect, useOptimistic, useState } from "react"
import { DEFAULT_LIMIT, formatDate } from "@/util"
import { useDeleteCommit, useGetComments } from "@/services/reel"
import { CommentDataType, CommentExclusiveStartKey } from "@/services/reel/type"
import { CommentSkeleton } from "./loader"
import CommentOptions from "./comment-options"
import LoadMore from "../load-more"
import Replies from "./replies"

import MoreVert from "@mui/icons-material/MoreVert"
import { Favorite } from "@mui/icons-material"

type Props = {
    reel_id: string,
}

const CommentTab = ({ reel_id }: Props) => {
    const theme = useTheme()
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
    const [comments, setComment] = useState<CommentDataType[]>([]);
    const [opComments, setOpComments] = useOptimistic(comments, (state, action: CommentDataType) => {
        return state?.filter((value) => {
            return value?.comment_id !== action?.comment_id
        })
    })
    const [selectedComment, setSelectedComment] = useState<CommentDataType | null>(null)
    const [search,] = useState("");
    const [exclusiveStartKey, setExclusiveStartKey] = useState<CommentExclusiveStartKey | null>(null);
    const { data: commentData, isFetching } = useGetComments({ exclusive_start_key: exclusiveStartKey, pageSize:500, reel_id: reel_id, search: search });
    const { mutateAsync: deleteCommentHandler, } = useDeleteCommit()
    const [openDrawer, setOpenDrawer] = useState(false)
    const handleCommentClick = (comment: CommentDataType) => {
        if (!comment?.reply_count) return
        setSelectedComment(comment);
        setOpenDrawer(true)
    };

    const handleCloseDrawer = () => {
        setSelectedComment(null);
        setOpenDrawer(false)
    };

    useEffect(() => {
        setComment((prev) => {
            return Array.from(
                new Map([...prev, ...commentData?.data || []].map(item => [item.comment_id, item])).values()
            )
        })
    }, [commentData]);
    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, comment: CommentDataType) => {
        setAnchorEl(event.currentTarget)
        setSelectedComment(comment)
    }

    const handleMenuClose = () => {
        setAnchorEl(null)
        setSelectedComment(null)
    }
    // const handleReply = () => {
    //     setIsReplyDialogOpen(true)
    //     handleMenuClose()
    // }

    // const handleSubmitReply = () => {
    //     // Handle reply submission
    //     setIsReplyDialogOpen(false)
    //     setReplyText("")
    // }
    const handleLoadMore = () => {
        if (!commentData || !commentData?.exclusive_start_key || isFetching) return
        setExclusiveStartKey(commentData?.exclusive_start_key)
    }

    const deleteComment = () => {
        handleMenuClose();
        if (selectedComment?.comment_id) {
            startTransition(async () => {
                setOpComments(selectedComment)
                const res = await deleteCommentHandler({ parent_id: selectedComment?.parent_id || "", reel_id, comment_id: selectedComment?.comment_id })
                console.log(res, "hello")
                setExclusiveStartKey(null)
                startTransition(() => {
                    setComment(prev => prev?.filter(value => value?.comment_id !== selectedComment?.comment_id));
                })

            })
        }
    }
    return (
        <>
            {/* <Search setSearch={setSearch} /> */}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {opComments?.map((comment) => (
                    <Fade in key={comment.comment_id} timeout={300}>
                        <Card
                            sx={{
                                p: 0,
                                backgroundColor:
                                    theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.02)" : "rgba(255, 255, 255, 0.05)",
                                // border: comment.reported ? "1px solid #f44336" : "none",
                                boxShadow: "none",
                                borderRadius: 2,
                                overflow: "hidden",
                            }}
                            onClick={(e) => {
                                e.stopPropagation()
                                console.log(comment)
                                handleCommentClick(comment)
                            }}

                        >
                            {/* Main Comment */}
                            <Box sx={{ p: 2 }}>
                                <Box sx={{ display: "flex", gap: 2 }}>
                                    <Avatar src={comment.profile_url || "/default-profile-image.png"} sx={{ width: 40, height: 40 }} />
                                    <Box sx={{ flex: 1 }} >
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                            <Typography variant="subtitle2" fontWeight={600}>
                                                {comment.first_name || ""} {comment.last_name || ""}
                                            </Typography>
                                            <Box
                                                sx={{
                                                    width: 14,
                                                    height: 14,
                                                    borderRadius: "50%",
                                                    backgroundColor: "#1da1f2",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                }}
                                            >
                                                <Typography sx={{ color: "white", fontSize: "0.5rem" }}>✓</Typography>
                                            </Box>
                                            <Typography variant="caption" color="text.secondary">
                                                {comment?.display_name}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                •
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {formatDate(comment.createdAt)}
                                            </Typography>
                                        </Box>
                                        <Typography variant="body2" sx={{ mb: 2 }}>
                                            {comment.comment}
                                        </Typography>
                                        {(parseInt(comment?.like_count || "0") > 0) &&
                                            <Box sx={{ display: 'flex', mt: 2 }}>
                                                <Favorite sx={{ color: "#e53e3e" }} />
                                                <Typography ml={'2px'}>{comment?.like_count || 0}</Typography>
                                            </Box>
                                        }
                                    </Box>
                                    <IconButton size="small" onClick={(e) => {
                                        e.stopPropagation();
                                        handleMenuOpen(e, comment)
                                    }}>
                                        <MoreVert sx={{ fontSize: 16 }} />
                                    </IconButton>
                                </Box>
                            </Box>

                            {/* Replies Section */}
                            {comment?.reply_count > 0 && (
                                <>
                                    <Divider />
                                    <Box
                                        sx={{
                                            px: 2,
                                            py: 1,
                                            backgroundColor:
                                                theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.01)" : "rgba(255, 255, 255, 0.02)",
                                            cursor: "pointer",
                                            "&:hover": {
                                                backgroundColor:
                                                    theme.palette.mode === "light"
                                                        ? "rgba(0, 0, 0, 0.03)"
                                                        : "rgba(255, 255, 255, 0.04)",
                                            },
                                        }}
                                    >
                                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Badge
                                                    overlap="circular"
                                                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                                                    badgeContent={
                                                        <Avatar
                                                            sx={{
                                                                width: 16,
                                                                height: 16,
                                                                border: `1px solid ${theme.palette.background.paper}`,
                                                            }}
                                                            src={"/default-profile-image.png"}
                                                        />
                                                    }
                                                >
                                                    <Avatar
                                                        sx={{ width: 24, height: 24 }}
                                                        src={"/default-profile-image.png"}
                                                    >
                                                        {comment?.reply_count > 2 && `+${comment?.reply_count - 1}`}
                                                    </Avatar>
                                                </Badge>
                                                <Typography variant="body2" color="text.secondary">
                                                    {comment?.reply_count} {comment?.reply_count === 1 ? "reply" : "replies"}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Box>

                                </>
                            )}
                        </Card>
                    </Fade>
                ))}
            </Box>
            {isFetching && [...new Array(2)].map((_, i) => {
                return (
                    <CommentSkeleton key={i} />
                )
            })}
            {!isFetching && opComments?.length === 0 && (
                <Typography variant="body2" sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                    No comment found
                </Typography>
            )}
            {commentData?.exclusive_start_key &&
                <LoadMore onClick={handleLoadMore} isLoading={isFetching} />
            }
            {/* Context Menu */}
            <CommentOptions anchorEl={anchorEl} deleteComment={deleteComment} handleMenuClose={handleMenuClose} />
            {selectedComment && <Replies mainComment={selectedComment} handleCloseDrawer={handleCloseDrawer} openDrawer={openDrawer} />}
        </>
    )
}

export default memo(CommentTab);
