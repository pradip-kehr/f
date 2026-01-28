import { useState, useEffect } from "react"
import { FormProvider, useForm } from "react-hook-form";

import { CourseCardSkeleton } from "@/components/courses/course-management";
import { ReelFormData } from "@/components/reel/add/AddEditModal";
import CreateReelFields from "@/components/reel/add/create-reel-fields";

import useDebounce from "@/hooks/useDebounce";
import { useVideoDetail } from "@/hooks/useVideoDetail";

import { ChallengeType } from "@/services/challenges/type";
import { REEL_STATUS, REEL_VISIBILITY, ReelDataType, SaveReelType, UploadState } from "@/services/reel/type"
import { useGenerateReelUploadUrl, useGetReelsWithoutChallenge, useUpdateReelChallenge, } from "@/services/reel";

import { formatDuration, getStatusColor, STATUS, } from "@/util";
import { alpha, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Collapse, Divider, Grid, IconButton, InputAdornment, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Paper, Tab, Tabs, TextField, Typography, useTheme } from "@mui/material"

import Close from "@mui/icons-material/Close"
import SearchIcon from "@mui/icons-material/Search";
import UploadIcon from "@mui/icons-material/Upload";
import PersonIcon from "@mui/icons-material/Person";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ExpandLessIcon from "@mui/icons-material/ExpandLess"
import ExpandMoreIcon from "@mui/icons-material/ExpandMore"
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import VideoLibraryIcon from "@mui/icons-material/VideoLibrary";

type Props = {
    challengeData?: ChallengeType;
    handleBack: () => void;
    onClose: () => void;
    setReelUploads: React.Dispatch<React.SetStateAction<UploadState[]>>
    cancelButtonName?: string;
}
const ChallangeReelDetail = ({ cancelButtonName, challengeData, setReelUploads, onClose }: Props) => {
    const theme = useTheme();
    const [selectedReel, setSelectedReel] = useState<Partial<ReelDataType> | null>(null)
    const [reelSearchQuery, setReelSearchQuery] = useState("");
    const [reelSearchOpen, setReelSearchOpen] = useState(false)
    const [reelTabValue, setReelTabValue] = useState(0)
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [reels, setReels] = useState<ReelDataType[]>([]);
    const debouncedSearch = useDebounce(reelSearchQuery, 500, () => {
        setReels([]);
        setPage(1);
    });
    const { data: reelsData, isPending: reelLoading } = useGetReelsWithoutChallenge({ page, pageSize, status: "all", search: debouncedSearch, });
    const { mutate: updateReelChallengeHandler, isPending: updateReelChallengeLoading } = useUpdateReelChallenge(() => {
        onClose();
    });
    const [uploadFile, setUploadFile] = useState<{ file?: File, hash?: string }>();
    const { duration, isFetching } = useVideoDetail(uploadFile?.file);
    const formMethods = useForm<ReelFormData>({
        defaultValues: {
            id: "",
            name: "",
            description: "",
            category: "",
            videoUrl: "",
            tags: [],
            status: REEL_STATUS.active.value,
            visibility: REEL_VISIBILITY.public.value,
        },
    });
    const {
        control,
        handleSubmit,
        formState: { errors, },
    } = formMethods;
    const { mutateAsync: generateVideoUploadUrl, data: s3VideoUploadUrl, isPending: generateSignUrlLoader } = useGenerateReelUploadUrl();
    // const { mutateAsync: saveReelData, isPending: saveReelLoading } = useSaveReelData(() => {
    //     onClose();
    // });

    useEffect(() => {
        setReels(prev => {
            const reponse = reelsData?.data || [];
            // console.log(reponse, "reelsData");
            return [...prev, ...(reponse || [])];
        });
    }, [JSON.stringify(reelsData)]);
    const handleReelSelect = (reel: Partial<ReelDataType>) => {
        setSelectedReel(reel);
    }
    const submit = (data: ReelFormData) => {

        if (selectedReel?.id && challengeData?.id) {
            updateReelChallengeHandler({ reel_id: selectedReel?.id, challenge_id: challengeData?.id, challenge_tag: challengeData?.tags || "" });
        } else if (uploadFile?.file) {
            const uniqueChallengeTags = (challengeData?.tags || "")?.split(",")?.filter(
                tag => !data?.tags.map(v => v.startsWith("#") ? v : `#${v}`).includes(tag.startsWith("#") ? tag : `#${tag}`)
            );
            const reel_data: SaveReelType = {
                videoUrl: s3VideoUploadUrl?.file_path || "",
                category: data?.category || "",
                description: data?.description || "",
                name: data?.name || "",
                tags: `${[...(data?.tags || []), ...uniqueChallengeTags].join(",")}`,
                duration: duration || 0,
                challenge_id: challengeData?.id || "",
                is_challenge: true,
                visibility: data?.visibility || REEL_VISIBILITY.public.value,
            }
            // saveReelData(reel_data).then((res) => {
            // if (res && uploadFile?.file) {
            setReelUploads(prev => ([
                ...prev,
                {
                    id: challengeData?.id || "",
                    ...reel_data,
                    file: uploadFile?.file!,
                    hash: uploadFile?.hash || "",
                    progress: 0,
                    status: "uploading",
                    speed: 0,
                    timeRemaining: 0,
                    videoUploadUrl: s3VideoUploadUrl?.signedUrl || "",
                    duration: duration || 0,
                    error: "",
                }
            ]));
            onClose();
            // }
            // }).catch((error) => {
            //     console.error("Error", error)
            // });
        }
    }
    const loadMore = () => {
        setPage((prev) => prev + 1);
    }
    return (
        <FormProvider {...formMethods}>
            <form onSubmit={handleSubmit(submit)}>
                <Box>
                    <Tabs
                        value={reelTabValue}
                        onChange={(_, newValue) => { setSelectedReel(null); setReelTabValue(newValue) }}
                        sx={{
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
                                    backgroundColor:
                                        theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                                    color: theme.palette.text.primary,
                                },
                                "&.Mui-selected": {
                                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                    color: theme.palette.primary.main,
                                    fontWeight: 600,
                                    boxShadow:
                                        theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                    border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                                },
                            },
                            "& .MuiTabs-indicator": {
                                display: "none", // Hide the default indicator since we're using contained style
                            },
                        }}
                    >
                        <Tab
                            label={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <VideoLibraryIcon />
                                    Select Existing Reel
                                </Box>
                            }
                            value={0}
                        />
                        <Tab
                            label={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <UploadIcon />
                                    Create New Reel
                                </Box>
                            }
                            value={1}
                        />
                    </Tabs>

                    <Box sx={{ p: 3 }}>
                        {reelTabValue === 0 && (
                            <Card
                                sx={{
                                    border: `2px solid ${alpha(theme.palette.primary.main, 0.2)}`,
                                    borderRadius: 3,
                                    backgroundColor: alpha(theme.palette.primary.main, 0.02),
                                    mb: 3,
                                }}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                                        <VideoLibraryIcon sx={{ color: "primary.main" }} />
                                        <Typography variant="h6" fontWeight={600}>
                                            Reel Selection
                                        </Typography>
                                    </Box>

                                    {!selectedReel ? (
                                        <Box>
                                            <TextField
                                                fullWidth
                                                placeholder="Search reels by title, creator, or description..."
                                                value={reelSearchQuery}
                                                onChange={(e) => setReelSearchQuery(e.target.value)}
                                                onFocus={() => setReelSearchOpen(true)}
                                                slotProps={{
                                                    input: {
                                                        startAdornment: (
                                                            <InputAdornment position="start">
                                                                <SearchIcon sx={{ color: "text.secondary" }} />
                                                            </InputAdornment>
                                                        ),
                                                        endAdornment: (
                                                            <InputAdornment position="end">
                                                                <IconButton onClick={() => setReelSearchOpen(!reelSearchOpen)} size="small">
                                                                    {reelSearchOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                                                                </IconButton>
                                                            </InputAdornment>
                                                        ),
                                                    }
                                                }}
                                                sx={{
                                                    "& .MuiOutlinedInput-root": {
                                                        borderRadius: 2,
                                                    },
                                                }}
                                            />

                                            <Collapse in={reelSearchOpen || reelSearchQuery.length > 0}>
                                                <Paper
                                                    sx={{
                                                        mt: 1,
                                                        maxHeight: 400,
                                                        overflow: "auto",
                                                        border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                                                        borderRadius: 2,
                                                    }}
                                                >
                                                    <List sx={{ p: 0 }}>
                                                        {reels?.map((reel, index) => {
                                                            const reelTags = (reel?.tags || "").split(",");
                                                            let status = reel.status;
                                                            if (status === STATUS.active.value && reel.visibility !== REEL_VISIBILITY.public.value) {
                                                                status = reel.visibility;
                                                            }
                                                            return (
                                                                <Box key={reel.id}>
                                                                    <ListItemButton
                                                                        onClick={() => handleReelSelect(reel)}
                                                                        sx={{
                                                                            py: 2,
                                                                            "&:hover": {
                                                                                backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                                                            },
                                                                        }}
                                                                    >
                                                                        <ListItemAvatar sx={{ mr: 2 }}>
                                                                            <Box sx={{ position: "relative" }}>
                                                                                <Avatar src={reel.thumbnail} sx={{ width: 56, height: 56, borderRadius: 2 }} />
                                                                                <Box
                                                                                    sx={{
                                                                                        position: "absolute",
                                                                                        top: "50%",
                                                                                        left: "50%",
                                                                                        transform: "translate(-50%, -50%)",
                                                                                        backgroundColor: alpha("#000", 0.7),
                                                                                        borderRadius: "50%",
                                                                                        p: 0.5,
                                                                                        display: "flex",
                                                                                        alignItems: "center",
                                                                                        justifyContent: "center",
                                                                                    }}
                                                                                >
                                                                                    <PlayArrowIcon sx={{ color: "white", fontSize: 16 }} />
                                                                                </Box>
                                                                            </Box>
                                                                        </ListItemAvatar>
                                                                        <ListItemText
                                                                            primary={
                                                                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                                                    <Typography variant="subtitle1" fontWeight={600}>
                                                                                        {reel.name}
                                                                                    </Typography>

                                                                                    <Chip
                                                                                        label={formatDuration(reel.duration || 0)}
                                                                                        size="small"
                                                                                        sx={{
                                                                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                                                            color: "primary.main",
                                                                                            fontWeight: 600,
                                                                                            fontSize: "0.7rem",
                                                                                        }}
                                                                                    />
                                                                                    <Chip
                                                                                        label={STATUS?.[status as keyof typeof STATUS]?.label || reel?.status}
                                                                                        size="small"
                                                                                        sx={{
                                                                                            backgroundColor: getStatusColor(status).backgroundColor,
                                                                                            color: getStatusColor(status).color,
                                                                                            fontSize: "0.65rem",
                                                                                            height: 18,
                                                                                            textTransform: "capitalize",
                                                                                        }}
                                                                                    />
                                                                                </Box>
                                                                            }
                                                                            secondary={
                                                                                <Box>
                                                                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                                                        <PersonIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                                                                                        <Typography variant="caption" color="text.secondary">
                                                                                            {reel?.creator?.display_name || ""}
                                                                                        </Typography>
                                                                                    </Box>
                                                                                    <Typography variant="caption" color="text.secondary" sx={{
                                                                                        mb: 2,
                                                                                        display: "-webkit-box",
                                                                                        WebkitLineClamp: 2,
                                                                                        WebkitBoxOrient: "vertical",
                                                                                        overflow: "hidden",
                                                                                    }}>
                                                                                        {reel.description}
                                                                                    </Typography>
                                                                                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.3 }}>
                                                                                        {reelTags?.length > 0 && reelTags?.slice(0, 2)?.map((tag: string) => (tag &&
                                                                                            <Chip
                                                                                                key={tag}
                                                                                                label={tag.startsWith("#") ? tag : `#${tag}`}
                                                                                                size="small"
                                                                                                sx={{
                                                                                                    fontSize: "0.6rem",
                                                                                                    height: 16,
                                                                                                    backgroundColor:
                                                                                                        theme.palette.mode === "light" ? "rgba(102, 126, 234, 0.1)" : "rgba(102, 126, 234, 0.2)",
                                                                                                    color: "#667eea",
                                                                                                }}
                                                                                            />
                                                                                        ))}
                                                                                        {reelTags?.length > 2 && (
                                                                                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.6rem" }}>
                                                                                                +{reelTags?.length - 2} more
                                                                                            </Typography>
                                                                                        )}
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
                                                                    </ListItemButton>
                                                                    {index < reels?.length - 1 && <Divider />}
                                                                </Box>
                                                            )

                                                        })}
                                                        {!reelLoading && reels.length === 0 && (
                                                            <ListItem>
                                                                <ListItemText
                                                                    primary={
                                                                        <Typography
                                                                            variant="body2"
                                                                            color="text.secondary"
                                                                            sx={{ textAlign: "center", py: 2 }}
                                                                        >
                                                                            No reels found matching your search
                                                                        </Typography>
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
                                                        )}
                                                        {(!reelLoading && (reels?.length || 0) >= 10) &&
                                                            <Button
                                                                variant="outlined"
                                                                startIcon={<AddCircleIcon />}
                                                                fullWidth
                                                                disabled={reelLoading}
                                                                onClick={loadMore}
                                                                sx={{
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
                                                        {reelLoading && [...Array(2)].map((_, i) => (
                                                            <CourseCardSkeleton key={i} />
                                                        ))}
                                                    </List>
                                                </Paper>
                                            </Collapse>
                                        </Box>
                                    ) : (
                                        <Card
                                            sx={{
                                                border: `2px solid ${theme.palette.primary.main}`,
                                                borderRadius: 2,
                                                backgroundColor: alpha(theme.palette.primary.main, 0.05),
                                            }}
                                        >
                                            <CardContent sx={{ p: 2 }}>
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                                    <Box sx={{ position: "relative" }}>
                                                        <Avatar src={selectedReel.thumbnail} sx={{ width: 64, height: 64, borderRadius: 2 }} />
                                                        <Box
                                                            sx={{
                                                                position: "absolute",
                                                                top: "50%",
                                                                left: "50%",
                                                                transform: "translate(-50%, -50%)",
                                                                backgroundColor: alpha("#000", 0.7),
                                                                borderRadius: "50%",
                                                                p: 0.5,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                            }}
                                                        >
                                                            <PlayArrowIcon sx={{ color: "white", fontSize: 20 }} />
                                                        </Box>
                                                    </Box>
                                                    <Box sx={{ flex: 1 }}>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                                            <Typography variant="h6" fontWeight={600}>
                                                                {selectedReel.name}
                                                            </Typography>
                                                            <CheckCircleIcon sx={{ color: "primary.main", fontSize: 20 }} />

                                                        </Box>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                                            <PersonIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                                                            <Typography variant="body2" color="text.secondary">
                                                                {selectedReel?.creator?.display_name || ""}
                                                            </Typography>
                                                            <Chip
                                                                label={formatDuration(selectedReel.duration || 0)}
                                                                size="small"
                                                                sx={{
                                                                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                                    color: "primary.main",
                                                                    fontWeight: 600,
                                                                }}
                                                            />
                                                        </Box>
                                                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                                            {selectedReel.description}
                                                        </Typography>
                                                    </Box>
                                                    <IconButton
                                                        onClick={() => setSelectedReel(null)}
                                                        sx={{
                                                            color: "text.secondary",
                                                            "&:hover": { color: "error.main" },
                                                        }}
                                                    >
                                                        <Close />
                                                    </IconButton>
                                                </Box>
                                            </CardContent>
                                        </Card>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {reelTabValue === 1 && (
                            <Grid container spacing={3}>
                                <CreateReelFields
                                    control={control as any}
                                    errors={errors}
                                    selectedReel={selectedReel}
                                    generateVideoUploadUrl={generateVideoUploadUrl}
                                    setUploadFile={setUploadFile}
                                    uploadFile={uploadFile}
                                    generateSignUrlLoader={generateSignUrlLoader || isFetching}
                                />
                            </Grid>
                        )}
                    </Box>
                </Box>
                <Box sx={{ p: 3, position: "sticky", bottom: 0, backgroundColor: "white", display: "flex", gap: 2, justifyContent: "end" }}>
                    <Button
                        disabled={updateReelChallengeLoading}
                        onClick={onClose}
                        variant="outlined"
                        sx={{
                            textTransform: "none",
                            fontWeight: 600,
                            px: 3,
                            borderRadius: 2,
                        }}
                    >
                        {cancelButtonName || "Skip"}
                    </Button>
                    <Button
                        type='submit'
                        disabled={updateReelChallengeLoading}
                        variant="contained"
                        sx={{
                            textTransform: "none",
                            fontWeight: 600,
                            px: 4,
                            borderRadius: 2,
                        }}
                    >
                        {(updateReelChallengeLoading) && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                        {"Save"}
                    </Button>
                </Box>
            </form>
        </FormProvider>
    )


}
export default ChallangeReelDetail;
