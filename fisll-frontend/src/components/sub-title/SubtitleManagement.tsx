import { useEffect, useState } from "react"
import {
    Box,
    Card,
    Typography,
    Button,
    IconButton,
    Chip,
    TextField,
    Grid,
    alpha,
    useTheme,
    Paper,
    Stack,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    InputAdornment,
    CircularProgress,
} from "@mui/material"
import AddEdit from "./add-edit/AddEdit";
import useDebounce from "@/hooks/useDebounce";
import { useDeleteSystemSetting, useGetSystemSettings } from "@/services/system-settings";
import { useParams } from "react-router";
import { SystemSettingDataType } from "@/services/system-settings/type";
import CustomPagination from "../common/CustomPagination";
import { LevelCardSkeleton } from "../levels/LevelListLoader";

import Edit from "@mui/icons-material/Edit"
import Delete from "@mui/icons-material/Delete"
import Search from "@mui/icons-material/Search"
import FilterList from "@mui/icons-material/FilterList"
import TipsAndUpdates from "@mui/icons-material/TipsAndUpdates"
import AddCircleOutline from "@mui/icons-material/AddCircleOutline"

export default function SubtitleManagement() {
    const theme = useTheme()
    const [subtitles, setSubtitle] = useState<SystemSettingDataType[]>([])
    const [dialogOpen, setDialogOpen] = useState(false)
    const [dialogMode, setDialogMode] = useState<"create" | "edit" | "delete">("create")
    const [selectedSubtitle, setSelectedSubtitle] = useState<SystemSettingDataType>();
    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearchTerm = useDebounce(searchTerm, 500);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const { type } = useParams();
    const { data: subtitleData, isPending } = useGetSystemSettings({ page, pageSize, search: debouncedSearchTerm, type: type || "subtitles" });
    const { mutate: deleteSubtitleMutation, isPending: isPendingDelete } = useDeleteSystemSetting(() => {
        setDialogOpen(false)
        setSelectedSubtitle(undefined);
    });
    useEffect(() => {
        setSubtitle(() => subtitleData?.data || []);
    }, [subtitleData]);

    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const deleteSubtitle = (id: string) => {
        if (!id || !type) return;
        deleteSubtitleMutation({ id, type })
    }
    const openEditDialog = (data: SystemSettingDataType) => {
        const copy: SystemSettingDataType = {
            ...data,
            conditions: data.conditions?.map((c) => ({ ...c })),
        }
        setDialogMode("edit")
        setSelectedSubtitle(copy)
        setDialogOpen(true)
    }

    // Added function to open create dialog
    const openCreateDialog = () => {
        setDialogMode("create")
        setDialogOpen(true)
        setSelectedSubtitle(undefined)
    }


    const glass = (bgLight = 0.06) =>
        theme.palette.mode === "dark"
            ? {
                background: alpha(theme.palette.primary.main, bgLight),
                border: `1px solid ${alpha("#fff", 0.08)}`,
                backdropFilter: "blur(10px) saturate(120%)",
            }
            : { background: "#ffffff", border: `1px solid ${alpha("#000", 0.06)}` }


    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minHeight: "100vh", backgroundColor: "background.default" }}>
            <Box sx={{}}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                    <TextField
                        placeholder="Search Subtitles..."
                        value={searchTerm}
                        fullWidth
                        onChange={(e) => setSearchTerm(e.target.value)}
                        sx={{ flexGrow: 1 }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search color="action" />
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                    <Button
                        onClick={openCreateDialog}
                        startIcon={<AddCircleOutline />}
                        variant="contained"
                        sx={{
                            borderRadius: 2,
                            textTransform: "none",
                            fontWeight: 800,
                            boxShadow: "0 10px 24px rgba(37,99,235,0.35)",
                        }}
                    >
                        Add
                    </Button>
                </Box>
            </Box>
            {/* Updated to use tile grid listing */}
            <Box sx={{ mt: 1 }}>
                <Grid container spacing={2.5}>
                    {!isPending && subtitles.map((subtitle,) => (
                        <Grid key={subtitle.id} size={{ xs: 12, sm: 6, md: 4, lg: 3, }} >
                            <Card
                                onClick={() => openEditDialog(subtitle)}
                                sx={{
                                    position: "relative",
                                    p: 2,
                                    pl: 3,
                                    height: "100%",
                                    borderRadius: 3,
                                    cursor: "pointer",
                                    overflow: "hidden",
                                    transition: "all 0.2s ease",
                                    "&:hover": { transform: "translateY(-3px)", boxShadow: "0 16px 40px rgba(0,0,0,0.12)" },
                                    ...glass(0.08),
                                    // border: `1px solid ${alpha(badge.color, 0.45)}`,
                                    // background:
                                    //     theme.palette.mode === "dark"
                                    //         ? `linear-gradient(180deg, ${alpha(badge.color, 0.14)} 0%, transparent 60%), ${alpha(
                                    //             theme.palette.background.paper,
                                    //             0.4,
                                    //         )}`
                                    //         : `linear-gradient(180deg, ${alpha(badge.color, 0.06)} 0%, transparent 60%), #fff`,
                                }}
                            >
                                {/* Accent bar */}
                                <Box
                                    sx={{
                                        position: "absolute", left: 0,
                                        top: 0,
                                        bottom: 0,
                                        width: 6,
                                        background: `linear-gradient(135deg, ${alpha(subtitle?.color || "#fff", 0.65)} 0%, ${alpha(subtitle?.color || "#fff", 1)} 100%)`,
                                    }}
                                />
                                {/* Actions */}
                                <Stack direction="row" spacing={0.5} sx={{ position: "absolute", top: 8, right: 8 }}>
                                    <IconButton
                                        title="Delete"
                                        size="small"
                                        color="error"
                                        sx={{ "&:hover": { rotate: "-6deg" } }}
                                    >
                                        <Edit fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                        title="Delete"
                                        size="small"
                                        color="error"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setDialogMode("delete")
                                            setSelectedSubtitle(subtitle)
                                            setDialogOpen(true)
                                        }}
                                        sx={{ "&:hover": { rotate: "-6deg" } }}
                                    >
                                        <Delete fontSize="small" color="error" />
                                    </IconButton>
                                </Stack>

                                <Stack spacing={1.25} sx={{ pr: 1 }}>
                                    <Stack direction="row" alignItems="center" spacing={1.25}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
                                            {subtitle.title || ""}
                                        </Typography>
                                        {!subtitle.is_active && (
                                            <Chip size="small" label="Inactive" variant="outlined" sx={{ ml: "auto", fontWeight: 800 }} />
                                        )}
                                    </Stack>
                                    <Typography variant="body2" color="text.secondary"
                                        sx={{
                                            mb: 2,
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden",
                                        }}
                                    >
                                        {subtitle.description || ""}
                                    </Typography>
                                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                                        <Chip label={`${subtitle.conditions.length} rules`} size="small" />
                                        <Chip
                                            icon={<FilterList />}
                                            label={subtitle.logic_type === "ALL" ? "All rules" : "Any rule"}
                                            size="small"
                                            color="secondary"
                                            variant="outlined"
                                            sx={{ fontWeight: 700 }}
                                        />
                                    </Stack>
                                </Stack>
                            </Card>
                        </Grid>
                    ))}
                    {!isPending && subtitles?.length === 0 && (
                        <Grid size={{ xs: 12 }}>
                            <Paper
                                sx={{
                                    p: 4,
                                    textAlign: "center",
                                    borderRadius: 3,
                                    ...glass(0.06),
                                }}
                            >
                                <TipsAndUpdates sx={{ fontSize: 48, color: theme.palette.text.secondary }} />
                                <Typography sx={{ mt: 1 }} color="text.secondary">
                                    No sub-titles to display. Try adjusting your search or add a new one.
                                </Typography>
                            </Paper>
                        </Grid>
                    )}
                    {isPending && [...new Array(3)].map((_, i) => (
                        <Grid key={i} size={{ xs: 12, sm: 6, md: 4, lg: 3, }}>
                            <LevelCardSkeleton />
                        </Grid>
                    ))}
                </Grid>
                <CustomPagination<SystemSettingDataType>
                    filteredData={subtitles || []}
                    page={page}
                    limit={pageSize}
                    total={subtitleData?.total || 0}
                    handlePageSizeChange={handlePageSizeChange}
                    handleChangePage={handleChangePage}
                    name="Subtitles"
                    pageSizeOptions={[20, 40, 80, 120]}
                />
            </Box>

            {dialogMode === "delete" && (
                <Dialog open={dialogOpen} >
                    <DialogTitle>Confirm Delete</DialogTitle>
                    <DialogContent>
                        <Typography>Are you sure you want to delete the Subtitle "{selectedSubtitle?.title}"?</Typography>
                        <Typography color="text.secondary" sx={{ mt: 1 }}>
                            This action cannot be undone.
                        </Typography>
                    </DialogContent>
                    <DialogActions>
                        <Button disabled={isPendingDelete} onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button
                            disabled={isPendingDelete}
                            onClick={() => {
                                if (selectedSubtitle?.id) {
                                    deleteSubtitle(selectedSubtitle.id)
                                }
                            }}
                            color="error"
                            variant="contained"
                        >
                            {isPendingDelete && <CircularProgress size={20} color="inherit" />}
                            Delete
                        </Button>
                    </DialogActions>
                </Dialog>
            )}

            {dialogOpen && dialogMode !== "delete" && <AddEdit
                open={dialogOpen}
                mode={dialogMode === "edit" ? "edit" : "create"}
                selectedSubtitle={selectedSubtitle}
                setSelectedSubtitle={setSelectedSubtitle}
                onClose={() => setDialogOpen(false)}
            />}
        </Box>
    )
}
