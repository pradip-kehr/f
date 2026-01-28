import { useDeleteCommit, useGetCommentReplies } from '@/services/reel'
import { CommentDataType, ExclusiveStartKey } from '@/services/reel/type'
import { DEFAULT_LIMIT, formatDate } from '@/util'
import { AppBar, Avatar, Box, Divider, Drawer, IconButton, Skeleton, Stack, Toolbar, Typography } from '@mui/material'
import { startTransition, useEffect, useOptimistic, useState } from 'react'
import CommentOptions from './comment-options'
import LoadMore from '../load-more'

import Close from '@mui/icons-material/Close';
import Favorite from '@mui/icons-material/Favorite';
import MoreVert from '@mui/icons-material/MoreVert';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AccessTime from '@mui/icons-material/AccessTime';

type Props = {
    mainComment?: CommentDataType;
    handleCloseDrawer: () => void;
    openDrawer: boolean
}

const Replies = ({ mainComment, handleCloseDrawer, openDrawer }: Props) => {
    const [exclusiveStartKey, setExclusiveStartKey] = useState<ExclusiveStartKey | null>(null);
    const { data: commentReplies, isFetching } = useGetCommentReplies({ exclusive_start_key: exclusiveStartKey, reel_id: mainComment?.reel_id || "", pageSize: DEFAULT_LIMIT, comment_id: openDrawer ? mainComment?.comment_id || "" : "", });
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
    const [comments, setComment] = useState<CommentDataType[]>([]);
    const [selectedComment, setSelectedComment] = useState<CommentDataType | null>(null)
    const { mutateAsync: deleteCommentHandler, } = useDeleteCommit();
    useEffect(() => {
        setComment((prev) => {
            return Array.from(
                new Map([...prev, ...commentReplies?.data || []].map(item => [item.comment_id, item])).values()
            )
        })
    }, [commentReplies]);
    const [opComments, setOpComments] = useOptimistic(comments, (state, action: CommentDataType) => {
        return state?.filter((value) => {
            return value?.comment_id !== action?.comment_id
        })
    });
    const handleLoadMore = () => {
        if (!commentReplies || !commentReplies?.exclusive_start_key || isFetching) return
        setExclusiveStartKey(commentReplies?.exclusive_start_key)
    }
    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, comment: CommentDataType) => {
        setAnchorEl(event.currentTarget)
        setSelectedComment(comment)
    }

    const handleMenuClose = () => {
        setAnchorEl(null)
        setSelectedComment(null)
    }
    const deleteComment = () => {
        handleMenuClose();
        if (selectedComment?.comment_id) {
            startTransition(async () => {
                setOpComments(selectedComment)
                const res = await deleteCommentHandler({ reel_id: selectedComment?.reel_id || "", parent_id: selectedComment?.parent_id || "", comment_id: mainComment?.comment_id, reply_id: selectedComment?.comment_id })
                if (res) {
                    setExclusiveStartKey(null)
                    startTransition(() => {
                        setComment(prev => prev?.filter(value => value?.comment_id !== selectedComment?.comment_id));
                    })
                }

            })
        }
    }

    return (
        <>
            <Drawer
                anchor="right"
                open={openDrawer}
                onClose={handleCloseDrawer}
                sx={{
                    '& .MuiDrawer-paper': {
                        width: { xs: '100%', sm: '400px', md: '500px' },
                        maxWidth: '100vw'
                    },

                }}
            >
                {mainComment && (
                    <Box sx={{ height: '88%', display: 'flex', flexDirection: 'column', marginTop: "56px" }}>
                        <AppBar
                            position="static"
                            elevation={0}
                            sx={{
                                bgcolor: '#0F3569',
                                borderBottom: '1px solid #e0e0e0'
                            }}
                        >
                            <Toolbar sx={{ justifyContent: 'space-between' }}>
                                <Typography variant="h6" sx={{ color: 'white', fontWeight: 600 }}>
                                    Replies ({mainComment?.reply_count})
                                </Typography>
                                <IconButton
                                    onClick={handleCloseDrawer}
                                    sx={{ color: 'white' }}
                                >
                                    <Close />
                                </IconButton>
                            </Toolbar>
                        </AppBar>

                        <Box sx={{ p: 3, bgcolor: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
                            <Typography variant="subtitle2" sx={{ mb: 2, color: '#666', textTransform: 'uppercase', letterSpacing: 1 }}>
                                Original Comment
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <Avatar sx={{ bgcolor: '#1976d2', width: 40, height: 40 }} src={mainComment.profile_url || "/default-profile-image.png"} />

                                <Box sx={{ flex: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                            {mainComment.first_name + " " + mainComment.last_name}
                                        </Typography>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}>
                                            <AccessTime sx={{ fontSize: 14 }} />
                                            <Typography variant="caption">{formatDate(mainComment.createdAt)}</Typography>
                                        </Box>
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" sx={{ lineHeight: 1.5 }}>
                                            {mainComment.comment}
                                        </Typography>
                                        {(parseInt(mainComment?.like_count || "0") > 0) &&
                                            <Box sx={{ display: 'flex', mt: 2 }}>
                                                <Favorite sx={{ color: "#e53e3e" }} />
                                                <Typography ml={'2px'}>{mainComment?.like_count || 0}</Typography>
                                            </Box>
                                        }
                                    </Box>
                                </Box>
                            </Box>
                        </Box>

                        <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
                            <Typography variant="subtitle2" sx={{ mb: 3, color: '#666', textTransform: 'uppercase', letterSpacing: 1 }}>
                                Replies
                            </Typography>
                            {opComments?.map((reply, index) => (
                                <Box key={reply?.comment_id}>
                                    <Box sx={{ display: "flex", gap: 2, mt: index > 0 ? 2 : 0 }}>
                                        <Avatar src={reply?.profile_url || "/default-profile-image.png"} sx={{ width: 32, height: 32 }} />
                                        <Box sx={{ flex: 1 }}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                <Typography variant="body2" fontWeight={600}>
                                                    {reply?.first_name || ""} {reply?.last_name || ""}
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
                                                    <Typography sx={{ color: "white", fontSize: "0.4rem" }}>✓</Typography>
                                                </Box>
                                                <Typography variant="caption" color="text.secondary">
                                                    {formatDate(reply.createdAt)}
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ mb: 1 }}>
                                                {reply.comment}
                                            </Typography>
                                            <Box display={'flex'} alignItems={'center'}>
                                                <Box display={'flex'} alignItems={'center'}>
                                                    {(parseInt(reply?.like_count || "0") > 0) &&
                                                        <Box sx={{ display: 'flex', mt: 2 }}>
                                                            <Favorite sx={{ color: "#e53e3e" }} />
                                                            <Typography ml={'2px'}>{reply?.like_count || 0}</Typography>
                                                        </Box>
                                                    }
                                                </Box>
                                            </Box>

                                        </Box>
                                        <IconButton size="small" onClick={(e) => handleMenuOpen(e, reply)}>
                                            <MoreVert sx={{ fontSize: 14 }} />
                                        </IconButton>
                                    </Box>
                                    {index < mainComment.reply_count - 1 && <Divider sx={{ my: 1.5, ml: 5 }} />}
                                </Box>
                            ))}
                            {isFetching && <CommentSkeleton />}
                            <CommentOptions anchorEl={anchorEl} deleteComment={deleteComment} handleMenuClose={handleMenuClose} />
                            {!isFetching && commentReplies?.exclusive_start_key &&
                                <LoadMore onClick={handleLoadMore} isLoading={isFetching} />
                            }
                        </Box>
                    </Box>
                )}
            </Drawer>

        </>
    )
}

export default Replies


export const CommentSkeleton = () => {
    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
                boxShadow: 0,
                maxWidth: "100%",
            }}
        >
            <Skeleton variant="circular" width={40} height={40} />
            <Box flex={1}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Stack spacing={0.5}>
                        <Skeleton variant="text" width={60} height={16} />
                    </Stack>
                    <IconButton disabled size="small">
                        <MoreVertIcon fontSize="small" />
                    </IconButton>
                </Stack>
                <Skeleton variant="text" width="80%" height={20} sx={{ mt: 1 }} />
            </Box>
        </Box>
    );
};
