import { Box, Paper, Stack, Typography, Avatar, useTheme, IconButton, Chip } from "@mui/material"
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined"
import ThumbUpIcon from "@mui/icons-material/ThumbUp"
import CommentOutlinedIcon from "@mui/icons-material/CommentOutlined"
import { ForumType } from "@/services/cohortsGroup/cohortsGroupType"
import moment from "moment"
import { Delete, Edit } from "@mui/icons-material"
import { Link } from "react-router"

type DiscussionCardProps = {
    discussion: ForumType
    type?: string
    openEdit?: (data: any) => void
    openDelete?: (data: any) => void
    is_course?: boolean
}
export function DiscussionCard({ discussion, type, openEdit, openDelete, is_course }: DiscussionCardProps) {
    const theme = useTheme()
    return (
        <Paper
            key={discussion.id}
            sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 3,
                bgcolor: "background.paper",
                transition: "all 0.3s ease",
                cursor: "pointer",
                position: "relative",
                overflow: "hidden",
                // border: discussion.isPinned ? `2px solid ${theme.palette.primary.main}` : "1px solid transparent",
                "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: theme.palette.mode === "dark" ? "0 8px 30px rgba(0,0,0,0.4)" : "0 8px 30px rgba(0,0,0,0.12)",
                    borderColor: theme.palette.primary.main,
                },
            }}
        >
            <Link key={discussion.id} to={`${!is_course ? "discussion/" : ""}${discussion.id}`} style={{ textDecoration: "none", }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    {discussion?.source && (
                        <Box
                            sx={{
                                width: { xs: "100%", sm: 160 },
                                height: { xs: 160, sm: 120 },
                                borderRadius: 2,
                                overflow: "hidden",
                                flexShrink: 0,
                                bgcolor: "action.hover",
                            }}
                        >
                            <img
                                src={discussion?.source || "./placeholder.jpg"}
                                alt={"no image"}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "contain",
                                }}
                            />
                        </Box>
                    )}

                    {/* Content */}
                    <Box flex={1}>
                        <Typography
                            variant="h6"
                            sx={{
                                fontWeight: 700,
                                mb: 1,
                                lineHeight: 1.4,
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                color: "#000 !important"
                            }}
                        >
                            {discussion.title}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                                mb: 2,
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                lineHeight: 1.6,
                            }}
                        >
                            {discussion?.post_description || ""}
                        </Typography>

                        {/* Tags */}
                        <Stack direction="row" spacing={1} mb={2} flexWrap="wrap" useFlexGap>
                            {discussion.category &&
                                <Chip
                                    label={discussion.category}
                                    size="small"
                                    sx={{
                                        height: 24,
                                        fontSize: "0.75rem",
                                        borderRadius: 1.5,
                                        bgcolor: "action.hover",
                                        "&:hover": {
                                            bgcolor: "action.selected",
                                        },
                                    }}
                                />
                            }
                        </Stack>

                        {/* Meta Info */}
                        <Stack direction="row" spacing={{ xs: 1.5, sm: 3 }} alignItems="center" flexWrap="wrap" useFlexGap>
                            <Stack direction="row" spacing={1} alignItems="center">
                                <Avatar
                                    src={discussion?.user?.profile_url}
                                    sx={{
                                        width: 24,
                                        height: 24,
                                        fontSize: "0.75rem",
                                        bgcolor: "primary.main",
                                        objectFit: "contain",
                                    }}
                                >
                                    {discussion?.user?.display_name?.charAt(0) || "F"}
                                </Avatar>
                                <Typography variant="caption" fontWeight={500} sx={{ color: "#000 !important" }}>
                                    {discussion?.user?.display_name || ""}
                                </Typography>
                            </Stack>

                            <Stack direction="row" spacing={0.5} alignItems="center">
                                {discussion.liked ? (
                                    <ThumbUpIcon sx={{ fontSize: 16, color: "primary.main" }} />
                                ) : (
                                    <ThumbUpOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                                )}
                                <Typography variant="caption" color="text.secondary">
                                    {discussion?.like_count || 0}
                                </Typography>
                            </Stack>

                            <Stack direction="row" spacing={0.5} alignItems="center">
                                <CommentOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                                <Typography variant="caption" color="text.secondary">
                                    {discussion?.reply_count || 0}
                                </Typography>
                            </Stack>


                            <Typography variant="caption" color="text.secondary">
                                {moment(new Date(discussion?.createdAt)).fromNow()}
                            </Typography>
                        </Stack>
                    </Box>
                    {type == 'cohort' &&
                        <Box>
                            <IconButton onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                openEdit?.(discussion);
                            }}>
                                <Edit color="info" />
                            </IconButton>
                            <IconButton onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                openDelete?.(discussion);
                            }}>
                                <Delete color="error" />
                            </IconButton>
                        </Box>
                    }
                </Stack>
            </Link>
        </Paper>
    )
}
