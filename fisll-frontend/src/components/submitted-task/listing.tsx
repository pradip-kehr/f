
import { useEffect, useRef, useState } from "react"
import {
    Box,
    Typography,
    Card,
    CardContent,
    Button,
    Chip,
    IconButton,
    Grid,
    Avatar,
    TextField,
    InputAdornment,
    Paper,
    useTheme,
    alpha,
    Skeleton,
    CircularProgress,
} from "@mui/material"
import { useNavigate, useParams } from "react-router"

import { TASK_TYPES, UserWithSectionTask } from "@/services/course/types"
import { useApproveCourseTaskMutation, useGetSectionDetails, useGetUserWithSectionTask } from "@/services/course"

import { formatDate, getStatusColor, STATUS } from "@/util"
import ViewUserSubmission from "./view-user-submission"
import ListSkeleton from "./list-skeleton"

import DotUpDownLoader from "@/components/common/dot-loader"
import { getTypeIcon } from "@/components/common/getTypeIcon"
import CustomPagination from "@/components/common/CustomPagination"

import Search from "@mui/icons-material/Search";
import Cancel from "@mui/icons-material/Cancel";
import ThumbUp from "@mui/icons-material/ThumbUp";
import Schedule from "@mui/icons-material/Schedule";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ThumbDown from "@mui/icons-material/ThumbDown";
import Assignment from "@mui/icons-material/Assignment";
import CheckCircle from "@mui/icons-material/CheckCircle";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CalendarToday from "@mui/icons-material/CalendarToday";

const SubmittedTaskListing = ({ goBackUrl }: { goBackUrl: string }) => {
    const theme = useTheme();
    const navigate = useNavigate();
    const { id, sectionId } = useParams<{ id: string, sectionId: string }>();
    const [status, setStatus] = useState<string>("all")
    const [saveTaskId, setSaveTaskId] = useState<string>("");
    const [submissions, setSubmissions] = useState<UserWithSectionTask[]>([]);
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedSubmission, setSelectedSubmission] = useState<UserWithSectionTask | null>(null)
    const [submissionDetailModalOpen, setSubmissionDetailModalOpen] = useState(false)
    const [page, setPage] = useState(1)
    const [pageSize, setRowsPerPage] = useState(12);
    const [totalCount, setTotalCount] = useState(0)
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const { data: userWithSectionTask, isPending } = useGetUserWithSectionTask({ page, pageSize, search: debouncedSearch, status: status == 'all' ? '' : status, section_id: sectionId || "" });
    const { data: sectionData, isPending: sectionDataLoader } = useGetSectionDetails({ course_id: id || "", section_id: sectionId || "" });
    const { mutate: approveCourseTask, isPending: approveCourseTaskLoader } = useApproveCourseTaskMutation(() => {
    });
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
        setSubmissions(userWithSectionTask?.data || [])
        setTotalCount(userWithSectionTask?.total || 0)
    }, [userWithSectionTask]);
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }
    const handleSubmissionClick = (submission: UserWithSectionTask) => {
        setSelectedSubmission(submission);
        setSubmissionDetailModalOpen(true);
    }

    const handleSubmissionDetailModalClose = () => {
        setSubmissionDetailModalOpen(false)
        setSelectedSubmission(null)
    }


    const handleApproveTask = (buttonType: "approved" | "rejected", user_id?: string,) => {
        if (!sectionId || !user_id) return;
        approveCourseTask({ user_id: user_id, section_id: sectionId, task_id: saveTaskId, status: buttonType, comment: "" });
    }

    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "background.default" }}>
            {/* Header */}
            <Card
                sx={{
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    p: 3,
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                    <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" sx={{ opacity: 0.8, mb: 0.5 }}>
                            <IconButton onClick={() => {
                                navigate(goBackUrl);
                            }} sx={{ color: "white", mr: 2 }}>
                                <ArrowBack />
                            </IconButton>
                            {sectionDataLoader ? <Skeleton variant="text" width={200} height={20} /> :
                                <>{sectionData?.data?.course_name} • {sectionData?.data?.module_name}</>
                            }
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                            {sectionDataLoader ? <Skeleton variant="text" width={500} height={40} /> :
                                <>{sectionData?.data?.title}</>
                            }
                        </Typography>
                        <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
                            {sectionDataLoader ?
                                <>
                                    <Skeleton variant="text" width={1000} height={20} />
                                    <Skeleton variant="text" width={500} height={20} />
                                    <Skeleton variant="text" width={500} height={20} />
                                </>
                                :
                                <>{sectionData?.data?.title}</>
                            }
                            {sectionData?.data?.description || ""}
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                            {sectionData?.data?.task_type && (
                                <Chip
                                    onClick={() => { }}
                                    label={`Type: ${sectionData?.data?.task_type}`}
                                    sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white", textTransform: "capitalize" }}
                                />)}
                            {sectionData?.data?.task_type === TASK_TYPES.multi_day.value && (
                                <>
                                    <Chip
                                        onClick={() => { }}
                                        label={`${sectionData?.data?.task_interval || 0} Day Interval`}
                                        sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}
                                    />
                                    <Chip
                                        onClick={() => { }}
                                        label={`${sectionData?.data?.task_count || 0} Uploads`}
                                        sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}
                                    />
                                </>
                            )}
                            {(!sectionDataLoader && sectionData?.data?.auto_approve_task) && <Chip
                                icon={<AutoAwesomeIcon color="secondary" sx={{ color: "#fff" }} />}
                                onClick={() => { }}
                                label={`Auto Approved`}
                                sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}
                            />}
                        </Box>
                    </Box>
                </Box>
            </Card>

            <Box sx={{ p: 3 }}>

                <Grid container spacing={3} sx={{ mb: 4 }}>
                    {[
                        { label: "Total Submissions", value: (sectionData?.approved_tasks_count || 0) + (sectionData?.in_review_tasks_count || 0) + (sectionData?.rejected_tasks_count || 0), icon: <CheckCircle />, color: "#10b981" },
                        { label: "Approved", value: sectionData?.approved_tasks_count || 0, icon: <CheckCircle />, color: "#10b981" },
                        { label: "In Review", value: sectionData?.in_review_tasks_count || 0, icon: <Schedule />, color: "#f59e0b" },
                        { label: "Rejected", value: sectionData?.rejected_tasks_count || 0, icon: <Cancel />, color: "#ef4444" },
                    ].map((stat, index) => (
                        <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index} >
                            <Card
                                sx={{
                                    background: `linear-gradient(135deg, ${stat.color}15 0%, ${stat.color}08 100%)`,
                                    border: `1px solid ${stat.color}20`,
                                    borderRadius: 3,
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        transform: "translateY(-2px)",
                                        boxShadow: 4,
                                    },
                                }}
                            >
                                <CardContent sx={{ p: 2 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <Box>
                                            {sectionDataLoader ? <DotUpDownLoader size={3} color={stat.color} />
                                                : <Typography variant="h3" fontWeight={700} color={stat.color}>
                                                    {stat.value}
                                                </Typography>}
                                            <Typography variant="body2" color="text.secondary">
                                                {stat.label}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ color: stat.color, fontSize: 40 }}>{stat.icon}</Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", flexDirection: 'column', }}>
                    {/* Search Bar */}
                    <TextField
                        placeholder="Search by student name or email..."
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
                            { key: STATUS.approved.value, label: "Approved" },
                            { key: STATUS.in_review.value, label: "In Review" },
                            { key: STATUS.rejected.value, label: "Rejected" },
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
                    {!isPending && submissions?.map((submission) => {
                        submission.course_tasks = submission.course_tasks.sort((a, b) => -(new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
                        const status = submission?.course_tasks?.[0]?.status;
                        const in_review_count = submission?.course_tasks?.filter((task) => task.status === STATUS.in_review.value).length;
                        const comment = submission?.course_tasks?.[0]?.comment
                        return (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={`${submission.id}-${submission.course_tasks?.length}`}>
                                <Card
                                    sx={{
                                        p: 3,
                                        // border: `2px solid ${getStatusColor(submission.status)}20`,
                                        // backgroundColor: `${getStatusColor(submission.status)}08`,
                                        transition: "all 0.3s ease",
                                        cursor: "pointer",
                                        height: "100%",
                                        position: "relative",
                                        "&:hover": {
                                            transform: "translateY(-4px)",
                                            boxShadow: 6,
                                        },
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 2,
                                    }}
                                    onClick={() => handleSubmissionClick(submission)}
                                >
                                    {/* User Info */}
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                                        <Avatar
                                            src={submission.profile_url || "./default-profile-image.png"}
                                            sx={{
                                                width: 48,
                                                height: 48,
                                                backgroundColor: "#06b6d4",
                                            }}
                                        >
                                            {submission?.display_name
                                                ?.split(" ")
                                                ?.map((n) => n[0])
                                                ?.join("")}
                                        </Avatar>
                                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                                {submission?.display_name}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" noWrap>
                                                {submission?.email}
                                            </Typography>
                                        </Box>
                                        <Chip
                                            label={`${STATUS[(status as keyof typeof STATUS)]?.label}`}
                                            size="small"
                                            sx={{
                                                backgroundColor: getStatusColor(status).backgroundColor,
                                                color: getStatusColor(status).color,
                                                textTransform: "capitalize",
                                            }}
                                        />
                                    </Box>

                                    {/* Status and Priority */}
                                    <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
                                    </Box>

                                    {/* Submission Date */}
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                                        <CalendarToday sx={{ fontSize: 16, color: "text.secondary" }} />
                                        <Typography variant="body2" color="text.secondary">
                                            {formatDate(submission?.course_tasks?.[0]?.createdAt)}
                                        </Typography>
                                    </Box>

                                    {/* Files */}
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                                            Files ({submission?.course_tasks?.length})
                                        </Typography>
                                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                            {submission?.course_tasks?.slice(0, 2).map((file, fIndex) => {
                                                let task_status = file.status;
                                                if (file.status === "approved" && file.auto_approved) {
                                                    task_status = STATUS.auto_approved.value;
                                                } else if (file.status === STATUS.rejected.value && file.auto_approved) {
                                                    task_status = STATUS.auto_rejected.value;
                                                }
                                                return (
                                                    <Box
                                                        key={`file-${fIndex}`}
                                                        sx={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: 1,
                                                            p: 1,
                                                            borderRadius: 1,
                                                            backgroundColor: "rgba(0,0,0,0.05)",
                                                        }}
                                                    >
                                                        {getTypeIcon(file.content_file_type)}
                                                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                                            <Typography variant="caption" sx={{ fontWeight: 600, }} noWrap>
                                                                Task {fIndex + 1}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                                                {formatDate(file.createdAt)}
                                                            </Typography>
                                                        </Box>
                                                        <Chip
                                                            icon={
                                                                file.auto_approved ? (
                                                                    <AutoAwesomeIcon color="secondary"  sx={{ color: `${getStatusColor(task_status).color} !important`, }} />
                                                                ) : undefined
                                                            }
                                                            label={STATUS[(task_status as keyof typeof STATUS)]?.label}
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: getStatusColor(task_status).backgroundColor,
                                                                color: getStatusColor(task_status).color,
                                                                textTransform: "capitalize",
                                                            }}
                                                        />
                                                    </Box>
                                                )
                                            })}
                                            {submission?.course_tasks.length > 2 && (
                                                <Typography variant="caption" color="text.secondary" sx={{ textAlign: "center" }}>
                                                    +{submission.course_tasks.length - 2} more files
                                                </Typography>
                                            )}
                                        </Box>
                                    </Box>
                                    {comment &&
                                        <Box sx={{ mb: 2 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                                                Comments:
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical",
                                                }}
                                            >
                                                {comment}
                                            </Typography>
                                        </Box>

                                    }
                                    {/* Actions */}
                                    <Box sx={{ display: "flex", gap: 1, mt: "auto" }}>
                                        {(status === STATUS.in_review.value && (sectionData?.data?.task_count || 0) <= in_review_count) && (
                                            <>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    startIcon={approveCourseTaskLoader && saveTaskId === `${submission.id}-approved` ? <CircularProgress size={18} sx={{ mr: 1, color: "white" }} /> : <ThumbUp />}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSaveTaskId(`${submission.id}-approved`);
                                                        handleApproveTask("approved", submission.id)
                                                    }}
                                                    sx={{
                                                        backgroundColor: "#10b981",
                                                        "&:hover": { backgroundColor: "#059669" },
                                                        flex: 1,
                                                    }}
                                                >
                                                    Approve
                                                </Button>
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    startIcon={approveCourseTaskLoader && saveTaskId === `${submission.id}-rejected` ? <CircularProgress size={18} sx={{ mr: 1, color: "inherit" }} /> : <ThumbDown />}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSaveTaskId(`${submission.id}-rejected`);
                                                        handleApproveTask("rejected", submission.id)
                                                    }}
                                                    sx={{
                                                        borderColor: "#ef4444",
                                                        color: "#ef4444",
                                                        "&:hover": {
                                                            backgroundColor: "#ef4444",
                                                            color: "white",
                                                        },
                                                        flex: 1,
                                                    }}
                                                >
                                                    Reject
                                                </Button>
                                            </>
                                        )}
                                    </Box>
                                </Card>
                            </Grid>
                        )
                    })}
                    {!isPending && submissions.length === 0 && (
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
                                    No submissions found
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
            <CustomPagination<UserWithSectionTask>
                filteredData={submissions || []}
                page={page}
                limit={pageSize}
                total={totalCount || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Submissions"
                pageSizeOptions={[12, 24, 48, 96]}
            />
            {/* Submission Detail Modal */}
            <ViewUserSubmission sectionData={sectionData?.data} submissionDetailModalOpen={submissionDetailModalOpen} close={handleSubmissionDetailModalClose} selectedSubmission={selectedSubmission} />
        </Box >
    )
}
export default SubmittedTaskListing;
