import { useEffect, useRef, useState } from "react";
import { Avatar, Box, Button, Card, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Fade, Grid, IconButton, InputAdornment, List, ListItem, ListItemAvatar, ListItemText, Skeleton, TextField, Tooltip, Typography, useTheme } from "@mui/material";
import { useGetCourseList, useGetRequiredCourses, useUpdateRequiredCourses } from "@/services/course";
import { CourseDataType } from "@/services/course/types";
import { LEVELS, STATUS } from "@/util";

import Lock from "@mui/icons-material/Lock";
import Close from "@mui/icons-material/Close";
import Search from "@mui/icons-material/Search";
import AddCircle from "@mui/icons-material/AddCircle";
import ArrowUpward from "@mui/icons-material/ArrowUpward";
import CheckCircle from "@mui/icons-material/CheckCircle";
import RemoveCircle from "@mui/icons-material/RemoveCircle";
import ArrowDownward from "@mui/icons-material/ArrowDownward";

type Props = {
    requirementDialogOpen: boolean;
    setRequirementDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const DEFAULT_PAGE_SIZE = 12;
const CourseManagement = ({ requirementDialogOpen, setRequirementDialogOpen }: Props) => {
    const theme = useTheme()
    const [requiredCourses, setRequiredCourses] = useState<Partial<CourseDataType>[]>([]);
    const [availableCourses, setAvailableCourses] = useState<CourseDataType[]>([]);
    const [page, setPage] = useState(1)
    const [pageSize] = useState(DEFAULT_PAGE_SIZE)
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [searchTerm, setSearchTerm] = useState<string>();
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const { data, isPending } = useGetCourseList({ page, limit: pageSize, search: debouncedSearch, category: "", status: STATUS.active.value });
    const { mutate: updateRequiredCoursesHandler, isPending: saving } = useUpdateRequiredCourses({
        onSuccess: () => {
            setRequirementDialogOpen(false)
        }
    });
    
    const { data: requiredCoursesData, isPending: requiredCoursesLoading } = useGetRequiredCourses();

    useEffect(() => {
        setRequiredCourses(requiredCoursesData?.data || []);
    }, [JSON.stringify(requiredCoursesData)])

    useEffect(() => {
        if (searchTerm === undefined) return;
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            setAvailableCourses([]);
            setDebouncedSearch(searchTerm);
            setPage(1);
        }, 400)
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [searchTerm]);

    useEffect(() => {
        if (!data?.data?.length) return
        setAvailableCourses(prev => [...prev, ...(data?.data || [])]);
    }, [JSON.stringify(data?.data)])

    const loadMore = () => {
        if (availableCourses.length === data?.total) return
        setPage((prev) => prev + 1);
    }

    const handleMoveUp = (courseId: string) => {
        setRequiredCourses((prevCourses) => {
            const course = prevCourses.find((c) => c.id === courseId)
            if (!course || !course.required_order || course.required_order === 1) return prevCourses

            return prevCourses.map((c) => {
                if (c.id === courseId) {
                    return { ...c, required_order: c.required_order! - 1 }
                }
                if (c.required_order === (course.required_order || 0) - 1) {
                    return { ...c, required_order: c.required_order + 1 }
                }
                return c
            })
        })
    }

    const handleMoveDown = (courseId: string) => {
        setRequiredCourses((prevCourses) => {
            const course = prevCourses.find((c) => c.id === courseId)
            const maxOrder = Math.max(...prevCourses.filter((c) => c.level === LEVELS.starter).map((c) => c.required_order || 0))
            if (!course || !course.required_order || course.required_order === maxOrder) return prevCourses

            return prevCourses.map((c) => {
                if (c.id === courseId) {
                    return { ...c, required_order: c.required_order! + 1 }
                }
                if (c.required_order === (course?.required_order || 0) + 1) {
                    return { ...c, required_order: c.required_order - 1 }
                }
                return c
            })
        })
    }

    const handleToggleRequirement = (course: Partial<CourseDataType>, required: boolean) => {
        if (required) {
            setRequiredCourses((prev) => [...prev, { ...course, required_order: prev.length + 1, level: LEVELS.member }])
        } else {
            setRequiredCourses((prev) => prev.filter((coursedata) => coursedata.id !== course.id).map((coursedata, index) => ({ ...coursedata, required_order: index + 1 })))
        }
    }

    const handleSubmitForm = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        let parent_id: string | undefined = undefined;
        const prevRequiredCourses = requiredCoursesData?.data || [];
        const currentIds = new Set(requiredCourses.map(c => c.id));

        const removed = prevRequiredCourses
            .filter(p => !currentIds.has(p.id))
            .map(p => ({ ...p, level: undefined, parent_id: undefined, required_order: undefined }));

        const data = [...requiredCourses, ...removed].map((course) => {
            const value = {
                id: course.id,
                level: course.level,
                required_order: course.required_order,
                parent_id: course?.level ? parent_id : undefined,
            }
            parent_id = course.id;
            return value;
        });
        // console.log("Data", data);
        updateRequiredCoursesHandler(data);
    }
    return (
        <Dialog
            open={requirementDialogOpen}
            onClose={() => setRequirementDialogOpen(false)}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    minHeight: "80vh",
                },
            }}
        >
            <form onSubmit={handleSubmitForm}>
                <DialogTitle
                    sx={{
                        position: "sticky",
                        top: 0,
                        backgroundColor: "white",
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        borderBottom: "1px solid rgba(0, 0, 0, 0.12)",
                        zIndex: 10,
                    }}
                >
                    <Lock />
                    <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            Member Games
                        </Typography>
                        {/* <Typography variant="body2" sx={{ opacity: 0.9, fontSize: "0.875rem" }}> */}
                        {/*     Set mandatory games that new users must complete in order before accessing other content */}
                        {/* </Typography> */}
                    </Box>
                    <IconButton
                        onClick={() => setRequirementDialogOpen(false)}
                        sx={{
                            position: "absolute",
                            right: 8,
                            top: 8,
                            "&:hover": {
                                backgroundColor: "rgba(255, 255, 255, 0.1)",
                            },
                        }}
                    >
                        <Close />
                    </IconButton>
                </DialogTitle>

                <DialogContent sx={{ p: 0, background: "white", }}>
                    <Grid container sx={{ height: "100%" }}>
                        {/* Required Games List */}
                        <Grid size={{ xs: 12, md: 6 }} sx={{ borderRight: { md: "1px solid rgba(0, 0, 0, 0.12)" } }}>
                            <Box sx={{ p: 3 }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                    <CheckCircle sx={{ color: "#10b981" }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Game Sequence
                                    </Typography>
                                    <Chip
                                        label={`${requiredCourses.length} games`}
                                        size="small"
                                        sx={{
                                            background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                                            color: "white",
                                            fontWeight: 600,
                                        }}
                                    />
                                </Box>

                                {/* {requiredCourses.length > 0 && ( */}
                                {/*     <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}> */}
                                {/*         New users must complete these games in the exact order shown below. They cannot access the next */}
                                {/*         games until the previous one is completed. */}
                                {/*     </Alert> */}
                                {/* )} */}

                                {!requiredCoursesLoading && requiredCourses.length === 0 ? (
                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            py: 6,
                                            textAlign: "center",
                                        }}
                                    >
                                        <Lock sx={{ fontSize: 60, color: "text.disabled", mb: 2 }} />
                                        <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                                            No Required Games
                                        </Typography>
                                        <Typography variant="body2" color="text.disabled">
                                            Add games from the available list to create a learning path for new users
                                        </Typography>
                                    </Box>
                                ) : (
                                    <List sx={{ p: 0 }}>
                                        {!requiredCoursesLoading && requiredCourses?.sort((a, b) => a.required_order! - b.required_order!).map((course, index) => (
                                            <Fade in={true} timeout={300 + index * 100} key={course.id}>
                                                <Card
                                                    sx={{
                                                        mb: 2,
                                                        border: "2px solid #10b981",
                                                        borderRadius: 2,
                                                        transition: "all 0.3s ease",
                                                        "&:hover": {
                                                            transform: "translateY(-2px)",
                                                            boxShadow: "0 8px 25px rgba(16, 185, 129, 0.2)",
                                                        },
                                                    }}
                                                >
                                                    <ListItem sx={{ p: 2 }}
                                                        secondaryAction={
                                                            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                                                                <Tooltip title="Move Up">
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => handleMoveUp(course?.id || "")}
                                                                        disabled={course.required_order === 1}
                                                                        sx={{
                                                                            backgroundColor: "rgba(16, 185, 129, 0.1)",
                                                                            "&:hover": { backgroundColor: "rgba(16, 185, 129, 0.2)" },
                                                                        }}
                                                                    >
                                                                        <ArrowUpward sx={{ fontSize: 16 }} />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                <Tooltip title="Move Down">
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => handleMoveDown(course?.id || "")}
                                                                        disabled={course.required_order === requiredCourses.length}
                                                                        sx={{
                                                                            backgroundColor: "rgba(16, 185, 129, 0.1)",
                                                                            "&:hover": { backgroundColor: "rgba(16, 185, 129, 0.2)" },
                                                                        }}
                                                                    >
                                                                        <ArrowDownward sx={{ fontSize: 16 }} />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                <Tooltip title="Remove from Required">
                                                                    <IconButton
                                                                        size="small"
                                                                        disabled={saving}
                                                                        onClick={() => handleToggleRequirement(course, false)}
                                                                        sx={{
                                                                            backgroundColor: "rgba(239, 68, 68, 0.1)",
                                                                            color: "#ef4444",
                                                                            "&:hover": { backgroundColor: "rgba(239, 68, 68, 0.2)" },
                                                                        }}
                                                                    >
                                                                        <RemoveCircle sx={{ fontSize: 16 }} />
                                                                    </IconButton>
                                                                </Tooltip>
                                                            </Box>
                                                        }>
                                                        <Box
                                                            sx={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                                width: 40,
                                                                height: 40,
                                                                borderRadius: "50%",
                                                                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                                                                color: "white",
                                                                fontWeight: 700,
                                                                fontSize: "1.1rem",
                                                                mr: 2,
                                                            }}
                                                        >
                                                            {index + 1}
                                                        </Box>
                                                        <ListItemAvatar>
                                                            <Avatar src={course.thumbnail} variant="rounded" sx={{ width: 50, height: 50 }} />
                                                        </ListItemAvatar>
                                                        <ListItemText
                                                            primary={
                                                                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                                                                    {course.title}
                                                                </Typography>
                                                            }
                                                            secondary={
                                                                <Box>
                                                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                                                        by {course?.creator?.display_name || "-"}
                                                                    </Typography>
                                                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                                        <Chip label={course.category?.title} size="small" variant="outlined" />
                                                                    </Box>
                                                                </Box>
                                                            }
                                                            slotProps={{
                                                                secondary: {
                                                                    component: 'div'
                                                                },
                                                                primary: {
                                                                    component: "div"
                                                                }
                                                            }}
                                                        />
                                                    </ListItem>
                                                </Card>
                                            </Fade>
                                        ))}
                                    </List>
                                )}
                                {requiredCoursesLoading && [...Array(1)].map((_, i) => (
                                    <CourseCardSkeleton key={i} />
                                ))}
                            </Box>
                        </Grid>

                        {/* Available Games */}
                        <Grid size={{ xs: 12, md: 6 }}>
                            <Box sx={{ p: 3 }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                    <AddCircle sx={{ color: "#667eea" }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Available Games
                                    </Typography>
                                    <Chip
                                        label={`${data?.total || 0} games`}
                                        size="small"
                                        sx={{
                                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                            color: "white",
                                            fontWeight: 600,
                                        }}
                                    />
                                </Box>
                                <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", mb: 3 }}>
                                    <TextField
                                        fullWidth
                                        placeholder="Search games..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <Search color="action" />
                                                    </InputAdornment>
                                                ),
                                            }
                                        }}
                                        sx={{
                                            minWidth: 300,
                                            "& .MuiOutlinedInput-root": {
                                                borderRadius: 3,
                                                backgroundColor: "background.paper",
                                            },
                                        }}
                                    />
                                </Box>
                                <List sx={{ p: 0 }}>
                                    {availableCourses.map((course, index) => {
                                        const required = requiredCourses.map((course) => course.id).includes(course.id)
                                        return (
                                            <Fade in={true} timeout={300 + index * 100} key={course.id + index}>
                                                <Card
                                                    sx={{
                                                        mb: 2,
                                                        border: "1px solid rgba(0, 0, 0, 0.12)",
                                                        borderRadius: 2,
                                                        transition: "all 0.3s ease",
                                                        "&:hover": {
                                                            transform: "translateY(-2px)",
                                                            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
                                                            borderColor: "#667eea",
                                                        },
                                                    }}
                                                >
                                                    <ListItem sx={{ p: 2 }} secondaryAction={
                                                        <Tooltip title="Add to Required Games">
                                                            <IconButton
                                                                onClick={() => handleToggleRequirement(course, !required)}
                                                                disabled={saving}
                                                                sx={{
                                                                    background: required ? theme.palette.success.main : theme.palette.primary.main,
                                                                    color: "white",
                                                                    "&:hover": {
                                                                        transform: "scale(1.1)",
                                                                    },
                                                                    transition: "all 0.3s ease",
                                                                }}
                                                            >
                                                                {required ? <CheckCircle sx={{ fontSize: 16, color: "white" }} /> : <AddCircle />}
                                                            </IconButton>
                                                        </Tooltip>
                                                    }>
                                                        <ListItemAvatar>
                                                            <Avatar src={course.thumbnail} variant="rounded" sx={{ width: 50, height: 50 }} />
                                                        </ListItemAvatar>
                                                        <ListItemText
                                                            primary={
                                                                <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                                                                    {course.title}
                                                                </Typography>
                                                            }
                                                            secondary={
                                                                <Box>
                                                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                                                        by {course.creator.display_name}
                                                                    </Typography>
                                                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                                        <Chip label={course?.category?.title} size="small" variant="outlined" />
                                                                    </Box>
                                                                </Box>
                                                            }
                                                            slotProps={{
                                                                secondary: {
                                                                    component: 'div'
                                                                },
                                                                primary: {
                                                                    component: "div"
                                                                }
                                                            }}
                                                        />
                                                    </ListItem>
                                                </Card>
                                            </Fade>
                                        )
                                    })}
                                    {(availableCourses?.length !== 0 && (data?.total || 0) > availableCourses.length) &&
                                        <Button
                                            variant="outlined"
                                            startIcon={<AddCircle />}
                                            fullWidth
                                            disabled={isPending}
                                            onClick={loadMore}
                                            sx={{
                                                borderRadius: 3,
                                                px: 3,
                                                py: 1.5,
                                                textTransform: "none",
                                                fontWeight: 600,
                                                boxShadow: "0 8px 32px rgba(102, 126, 234, 0.3)",
                                                "&:hover": {
                                                    transform: "translateY(-2px)",
                                                    boxShadow: "0 12px 40px rgba(102, 126, 234, 0.4)",
                                                },
                                                transition: "all 0.3s ease",
                                            }}
                                        >
                                            Load More...
                                        </Button>}
                                </List>
                                {isPending && [...Array(1)].map((_, i) => (
                                    <CourseCardSkeleton key={i} />
                                ))}
                                {!isPending && availableCourses.length === 0 && (
                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            py: 6,
                                            textAlign: "center",
                                        }}
                                    >
                                        <CheckCircle sx={{ fontSize: 60, color: "text.disabled", mb: 2 }} />
                                        <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                                            No games available
                                        </Typography>
                                    </Box>
                                )}
                            </Box>
                        </Grid>
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ p: 3, pt: 3, background: "white", position: "sticky", bottom: 0, }}>
                    <Box sx={{ display: "flex", alignItems: "ceneer", gap: 2, width: "100%", justifyContent: "space-between" }}>
                        <Typography variant="body2" color="text.secondary">
                            {requiredCourses.length > 0
                                ? `New users will complete ${requiredCourses.length} required games before accessing other content`
                                : ""}
                        </Typography>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={saving}
                            sx={{
                                borderRadius: 2,
                                px: 4,
                                py: 1,
                                textTransform: "none",
                                fontWeight: 600,
                                "&:hover": {
                                    transform: "translateY(-1px)",
                                    boxShadow: "0 8px 25px rgba(102, 126, 234, 0.3)",
                                },
                                transition: "all 0.3s ease",
                            }}
                        >
                            {saving && <CircularProgress size={20} color='info' sx={{ mr: 1 }} />}
                            Save Learning Path
                        </Button>
                    </Box>
                </DialogActions>
            </form>
        </Dialog >
    )
}

export default CourseManagement;


export const CourseCardSkeleton: React.FC = () => {
    return (
        <Card
            sx={{
                mb: 2,
                border: "1px solid rgba(0, 0, 0, 0.12)",
                borderRadius: 2,
                p: 2,
            }}
        >
            <ListItem
                disableGutters
            >
                {/* Thumbnail */}
                <ListItemAvatar>
                    <Avatar
                        variant="rounded"
                        sx={{ width: 50, height: 50, bgcolor: "grey.200" }}
                    >
                        <Skeleton variant="rectangular" width={50} height={50} />
                    </Avatar>
                </ListItemAvatar>

                {/* Text Section */}
                <ListItemText
                    primary={
                        <Skeleton
                            variant="text"
                            width="70%"
                            height={20}
                            sx={{ mb: 1 }}
                        />
                    }
                    secondary={
                        <Box>
                            <Skeleton variant="text" width="40%" height={16} />
                            <Skeleton
                                variant="rounded"
                                width={60}
                                height={24}
                                sx={{ mt: 1, borderRadius: "12px" }}
                            />
                        </Box>
                    }
                    slotProps={{
                        secondary: {
                            component: 'div'
                        },
                        primary: {
                            component: "div"
                        }
                    }}
                />
            </ListItem>
        </Card>
    );
};
