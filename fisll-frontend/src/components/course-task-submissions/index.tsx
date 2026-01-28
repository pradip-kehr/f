import { useEffect, useRef, useState } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    Button,
    Chip,
    Grid,
    Avatar,
    TextField,
    InputAdornment,
    Paper,
    useTheme,
    alpha,
} from "@mui/material"
import { useNavigate } from "react-router"
import { getStatusColor, STATUS } from "@/util"

import CustomPagination from "@/components/common/CustomPagination"
import ListSkeleton from "@/components/submitted-task//list-skeleton"
import { useGetTaskSections } from "@/services/course-task-submissions"
import { CourseTasksectionsDataType } from "@/services/course-task-submissions/type"

import Search from "@mui/icons-material/Search"
import School from "@mui/icons-material/School"
import Assignment from "@mui/icons-material/Assignment"
import AutoAwesome from "@mui/icons-material/AutoAwesome"

const SubmittedTaskListing = () => {
    const theme = useTheme();
    const navigate = useNavigate();
    const [page, setPage] = useState(1)
    const [pageSize, setRowsPerPage] = useState(12)
    const [totalCount, setTotalCount] = useState(0)
    const [searchQuery, setSearchQuery] = useState("")
    const [status, setStatus] = useState<string>("all")
    const [tasks, setTasks] = useState<CourseTasksectionsDataType[]>([]);
    const [debouncedSearch, setDebouncedSearch] = useState('')
    
    const { data: taskSections, isPending } = useGetTaskSections({ page, pageSize, search: debouncedSearch, status, });
    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            setDebouncedSearch(searchQuery)
            setPage(1);
        }, 400)
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [searchQuery])
    useEffect(() => {
        setTasks(taskSections?.data || [])
        setTotalCount(taskSections?.total || 0)
    }, [taskSections]);
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }

    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "background.default" }}>
            {/* Header */}

            <Box sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                color: "white",
                            }}
                        >
                            <Assignment />
                        </Box>
                        <Box>
                            <Typography variant="h4" fontWeight={700} color="text.primary">
                                Task Submissions
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                view and manage your game task submissions
                            </Typography>
                        </Box>
                    </Box>
                </Box>
                {/* <Grid container spacing={3} sx={{ mb: 4 }}> */}
                {/*     {[ */}
                {/*         { label: "Total Submissions", value: 0, icon: <CheckCircle />, color: "#10b981" }, */}
                {/*         { label: "Approved", value: 0, icon: <CheckCircle />, color: "#10b981" }, */}
                {/*         { label: "In Review", value: 0, icon: <Schedule />, color: "#f59e0b" }, */}
                {/*         { label: "Rejected", value: 0, icon: <Cancel />, color: "#ef4444" }, */}
                {/*     ].map((stat, index) => ( */}
                {/*         <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index} > */}
                {/*             <Card */}
                {/*                 sx={{ */}
                {/*                     background: `linear-gradient(135deg, ${stat.color}15 0%, ${stat.color}08 100%)`, */}
                {/*                     border: `1px solid ${stat.color}20`, */}
                {/*                     borderRadius: 3, */}
                {/*                     transition: "all 0.3s ease", */}
                {/*                     "&:hover": { */}
                {/*                         transform: "translateY(-2px)", */}
                {/*                         boxShadow: 4, */}
                {/*                     }, */}
                {/*                 }} */}
                {/*             > */}
                {/*                 <CardContent sx={{ p: 2 }}> */}
                {/*                     <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}> */}
                {/*                         <Box> */}
                {/*                             {false ? <DotUpDownLoader size={3} color={stat.color} /> */}
                {/*                                 : <Typography variant="h3" fontWeight={700} color={stat.color}> */}
                {/*                                     {stat.value} */}
                {/*                                 </Typography>} */}
                {/*                             <Typography variant="body2" color="text.secondary"> */}
                {/*                                 {stat.label} */}
                {/*                             </Typography> */}
                {/*                         </Box> */}
                {/*                         <Box sx={{ color: stat.color, fontSize: 40 }}>{stat.icon}</Box> */}
                {/*                     </Box> */}
                {/*                 </CardContent> */}
                {/*             </Card> */}
                {/*         </Grid> */}
                {/*     ))} */}
                {/* </Grid> */}
                {/**/}
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", flexDirection: 'column', }}>
                    {/* Search Bar */}
                    <TextField
                        placeholder="Search by Task..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ flexGrow: 1, mb: 2 }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search sx={{ color: "text.secondary" }} />
                                    </InputAdornment>
                                ),
                            }
                        }}
                    />
                    <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
                        {[
                            { key: "all", label: "All" },
                            { key: STATUS.active.value, label: STATUS.active.label },
                            { key: STATUS.draft.value, label: STATUS.draft.label },
                            { key: 'auto_approved', label: 'Auto Approved' },
                            { key: 'manual_approved', label: 'Manual Approved' },
                        ].map((tab) => (
                            <Button
                                key={tab.key}
                                variant={status === tab.key ? "contained" : "outlined"}
                                onClick={() => setStatus(tab.key)}
                                sx={{
                                    borderRadius: 2,
                                    px: 3,
                                    py: 1,
                                    textTransform: "none",
                                    fontWeight: 600,
                                    ...(status === tab.key
                                        ? {
                                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                            color: "white",
                                            border: "none",
                                        }
                                        : {
                                            borderColor: alpha(theme.palette.primary.main, 0.3),
                                            color: "text.primary",
                                            "&:hover": {
                                                backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                                borderColor: theme.palette.primary.main,
                                            },
                                        }),
                                }}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </Box>
                </Box>
                <Grid container spacing={3}>
                    {!isPending && tasks?.map((task) => {
                        return (
                            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={task.id}>
                                <Card
                                    sx={{
                                        borderRadius: 3,
                                        overflow: "hidden",
                                        cursor: "pointer",
                                        transition: "all 0.3s ease",
                                        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                                        height: 300, // Fixed height for all cards
                                        display: "flex",
                                        flexDirection: "column",
                                        "&:hover": {
                                            transform: "translateY(-8px)",
                                            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
                                            borderColor: theme.palette.primary.main,
                                        },
                                    }}
                                    onClick={() => {
                                        navigate(`/game/task-submissions/${task?.course_module?.course?.id}/details/${task?.id}`);
                                    }}
                                >
                                    <CardContent sx={{ p: 3, flex: 1, display: "flex", flexDirection: "column" }}>
                                        {/* Header with Status and XP */}
                                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                                            <Chip
                                                label={task?.status?.toUpperCase()}
                                                size="small"
                                                sx={{
                                                    backgroundColor: getStatusColor(task?.status).backgroundColor,
                                                    color: getStatusColor(task?.status).color,
                                                    fontWeight: 600,
                                                    fontSize: "0.75rem",
                                                }}
                                            />
                                            {task?.auto_approve_task &&
                                                <Chip
                                                    icon={<AutoAwesome color="secondary" sx={{ color: "#fff" }} />}
                                                    label={task?.auto_approve_task ? "Auto Approved" : "Manual Approved"}
                                                    size="small"
                                                    sx={{
                                                        backgroundColor: '#f59e0b',
                                                        color: "#fff",
                                                        fontWeight: 600,
                                                        fontSize: "0.75rem",
                                                    }}
                                                />}
                                        </Box>

                                        {/* Title and Category */}
                                        <Box sx={{ mb: 2 }}>
                                            <Typography variant="h6" fontWeight={700} color="text.primary" sx={{
                                                mb: 2,
                                                display: "-webkit-box",
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: "vertical",
                                                overflow: "hidden",
                                            }}>
                                                {task.title}
                                            </Typography>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                                <Chip label={task?.course_module.title} size="small" variant="outlined" sx={{ fontSize: "0.75rem" }} />
                                            </Box>
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{
                                                    mb: 2,
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden",
                                                }}
                                            >
                                                {task?.description}
                                            </Typography>
                                        </Box>

                                        {/* Stats */}
                                        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                                            <Box sx={{ textAlign: "center" }}>
                                                <Typography variant="h6" fontWeight={700} color="success.main">
                                                    {task?.approved_tasks_count || 0}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Approved
                                                </Typography>
                                            </Box>
                                            <Box sx={{ textAlign: "center" }}>
                                                <Typography variant="h6" fontWeight={700} color="warning.main">
                                                    {task?.in_review_tasks_count || 0}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    In Review
                                                </Typography>
                                            </Box>
                                            <Box sx={{ textAlign: "center" }}>
                                                <Typography variant="h6" fontWeight={700} color="primary.main">
                                                    {task?.rejected_tasks_count || 0}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Rejected
                                                </Typography>
                                            </Box>
                                        </Box>


                                        {/* Spacer to push attached game to bottom */}
                                        <Box sx={{ flex: 1 }} />

                                        {/* Attached Game or Placeholder */}
                                        <Box
                                            sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 1.5,
                                                p: 2,
                                                backgroundColor: task.course_module?.id
                                                    ? alpha(theme.palette.primary.main, 0.05)
                                                    : alpha(theme.palette.grey[500], 0.05),
                                                borderRadius: 2,
                                                border: `1px solid ${task.course_module?.id
                                                    ? alpha(theme.palette.primary.main, 0.1)
                                                    : alpha(theme.palette.grey[500], 0.1)
                                                    }`,
                                                minHeight: 56, // Consistent height for this section
                                            }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                console.log(task?.course_module?.course?.id)
                                                navigate(`/games/${task?.course_module?.course?.id}`)
                                            }}
                                        >
                                            {task?.course_module?.id ? (
                                                <>
                                                    <Avatar src={task.course_module.course.thumbnail} sx={{ width: 32, height: 32 }} />
                                                    <Box sx={{ flex: 1 }}>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                                            Attached Game
                                                        </Typography>
                                                        <Typography variant="body2" fontWeight={600} color="text.primary">
                                                            {task?.course_module?.course?.title}
                                                        </Typography>
                                                    </Box>
                                                    <School sx={{ color: "primary.main", fontSize: 20 }} />
                                                </>
                                            ) : (
                                                <>
                                                    <Box
                                                        sx={{
                                                            width: 32,
                                                            height: 32,
                                                            borderRadius: "50%",
                                                            backgroundColor: alpha(theme.palette.grey[500], 0.1),
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                        }}
                                                    >
                                                        <School sx={{ color: "grey.400", fontSize: 16 }} />
                                                    </Box>
                                                    <Box sx={{ flex: 1 }}>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                                            No Game Attached
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            Standalone task
                                                        </Typography>
                                                    </Box>
                                                </>
                                            )}
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                    {!isPending && tasks.length === 0 && (
                        <Grid size={{ xs: 12, }} >
                            <Paper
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
                                    No Tasks found
                                </Typography>
                                <Typography variant="body2" color="text.disabled">
                                    {searchQuery
                                        ? "Try adjusting your filters or search query"
                                        : "Students haven't submitted their work yet"}
                                </Typography>
                            </Paper>
                        </Grid>

                    )}
                    {isPending && [...Array(3)].map((_, i) => <Grid size={{ xs: 12, sm: 4, md: 4 }} key={i}><ListSkeleton /></Grid>)}
                </Grid>
            </Box>
            <CustomPagination<CourseTasksectionsDataType>
                filteredData={tasks || []}
                page={page}
                limit={pageSize}
                total={totalCount || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Tasks"
                pageSizeOptions={[12, 24, 48, 96]}
            />
        </Box >
    )
}
export default SubmittedTaskListing;
