import { useEffect, useState } from "react"
import {
    Card,
    CardContent,
    TextField,
    Avatar,
    Typography,
    Box,
    Grid,
    InputAdornment,
    Paper,
    Stack,
    Skeleton,
} from "@mui/material"
import { useNavigate, useParams } from "react-router"
import { useGetCourseSubscribers } from "@/services/course"
import { CourseSubscribersDataType } from "@/services/course/types"
import useDebounce from "@/hooks/useDebounce"
import { formatDate, getStatusColor } from "@/util"
import CustomPagination from "@/components/common/CustomPagination"

import Mail from "@mui/icons-material/Mail"
import Phone from "@mui/icons-material/Phone"
import Search from "@mui/icons-material/Search"
import People from "@mui/icons-material/People"
import Verified from "@mui/icons-material/Verified"
import CalendarToday from "@mui/icons-material/CalendarToday"

export default function Subscribers() {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>()
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);
    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearchTerm = useDebounce(searchTerm, 500);
    const [users, setUsers] = useState<CourseSubscribersDataType[]>([]);
    const { data: subscribers, isPending } = useGetCourseSubscribers({ page, pageSize, search: debouncedSearchTerm, course_id: id || "" });
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }
    useEffect(() => {
        if (subscribers?.data) {
            setUsers(subscribers?.data);
        }
    }, [JSON.stringify(subscribers)])

    return (
        <Box sx={{ minHeight: "100vh", bgcolor: "background.default", }}>
            <Box sx={{ maxWidth: "1400px", mx: "auto" }}>
                <Box sx={{ mb: 4 }}>
                    <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2 }}>
                        <TextField
                            fullWidth
                            placeholder="Search users by name, username, or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            slotProps={{
                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search color="action" />
                                        </InputAdornment>
                                    ),
                                },
                            }}

                            sx={{ flex: 1 }}
                        />
                    </Box>
                </Box>

                <Grid container spacing={3}>
                    {!isPending && users?.map((user) => (
                        <Grid size={{ xs: 12, md: 6, lg: 4 }} key={user.id}>
                            <Card
                                sx={{
                                    height: "100%",
                                    cursor: "pointer",
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        transform: "scale(1.02)",
                                        boxShadow: 6,
                                    },
                                }}
                                onClick={() => navigate(`/users/${user?.username}`)}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 2 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, flex: 1, minWidth: 0 }}>
                                            <Box sx={{ position: "relative" }}>
                                                <Avatar
                                                    src={user?.profile_url || "./default-avatar.png"}
                                                    alt={user?.display_name}
                                                    sx={{
                                                        width: 48,
                                                        height: 48,
                                                        border: 2,
                                                        borderColor: "divider",
                                                        transition: "border-color 0.3s ease",
                                                        "&:hover": {
                                                            borderColor: "primary.main",
                                                        },
                                                    }}
                                                >
                                                    {user?.display_name
                                                        ?.split(" ")
                                                        ?.map((n) => n[0])
                                                        ?.join("")}
                                                </Avatar>
                                                <Box
                                                    sx={{
                                                        position: "absolute",
                                                        bottom: -2,
                                                        right: -2,
                                                        width: 16,
                                                        height: 16,
                                                        borderRadius: "50%",
                                                        bgcolor: getStatusColor(user.status),
                                                        border: 2,
                                                        borderColor: "background.paper",
                                                    }}
                                                />
                                            </Box>
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                    <Typography variant="h6" component="h3" noWrap sx={{ fontWeight: 600 }}>
                                                        {user?.first_name || ""} {user?.last_name || ""}
                                                    </Typography>
                                                    <Verified sx={{ fontSize: 16, color: "primary.main" }} />
                                                </Box>
                                                {user?.display_name &&
                                                    <Typography variant="body2" color="text.secondary" noWrap>
                                                        @{user?.display_name}
                                                    </Typography>}
                                            </Box>
                                        </Box>
                                    </Box>

                                    <Box sx={{ space: 2, display: "flex",justifyContent:"space-between"}}>
                                        <Box sx={{ space: 2 }} >

                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                                                <Mail sx={{ fontSize: 16, color: "text.secondary" }} />
                                                <Typography variant="body2" color="text.secondary" noWrap>
                                                    {user?.email || "-"}
                                                </Typography>
                                            </Box>
                                            {user?.phone && (
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                                                    <Phone sx={{ fontSize: 16, color: "text.secondary" }} />
                                                    <Typography variant="body2" color="text.secondary">
                                                        {user.phone}
                                                    </Typography>
                                                </Box>
                                            )}
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                                                <CalendarToday sx={{ fontSize: 16, color: "text.secondary" }} />
                                                <Typography variant="body2" color="text.secondary">
                                                    Joined {formatDate(user?.createdAt)}
                                                </Typography>
                                            </Box>
                                        </Box>
                                        <Box sx={{ textAlign: "center" }}>
                                            <Typography variant="h6" fontWeight={700} color="primary.main">
                                                {user?.completion_ratio || 0}%
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Progress
                                            </Typography>
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                    {isPending && [...Array(4)].map((_, i) => <Grid key={i} size={{ xs: 12, md: 6, lg: 4 }}><SkeletonProfileCard /></Grid>)}
                </Grid>

                {!isPending && users?.length === 0 && (
                    <Paper sx={{ textAlign: "center", py: 8, mt: 4 }}>
                        <People sx={{ fontSize: 48, color: "text.secondary", mb: 2 }} />
                        <Typography variant="h6" sx={{ mb: 1 }}>
                            No users found
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Try adjusting your search or filter criteria
                        </Typography>
                    </Paper>
                )}
                <CustomPagination<CourseSubscribersDataType>
                    filteredData={users || []}
                    page={page}
                    limit={pageSize}
                    total={subscribers?.total || 0}
                    handlePageSizeChange={handlePageSizeChange}
                    handleChangePage={handleChangePage}
                    pageSizeOptions={[12, 24, 48]}
                    name="Subscribers"
                />
            </Box>
        </Box>
    )
}
const SkeletonProfileCard = () => {
    return (
        <Card
            sx={{
                height: "100%",
            }}
        >
            <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                    {/* Avatar Skeleton */}
                    <Skeleton variant="circular" width={50} height={50} />

                    <Box>
                        {/* Name */}
                        <Skeleton variant="text" width={120} height={25} />
                        {/* Username */}
                        <Skeleton variant="text" width={100} height={18} />
                    </Box>
                </Stack>

                <Box mt={2}>
                    {/* Email */}
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Skeleton variant="circular" width={20} height={20} />
                        <Skeleton variant="text" width={200} height={18} />
                    </Stack>
                </Box>

                <Box mt={2}>
                    {/* Joined Date */}
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Skeleton variant="circular" width={20} height={20} />
                        <Skeleton variant="text" width={180} height={18} />
                    </Stack>
                </Box>
            </CardContent>
        </Card>
    );
};
