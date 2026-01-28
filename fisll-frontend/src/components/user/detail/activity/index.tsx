import TableSkeleton from '@/components/common/table-skeleton'
import { useUserActivityLog, useUserCommentHistory, useUserLikeHistory, useUserViewReelsList } from '@/services/user'
import { lastEvaluatedKeyLike, UserActivityLogType, UserCommentHistoryType } from '@/services/user/types'
import { DEFAULT_LIMIT, formatDate } from '@/util'
import { alpha, Box, Card, CardContent, Chip, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from '@mui/material'
import { useEffect, useState } from 'react'
import LoginActivity from './login'
import ProfileUpdateActivity from './profile-update'
import CommentActivity from './commentActivity'
import LikeActivity from './likeActivity'
import ReelsViewActivity from './ReelsViewActivity'

import ArrowBack from '@mui/icons-material/ArrowBack'

interface ActivityLog {
    action: keyof UserActivityLogType;
    name: string;
    timestamp: string
    clientType: string
}
const mockActivityLogs: ActivityLog[] = [
    {
        action: "last_login",
        name: "LOGIN",
        timestamp: "",
        clientType: "",
    },
    {
        action: "profile_update",
        name: "PROFILE UPDATE",
        timestamp: "",
        clientType: "",
    },    
]
const Activity = ({ userId, id }: { userId?: string, id?: string }) => {
    const theme = useTheme()
    const [userActivities, setUserActivities] = useState<Partial<ActivityLog>[]>([]);
    const [commentActivities, setCommentActivities] = useState("");
    const [userCommentData, setUserCommentData] = useState<UserCommentHistoryType[]>([])
    const [exclusive_start_key] = useState<lastEvaluatedKeyLike | null>(null)
    const { data: userActivityLogs, isFetching: loading } = useUserActivityLog({ username: userId || "" });
    const { data: userCommentHistory, isFetching: commentLoading } = useUserCommentHistory({ id: id || "", exclusive_start_key });
    const { data: userLikeHistory, isFetching: likeLoading } = useUserLikeHistory({ id: id || "" });
    const { data: userViewReelsList, isFetching: viewReelsLoading } = useUserViewReelsList({ id: id || "", page: 1, pageSize: DEFAULT_LIMIT });    
    console.log("userViewReelsList",userViewReelsList,viewReelsLoading)
    // console.log("userLikeHistory",userLikeHistory,likeLoading)
    const [showDetailType, setShowDetailType] = useState<Partial<ActivityLog> | null>(null);
    useEffect(() => {
        if (userActivityLogs) {
            const activity = mockActivityLogs?.map((value) => {
                if (userActivityLogs?.[value?.action]?.length > 0) {
                    return {
                        ...value,
                        clientType: userActivityLogs?.[value?.action]?.[0]?.type,
                        timestamp: userActivityLogs?.[value?.action]?.[0].created_at
                    }
                }
                return value;
            })
            setUserActivities(activity?.filter(value => !!value?.timestamp));
        }
    }, [userActivityLogs])

    useEffect(() => {
        if (userCommentHistory?.data) {
            setUserCommentData((prev) => [...prev, ...userCommentHistory.data])
        }
    }, [userCommentHistory])
    const handleClick = (type: Partial<ActivityLog> | null) => {
        setShowDetailType(type)
        setCommentActivities("")
    }
    const handleCommentClick = (type: string) => {
        setCommentActivities(type)
        setShowDetailType(null)
    }
    return (
        <>
            <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    {!showDetailType && commentActivities === "" &&
                        <>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                                Recent Activity
                            </Typography>
                            <TableContainer>
                                <Table>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {!loading && userActivities?.map((log, key) => (
                                            <TableRow key={key} sx={{
                                                "&:hover": {
                                                    backgroundColor: theme.palette.mode === "light" ? "#f8fafc" : "#1e293b",
                                                    cursor: "pointer",
                                                },
                                            }}
                                                onClick={() => handleClick(log || null)}>
                                                <TableCell>
                                                    <Chip
                                                        label={log?.name}
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                            color: theme.palette.primary.main,
                                                        }}
                                                    />
                                                </TableCell>
                                                <TableCell>{formatDate(log.timestamp)}</TableCell>
                                            </TableRow>
                                        ))}

                                        {!commentLoading && (userCommentData?.length || 0) > 0 && 
                                            <TableRow key={"comment"} sx={{
                                                "&:hover": {
                                                    backgroundColor: theme.palette.mode === "light" ? "#f8fafc" : "#1e293b",
                                                    cursor: "pointer",
                                                },
                                            }}
                                                onClick={() => handleCommentClick('comment')}>
                                                <TableCell>
                                                    <Chip
                                                        label={"COMMENT"}
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                            color: theme.palette.primary.main,
                                                        }}
                                                    />
                                                </TableCell>
                                                <TableCell>{formatDate(userCommentData?.[0]?.commentAt)}</TableCell>
                                            </TableRow>
                                        }
                                        {!likeLoading && (userLikeHistory?.length || 0) > 0 && 
                                            <TableRow key={"comment"} sx={{
                                                "&:hover": {
                                                    backgroundColor: theme.palette.mode === "light" ? "#f8fafc" : "#1e293b",
                                                    cursor: "pointer",
                                                },
                                            }}
                                                onClick={() => handleCommentClick('like')}>
                                                <TableCell>
                                                    <Chip
                                                        label={"LIKE"}
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                            color: theme.palette.primary.main,
                                                        }}
                                                    />
                                                </TableCell>
                                                <TableCell>{formatDate(userLikeHistory?.[0]?.likedAt)}</TableCell>
                                            </TableRow>

                                        }
                                        {!viewReelsLoading && (userViewReelsList?.data?.length || 0) > 0 && 
                                            <TableRow key={"reels_view"} sx={{
                                                "&:hover": {
                                                    backgroundColor: theme.palette.mode === "light" ? "#f8fafc" : "#1e293b",
                                                    cursor: "pointer",
                                                },
                                            }}
                                                onClick={() => handleCommentClick('reels_view')}>
                                                <TableCell>
                                                    <Chip
                                                        label={"REELS VIEWS"}
                                                        size="small"
                                                        sx={{
                                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                            color: theme.palette.primary.main,
                                                        }}
                                                    />
                                                </TableCell>
                                                <TableCell>{formatDate(userViewReelsList?.data?.[0]?.createdAt)}</TableCell>
                                            </TableRow>

                                        }

                                        {!loading && (userActivities?.length === 0 && userCommentData?.length === 0 && userLikeHistory?.length === 0 && userViewReelsList?.data?.length === 0) &&
                                            <TableRow >
                                                <TableCell colSpan={2} sx={{ textAlign: "center", py: 4 }}>
                                                    <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                                        No data found
                                                    </Typography>
                                                </TableCell>
                                            </TableRow>
                                        }
                                        {loading && <TableSkeleton rows={3} columns={2} />}
                                        
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </>
                    }
                    {!!showDetailType && commentActivities === "" &&
                        <>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                <IconButton
                                    onClick={() => setShowDetailType(null)}
                                    sx={{
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        "&:hover": {
                                            backgroundColor: alpha(theme.palette.primary.main, 0.2),
                                        },
                                    }}
                                >
                                    <ArrowBack />
                                </IconButton>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    {showDetailType?.name} Activity
                                </Typography>
                            </Box>
                            {showDetailType?.action === "last_login" && <LoginActivity loginActivityData={userActivityLogs?.last_login} />}
                            {showDetailType?.action === "profile_update" && <ProfileUpdateActivity activityData={userActivityLogs?.profile_update} />}
                        </>
                    }
                    {commentActivities === "comment" && 
                        <>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                <IconButton
                                    onClick={() => setCommentActivities("")}
                                    sx={{
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        "&:hover": {
                                            backgroundColor: alpha(theme.palette.primary.main, 0.2),
                                        },
                                    }}
                                >
                                    <ArrowBack />
                                </IconButton>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    Comments
                                </Typography>
                            </Box>
                            <CommentActivity commentData={userCommentData} />
                            
                        </>
                    }

                    {commentActivities === "like" && 
                        <>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                <IconButton
                                    onClick={() => setCommentActivities("")}
                                    sx={{
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        "&:hover": {
                                            backgroundColor: alpha(theme.palette.primary.main, 0.2),
                                        },
                                    }}
                                >
                                    <ArrowBack />
                                </IconButton>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    Likes
                                </Typography>
                            </Box>
                            <LikeActivity likeData={userLikeHistory} />
                        </>
                    }
                    {commentActivities === "reels_view" && 
                        <>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                <IconButton
                                    onClick={() => setCommentActivities("")}
                                    sx={{
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        "&:hover": {
                                            backgroundColor: alpha(theme.palette.primary.main, 0.2),
                                        },
                                    }}
                                >
                                    <ArrowBack />
                                </IconButton>
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    Reel view activity
                                </Typography>
                            </Box>
                            <ReelsViewActivity 
                                viewData={userViewReelsList?.data} 
                                total={userViewReelsList?.total || 0}
                                id={id || ""}                                 
                            />
                        </>
                    }
                </CardContent>
            </Card>
        </>
    )
}

export default Activity