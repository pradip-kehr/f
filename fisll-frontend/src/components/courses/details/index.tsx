import type React from "react";
import { useEffect, useState } from "react";
import { Box, Typography, Card, CardContent, Button, Chip, Avatar, IconButton, Grid, Menu, MenuItem, Accordion, AccordionSummary, AccordionDetails, CircularProgress, List, Tabs, useTheme, Tab } from "@mui/material";
import { AddModuleDialog } from "./AddModuleDialog";
import { useNavigate, useParams } from "react-router";
import { useDeleteCourseModule, useDeleteSection, useGetCourseById, useGetCourseModule } from "@/services/course";
import { CourseDataType, CourseModuleDataType, ModuleSectionDataType } from "@/services/course/types";
import { AddCourseDialog } from "../AddCourseDialog";
import { formatDate, getStatusColor, STATUS } from "@/util";
import SectionListing from "./section-listing";
import { capitalize } from "@thirteen-13/string-utility";
import { AddContentDialog } from "../module/AddContentDialog";
import { Question, SectionData } from "@/services/quiz/type";
import UploadSectionTile from "./upload-section-tile";
import CourseDetailsSkeleton from "./detail-loader";
import MeetingParticipants from "./meeting-participants";
import VideoPlayer from "@/components/reel/video-dialog";
import AudioPlayer from "@/components/common/audio-palyer";
import Subscribers from "./Subscribers";
import DeleteCourseModel from "./DeleteCourseModal";

import Add from "@mui/icons-material/Add"
import Edit from "@mui/icons-material/Edit"
import Delete from "@mui/icons-material/Delete"
import School from "@mui/icons-material/School"
import Person from "@mui/icons-material/Person"
import MoreVert from "@mui/icons-material/MoreVert"
import ArrowBack from "@mui/icons-material/ArrowBack"
import PlayCircle from "@mui/icons-material/PlayCircle"
import ExpandMore from "@mui/icons-material/ExpandMore"
import Visibility from "@mui/icons-material/Visibility"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import ViewModuleIcon from "@mui/icons-material/ViewModule"
import DragIndicator from "@mui/icons-material/DragIndicator"
import { Description } from "@mui/icons-material";
import Discussions from "./discussion/Discussions";
import { queryClient } from "@/hooks/queryClient";
// import ReviewsIcon from '@mui/icons-material/Reviews';

export type UploadingSection = Omit<SectionData, "questions"> & {
    file?: File;
    uploadSectionUrl?: string;
    questions?: (Omit<Question, "question_options"> & { question_options?: string })[];
    hash?: string;
};

const COURSE_TABS = {
    game_modules: "game_modules",
    subscribers: "subscribers",
    discussion: "discussion",
}

type CourseModuleWithPendingSection = CourseModuleDataType & { uploadingSection?: UploadingSection[] };
export const CourseDetailPage = () => {
    const theme = useTheme();
    const [modules, setModules] = useState<CourseModuleWithPendingSection[]>([]);
    const [uploadingSection, setUploadingSection] = useState<{ [key: string]: UploadingSection[] }>({});
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [selectedModule, setSelectedModule] = useState<CourseModuleDataType>();
    const [addModuleOpen, setAddModuleOpen] = useState(false);
    const [expandedModule, setExpandedModule] = useState<string | false>("0");
    const [course, setCourse] = useState<CourseDataType>();
    const [editCourseOpen, setEditCourseOpen] = useState(false);
    const [stats, setStats] = useState<{ total_modules: number; active_modules: number; total_content: number; total_xp: number }>({ total_modules: 0, active_modules: 0, total_content: 0, total_xp: 0 });
    const { id: courseId, course_tab } = useParams<{ id: string, course_tab: string }>();
    const navigate = useNavigate();
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);
    const { data: courseData, isPending: isCoursePending } = useGetCourseById(courseId || "");
    const [addContentOpen, setAddContentOpen] = useState(false);
    const [selectedContent, setSelectedContent] = useState<ModuleSectionDataType>();
    const [videoDetails, setVideoDetails] = useState<{ name: string; video_sign_url: string }>();
    const [participantsModalOpen, setParticipantsModalOpen] = useState(false);
    const [isAudioPlayerOpen, setIsAudioPlayerOpen] = useState(false);
    // const [course_tab, setCurrentTab] = useState(course_tab);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const { data: courseModuleData, isPending: isCourseModulePending } = useGetCourseModule({ course_id: courseId || "", page: 1, pageSize: 9999, search: "" });
    const { mutate: deleteCourseModule, isPending: deleteCourseModuleLoader } = useDeleteCourseModule(() => {
        handleMenuClose();
    });
    const { mutate: deleteSection, isPending: deleteSectionLoader } = useDeleteSection({
        onSuccess: () => {
            handleMenuCloseContent();
        },
        course_id: courseId || "",
    });
    const [anchorElContent, setAnchorElContent] = useState<null | HTMLElement>(null);
    useEffect(() => {
        if (courseModuleData?.data?.length) {
            setStats({
                total_modules: courseModuleData?.total || 0,
                total_content: courseModuleData?.data?.reduce((prev, curr) => prev + curr.sections?.length || 0, 0) || 0,
                active_modules: courseModuleData?.data?.filter((module) => module.status === STATUS.active.value).length || 0,
                total_xp: courseModuleData?.data?.reduce((prev, curr) => prev + curr.xp || 0, 0) || 0,
            });
        }
    }, [JSON.stringify(courseModuleData)]);
    const handleParticipantsModalClose = () => {
        setParticipantsModalOpen(false);
        setSelectedContent(undefined);
    };
    const handleContentMenuClick = (event: React.MouseEvent<HTMLElement>, content: ModuleSectionDataType) => {
        event.stopPropagation();
        setAnchorElContent(event.currentTarget);
        setSelectedContent(content);
    };
    const handleMenuCloseContent = () => {
        setAddContentOpen(false);
        setSelectedContent(undefined);
        setAnchorElContent(null);
    };
    useEffect(() => {
        setCourse(courseData?.data || undefined);
    }, [JSON.stringify(courseData)]);
    useEffect(() => {
        setModules(courseModuleData?.data || []);
    }, [JSON.stringify(courseModuleData)]);
    const handleModuleMenuClick = (event: React.MouseEvent<HTMLElement>, module: CourseModuleDataType) => {
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
        setSelectedModule(module);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleAccordionChange = (panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
        setExpandedModule(isExpanded ? panel : false);
    };
    const addCourseSections = (data: UploadingSection) => {
        setUploadingSection((prev) => {
            return {
                ...prev,
                [data?.module_id]: [
                    ...(prev?.[data?.module_id] || []),
                    {
                        ...data,
                        id: `${(prev?.[data?.module_id]?.length || 0) + 1}`,
                    },
                ],
            };
        });
    };
    const removeUploadContent = (section_id: string, module_id: string) => {
        setUploadingSection((prev) => {
            return {
                ...prev,
                [module_id]: [...(prev?.[module_id].filter((section) => section.id !== section_id) || [])],
            };
        });
    };
    const handleDeleteModalClose = () => {
        setIsDeleteConfirmOpen(false);
        // navigate(`/games`);
    };
    if (isCoursePending) return <CourseDetailsSkeleton />;
    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "background.default" }}>
            {/* Header */}
            <Card
                sx={{
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    color: "white",
                    p: 3,
                }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 3, justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                        <IconButton onClick={() => navigate("/games")} sx={{ color: "white", mr: 2 }}>
                            <ArrowBack />
                        </IconButton>
                        <Typography variant="h4" sx={{ fontWeight: 700 }}>
                            Game Details
                        </Typography>
                    </Box>
                    <Box sx={{ display: "flex" }}>
                        <IconButton
                            onClick={() => {
                                setIsDeleteConfirmOpen(true);
                            }}>
                            <Delete color="error" sx={{ fontSize: 27 }} />
                        </IconButton>
                        <IconButton
                            onClick={() => {
                                setCourse(courseData?.data || undefined);
                                setEditCourseOpen(true);
                            }}
                            sx={{ color: "white", fontSize: 27 }}>
                            <Edit />
                        </IconButton>
                    </Box>
                </Box>
                <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 8 }}>
                        <Box sx={{ display: "flex", mb: 2 }}>
                            <Avatar src={course?.creator?.profile_url || "./default-avatar.png"} sx={{ width: 60, height: 60, mr: 2 }} />
                            <Box>
                                <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                                    {course?.title || "No title"}
                                </Typography>
                                {course?.creator?.first_name && course?.creator?.last_name && (
                                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                                        by {course?.creator?.first_name} {course?.creator?.last_name}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                        <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
                            {course?.description || ""}
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                            {course?.category?.title && <Chip label={course?.category?.title} sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }} />}
                            {course?.is_active && <Chip label={course?.is_active || ""} sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white", textTransform: "capitalize" }} />}
                            {/* <Chip
                                label={`${course?.xp_required || "0"} XP required`}
                                sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }}
                            /> */}
                            {/* XP & Students */}
                            {course?.gamification_level?.id && <Chip label={course.gamification_level.name || ""} sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }} />}
                            {course?.gamification_badge?.id && (
                                <Chip
                                    avatar={<Avatar alt={course.gamification_badge.title} src={course.gamification_badge.image} sx={{ "&.MuiChip-avatar": { width: 17, height: 17 } }} />}
                                    label={course.gamification_badge.title || ""}
                                    sx={{
                                        backgroundColor: "rgba(255,255,255,0.2)",
                                        color: "white",
                                    }}
                                />
                            )}
                            {course?.gamification_title?.id && <Chip label={course.gamification_title.name || ""} sx={{ backgroundColor: "rgba(255,255,255,0.2)", color: "white" }} />}
                        </Box>
                    </Grid>
                    <Grid
                        size={{ xs: 12, md: 4 }}
                        sx={{ position: "relative" }}
                        onClick={() => {
                            if (!course?.video_url || course?.internal_process_status !== STATUS.complete.value) return;
                            setVideoDetails({
                                name: course?.title || "",
                                video_sign_url: course?.video_url || "",
                            });
                            setIsVideoPlayerOpen(true);
                        }}>
                        {course?.thumbnail && (
                            <img
                                src={course?.thumbnail || ""}
                                alt={course?.title || ""}
                                style={{
                                    width: "100%",
                                    height: 200,
                                    objectFit: "cover",
                                    borderRadius: 12,
                                }}
                            />
                        )}
                        {course?.video_url && (
                            <>
                                {course?.internal_process_status !== STATUS.complete.value && (
                                    <Chip
                                        label={course?.internal_process_status}
                                        size="small"
                                        sx={{
                                            color: getStatusColor(course?.internal_process_status).color,
                                            backgroundColor: getStatusColor(course?.internal_process_status).backgroundColor,
                                            fontWeight: 600,
                                            position: "absolute",
                                            top: 6,
                                            right: 5,
                                            textTransform: "capitalize",
                                        }}
                                    />
                                )}
                                <PlayCircle
                                    sx={{
                                        fontSize: 48,
                                        position: "absolute",
                                        top: "50%",
                                        color: "white",
                                        left: "50%",
                                        transform: "translate(-50%, -50%)",
                                        cursor: "pointer",
                                    }}
                                />
                            </>
                        )}
                    </Grid>
                </Grid>
            </Card>

            <Box sx={{ p: 3 }}>
                {/* Stats Cards */}
                <Grid container spacing={3} sx={{ mb: 4 }}>
                    {[
                        { label: "Total Modules", value: stats.total_modules, icon: <School />, color: "#667eea" },
                        { label: "Active", value: stats.active_modules, icon: <Visibility />, color: "#10b981" },
                        { label: "Total Content", value: stats.total_content, icon: <PlayCircle />, color: "#f59e0b" },
                        { label: "Total XP Reward", value: stats.total_xp, icon: <EmojiEvents />, color: "#ef4444" },
                    ].map((stat, index) => (
                        <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index}>
                            <Card
                                sx={{
                                    background: `linear-gradient(135deg, ${stat.color}15 0%, ${stat.color}08 100%)`,
                                    border: `1px solid ${stat.color}20`,
                                    borderRadius: 3,
                                }}>
                                <CardContent sx={{ p: 2 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <Box>
                                            <Typography variant="h5" sx={{ fontWeight: 700, color: stat.color }}>
                                                {stat.value}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                {stat.label}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ color: stat.color }}>{stat.icon}</Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
                    <Tabs
                        value={![COURSE_TABS.subscribers, COURSE_TABS.discussion].includes(course_tab || "") ? COURSE_TABS.game_modules : course_tab}
                        onChange={(_, newValue) => {
                            if ([COURSE_TABS.subscribers, COURSE_TABS.discussion].includes(newValue)) {
                                navigate(`/games/${courseId || ""}/${newValue}`)
                            } else {
                                navigate(`/games/${courseId || ""}/game_modules`);
                            }
                        }}
                        sx={{
                            display: "inline",
                            borderRadius: "12px 12px 0 0",
                            "& .MuiTabs-flexContainer": {
                                gap: 1,
                                p: 1,
                            },
                            "& .MuiTab-root": {
                                minHeight: 48,
                                textTransform: "none",
                                fontWeight: 500,
                                borderRadius: 2,
                                color: theme.palette.text.secondary,
                                transition: "all 0.2s ease-in-out",
                                "&:hover": {
                                    backgroundColor: theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                                    color: theme.palette.text.primary,
                                },
                                "&.Mui-selected": {
                                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                    color: theme.palette.primary.main,
                                    fontWeight: 600,
                                    boxShadow: theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                    border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                                },
                            },
                            "& .MuiTabs-indicator": {
                                display: "none", // Hide the default indicator since we're using contained style
                            },
                        }}>
                        <Tab value={COURSE_TABS.game_modules} label="Game Modules" icon={<ViewModuleIcon />} iconPosition="start" />
                        <Tab value={COURSE_TABS.subscribers} label="Subscribers" icon={<Person />} iconPosition="start" />
                        <Tab value={COURSE_TABS.discussion} label="Discussion" icon={<Description />} iconPosition="start" onClick={() => {
                            queryClient.invalidateQueries({ queryKey: ["useGetForumsList", { courseId: courseId || "" }] })
                        }} />
                    </Tabs>
                    {/* Modules Section */}
                    {![COURSE_TABS.subscribers, COURSE_TABS.discussion].includes(course_tab || "") && (
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={() => {
                                setSelectedModule(undefined);
                                setAddModuleOpen(true);
                            }}
                            sx={{
                                borderRadius: 2,
                            }}>
                            Add Module
                        </Button>
                    )}
                </Box>

                {/* Modules List */}
                {![COURSE_TABS.subscribers, COURSE_TABS.discussion].includes(course_tab || "") && (
                    <Box>
                        {isCourseModulePending && <CircularProgress size={15} color="inherit" sx={{ mr: 1 }} />}
                        {!isCourseModulePending &&
                            modules?.map((module, index) => (
                                <Accordion
                                    component="div"
                                    key={module.id}
                                    expanded={expandedModule === module.id}
                                    onChange={handleAccordionChange(module.id)}
                                    sx={{
                                        mb: 2,
                                        borderRadius: 3,
                                        "&:before": { display: "none" },
                                        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
                                    }}>
                                    <AccordionSummary
                                        component="div"
                                        expandIcon={<ExpandMore />}
                                        sx={{
                                            borderRadius: 3,
                                            "&.Mui-expanded": {
                                                borderBottomLeftRadius: 0,
                                                borderBottomRightRadius: 0,
                                            },
                                        }}>
                                        <Box sx={{ display: "flex", alignItems: "center", width: "100%", pr: 2 }}>
                                            <DragIndicator sx={{ color: "text.disabled", mr: 2 }} />
                                            <Box sx={{ flex: 1 }}>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                                        {index + 1}. {module?.title || ""}
                                                    </Typography>
                                                    <Chip label={capitalize(module?.status || "")} size="small" sx={{ backgroundColor: getStatusColor(module.status).backgroundColor, color: getStatusColor(module.status).color }} />
                                                    <Chip label={`+${module?.xp || 0} XP`} size="small" sx={{ backgroundColor: "#10b981", color: "white" }} />
                                                </Box>
                                                <Typography variant="body2" color="text.secondary" sx={{
                                                    display: "-webkit-box",
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden",
                                                    WebkitLineClamp: 2,
                                                }}>
                                                    {module.description}
                                                </Typography>
                                                <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {module?.sections?.length || 0} Sections
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        latest update: {formatDate(module?.updatedAt)}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                                                <Button
                                                    variant="outlined"
                                                    sx={{ display: { xs: "none", sm: "flex" } }}
                                                    startIcon={<Add />}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedModule(module);
                                                        setSelectedContent(undefined);
                                                        setAddContentOpen(true);
                                                    }}>
                                                    Content
                                                </Button>
                                                <IconButton onClick={(e) => handleModuleMenuClick(e, module)} sx={{ ml: 2 }}>
                                                    <MoreVert />
                                                </IconButton>
                                            </Box>
                                        </Box>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <Box sx={{ pl: 4 }}>
                                            {uploadingSection[module.id]?.length > 0 && (
                                                <List sx={{ pt: 0 }}>
                                                    {uploadingSection[module.id]?.map((section, index) => {
                                                        return <UploadSectionTile key={index} section={section} removeUploadContent={removeUploadContent} />;
                                                    })}
                                                </List>
                                            )}
                                            {/* {(module?.uploadingSection?.length || 0) > 0 && ( */}
                                            {/*     <List sx={{ pt: 0 }}> */}
                                            {/*         {module?.uploadingSection?.map((section, index) => { */}
                                            {/*             return ( */}
                                            {/*                 <UploadSectionTile key={index} section={section} removeUploadContent={removeUploadContent} /> */}
                                            {/*             ) */}
                                            {/*         })} */}
                                            {/*     </List> */}
                                            {/* )} */}
                                            <SectionListing setVideoDetails={setVideoDetails} setIsAudioPlayerOpen={setIsAudioPlayerOpen} setIsVideoPlayerOpen={setIsVideoPlayerOpen} setSelectedContent={setSelectedContent} sections={module?.sections || []} module_id={module.id} handleContentMenuClick={handleContentMenuClick} setParticipantsModalOpen={setParticipantsModalOpen} />
                                            {!module?.sections?.length && !module?.uploadingSection?.length && (
                                                <Box
                                                    sx={{
                                                        textAlign: "center",
                                                        py: 4,
                                                        border: "2px dashed",
                                                        borderColor: "divider",
                                                        borderRadius: 2,
                                                    }}>
                                                    {/* <PlayCircle sx={{ fontSize: 48, color: "text.disabled", mb: 1 }} /> */}
                                                    <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                                                        No content added yet
                                                    </Typography>
                                                </Box>
                                            )}
                                        </Box>
                                    </AccordionDetails>
                                </Accordion>
                            ))}
                    </Box>
                )}
                {course_tab === COURSE_TABS.subscribers && <Subscribers />}
                {/* Empty State */}
                {modules.length === 0 && (
                    <Box
                        sx={{
                            textAlign: "center",
                            py: 8,
                            border: "2px dashed",
                            borderColor: "divider",
                            borderRadius: 3,
                        }}>
                        <School sx={{ fontSize: 80, color: "text.disabled", mb: 2 }} />
                        <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                            No modules created yet
                        </Typography>
                        <Typography variant="body2" color="text.disabled" sx={{ mb: 3 }}>
                            Start building your course by adding the first module
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={() => setAddModuleOpen(true)}
                            sx={{
                                borderRadius: 2,
                            }}>
                            Add First Module
                        </Button>
                    </Box>
                )}
                {course_tab === COURSE_TABS.discussion && <Discussions />}
            </Box>

            {/* Context Menu */}
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
                <MenuItem
                    onClick={() => {
                        setAddModuleOpen(true);
                        handleMenuClose();
                    }}>
                    <Edit sx={{ mr: 1 }} />
                    Edit Module
                </MenuItem>
                {/* <MenuItem
                    onClick={() => {
                        navigate(`/games/${selectedModule?.id}/reviews`);
                    }}>
                    <ReviewsIcon sx={{ mr: 1 }} />
                    View Reviews
                </MenuItem> */}
                <MenuItem
                    sx={{ display: { xs: "flex", sm: "none" } }}
                    onClick={() => {
                        setAddContentOpen(true);
                    }}>
                    <Add sx={{ mr: 1 }} />
                    Add Content
                </MenuItem>
                <MenuItem
                    onClick={() => {
                        if (!selectedModule) return;
                        deleteCourseModule(selectedModule?.id);
                    }}
                    sx={{ color: "error.main" }}
                    disabled={!selectedModule || deleteCourseModuleLoader}>
                    {deleteCourseModuleLoader ? <CircularProgress size={15} color="inherit" sx={{ mr: 1 }} /> : <Delete sx={{ mr: 1 }} />}
                    Delete Module
                </MenuItem>
            </Menu>

            <Menu anchorEl={anchorElContent} open={Boolean(anchorElContent)} onClose={handleMenuCloseContent}>
                {selectedContent?.status !== STATUS.processing.value && (
                    <MenuItem
                        onClick={() => {
                            setAddContentOpen(true);
                        }}>
                        <Edit sx={{ mr: 1 }} />
                        Edit Content
                    </MenuItem>
                )}
                {/* <MenuItem onClick={handleMenuCloseContent}>
                    <Visibility sx={{ mr: 1 }} />
                    Preview
                </MenuItem> */}
                <MenuItem onClick={() => (deleteSectionLoader ? null : deleteSection(selectedContent?.id || ""))} sx={{ color: "error.main" }}>
                    {deleteSectionLoader ? <CircularProgress size={15} color="inherit" sx={{ mr: 1 }} /> : <Delete sx={{ mr: 1 }} />}
                    Delete Content
                </MenuItem>
            </Menu>
            {/* Add Module Dialog */}
            {
                addModuleOpen && (
                    <AddModuleDialog
                        open={addModuleOpen}
                        onClose={() => {
                            setSelectedModule(undefined);
                            setAddModuleOpen(false);
                        }}
                        courseModule={selectedModule}
                    />
                )
            }
            {editCourseOpen && <AddCourseDialog open={editCourseOpen} onClose={() => setEditCourseOpen(false)} course={course} />}
            {
                addContentOpen && (
                    <AddContentDialog
                        open={addContentOpen}
                        onClose={() => {
                            handleMenuCloseContent();
                        }}
                        module_id={selectedModule?.id || ""}
                        selectedContent={selectedContent || null}
                        addCourseSections={addCourseSections}
                    />
                )
            }
            {participantsModalOpen && <MeetingParticipants participantsModalOpen={participantsModalOpen} handleParticipantsModalClose={handleParticipantsModalClose} selectedMeeting={selectedContent} />}
            <VideoPlayer isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={videoDetails} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
            <AudioPlayer open={isAudioPlayerOpen} onClose={() => setIsAudioPlayerOpen(false)} details={{ name: selectedContent?.title, source: selectedContent?.source }} />
            <DeleteCourseModel isDeleteConfirmOpen={isDeleteConfirmOpen} handleDeleteModalClose={handleDeleteModalClose} selectedCourse={course} />
        </Box >
    );
};
