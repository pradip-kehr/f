
import { useEffect, useState } from "react"
import {
    Box,
    Typography,
    Stack,
    Paper,
    TextField,
    InputAdornment,
    Card,
    Skeleton,
} from "@mui/material"
import SearchIcon from "@mui/icons-material/Search"
import { DiscussionCard } from "@/components/courses/details/discussion/DiscussionCard"
import { Link, useParams } from "react-router"
import { useGetForumsList } from "@/services/cohortsGroup"
import { ForumType } from "@/services/cohortsGroup/cohortsGroupType"

export default function Discussions() {
    const [searchQuery, setSearchQuery] = useState("")
    const [discussions, setDiscussions] = useState<ForumType[]>([]);
    const { id: courseId } = useParams<{ id: string }>();
    const { data: discussionsData, isPending } = useGetForumsList({ courseId: courseId });
    useEffect(() => {
        setDiscussions(discussionsData?.filter(item => {
            return item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.post_description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item?.category?.includes(searchQuery.toLowerCase()) ||
                item?.user?.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
        }) || []);
    }, [JSON.stringify(discussionsData), searchQuery]);

    return (
        <Box
            sx={{
                minHeight: "100vh",
                bgcolor: "background.default",
                pb: 6,
            }}
        >
            {/* Header */}
            <Stack spacing={3} sx={{ mb: 4 }}>
                <TextField
                    fullWidth
                    placeholder="Search discussions, topics, or tags..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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
            </Stack>

            {/* Content */}
            <Stack spacing={2}>
                {!isPending && discussions.map((discussion) => (
                    <Link key={discussion.id} to={`${discussion.id}`} style={{ textDecoration: "none" }}>
                        <DiscussionCard discussion={discussion} is_course={true} />
                    </Link>
                ))}
                {isPending && [...Array(3)].map((_, index) => <ForumFeedItemSkeleton key={index} />)}
                {!isPending && discussions.length === 0 && (
                    <Paper
                        sx={{
                            p: 8,
                            textAlign: "center",
                            borderRadius: 3,
                            bgcolor: "background.paper",
                        }}
                    >
                        <Typography variant="h6" color="text.secondary" gutterBottom>
                            No discussions found
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Try adjusting your search or create a new discussion
                        </Typography>
                    </Paper>
                )}
            </Stack>
        </Box>
    )
}

function ForumFeedItemSkeleton() {
    return (
        <Card
            component="article"
            sx={{
                borderRadius: 4,
                p: 2,
                maxWidth: 1100,
                mx: "auto",
            }}
            aria-busy="true"
            aria-label="Loading forum feed item"
        >
            <Stack direction="row" spacing={2}>
                {/* Thumbnail */}
                <Skeleton
                    variant="rounded"
                    width={180}
                    height={110}
                    sx={{ borderRadius: 4, flexShrink: 0 }}
                />

                {/* Content */}
                <Box flex={1}>
                    {/* Title */}
                    <Skeleton height={26} width="80%" />

                    {/* Description */}
                    <Stack spacing={0.5} mt={1}>
                        <Skeleton height={18} width="100%" />
                        <Skeleton height={18} width="95%" />
                        <Skeleton height={18} width="90%" />
                    </Stack>

                    {/* Footer */}
                    <Stack
                        direction="row"
                        spacing={2}
                        alignItems="center"
                        mt={2}
                        flexWrap="wrap"
                    >
                        <Skeleton variant="circular" width={28} height={28} />
                        <Skeleton width={80} height={16} />
                        <Skeleton width={32} height={16} />
                        <Skeleton width={32} height={16} />
                        <Skeleton width={70} height={16} />
                    </Stack>
                </Box>
            </Stack>
        </Card>
    );
}
