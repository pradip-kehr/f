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
    Avatar,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    InputAdornment,
    CircularProgress,
} from "@mui/material"
import AddEdit from "./add-edit/AddEdit";
import { useParams } from "react-router";
import useDebounce from "@/hooks/useDebounce";
import { SystemSettingDataType } from "@/services/system-settings/type";
import { useDeleteSystemSetting, useGetSystemSettings } from "@/services/system-settings";
import CustomPagination from "@/components/common/CustomPagination";
import { LevelCardSkeleton } from "../levels/LevelListLoader";

import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';

export default function Badges() {
    const theme = useTheme()
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [searchTerm, setSearchTerm] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false)
    const [badges, setBadges] = useState<SystemSettingDataType[]>([])
    const [selectedBadge, setSelectedBedge] = useState<SystemSettingDataType>();
    const [dialogMode, setDialogMode] = useState<"create" | "edit" | "delete">("create")

    const debouncedSearchTerm = useDebounce(searchTerm, 500);
    
    const { type } = useParams();
    const { data: badgesData, isPending } = useGetSystemSettings({ page, pageSize, search: debouncedSearchTerm, type: type || "badges" });
    const { mutate: deleteLevelMutation, isPending: isPendingDelete } = useDeleteSystemSetting(() => {
        setDialogOpen(false)
        setSelectedBedge(undefined);
    });

    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }

    const deleteLevel = (id: string) => {
        if (!id || !type) return;
        deleteLevelMutation({ id, type })
    }

    const openEditDialog = (data: SystemSettingDataType) => {
        const copy: SystemSettingDataType = {
            ...data,
            conditions: data.conditions?.map((c) => ({ ...c })),
        }
        setDialogMode("edit")
        setSelectedBedge(copy)
        setDialogOpen(true)
    }

    // Added function to open create dialog
    const openCreateDialog = () => {
        setDialogMode("create")
        setDialogOpen(true)
    }

    const glass = (bgLight = 0.06) =>
        theme.palette.mode === "dark"
            ? {
                background: alpha(theme.palette.primary.main, bgLight),
                border: `1px solid ${alpha("#fff", 0.08)}`,
                backdropFilter: "blur(10px) saturate(120%)",
            }
            : { background: "#ffffff", border: `1px solid ${alpha("#000", 0.06)}` }

    useEffect(() => {
        setBadges(() => badgesData?.data || []);
    }, [badgesData]);

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minHeight: "100vh", backgroundColor: "background.default" }}>
            <Box sx={{}}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                    <TextField
                        placeholder="Search Badges..."
                        value={searchTerm}
                        fullWidth
                        onChange={(e) => setSearchTerm(e.target.value)}
                        sx={{ flexGrow: 1 }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon color="action" />
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                    <Button
                        onClick={openCreateDialog}
                        startIcon={<AddCircleOutlineIcon />}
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
                    {!isPending && badges.map((badge,) => (
                        <Grid key={badge.id} size={{ xs: 12, sm: 6, md: 4, lg: 3, }}>
                            <Card
                                onClick={() => openEditDialog(badge)}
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
                                        background: `linear-gradient(135deg, ${alpha(badge.color, 0.65)} 0%, ${alpha(badge.color, 1)} 100%)`,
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
                                        <EditIcon fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                        title="Delete"
                                        size="small"
                                        color="error"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setDialogMode("delete")
                                            setSelectedBedge(badge)
                                            setDialogOpen(true)
                                        }}
                                        sx={{ "&:hover": { rotate: "-6deg" } }}
                                    >
                                        <DeleteIcon fontSize="small" color="error" />
                                    </IconButton>
                                </Stack>

                                <Stack spacing={1.25} sx={{ pr: 1 }}>
                                    <Stack direction="row" alignItems="center" spacing={1.25}>
                                        <Avatar src={badge?.image || ''} sx={{ bgcolor: alpha(badge.color, 0.2), color: badge.color }}>{badge?.title?.[0] || "B"}</Avatar>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
                                            {badge.title || ""}
                                        </Typography>
                                        {!badge.is_active && (
                                            <Chip size="small" label="Inactive" variant="outlined" sx={{ ml: "auto", fontWeight: 800 }} />
                                        )}
                                    </Stack>
                                    <Typography variant="body2" color="text.secondary" sx={{
                                        mb: 2,
                                        display: "-webkit-box",
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                    }}>
                                        {badge.description || ""}
                                    </Typography>
                                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                                        <Chip label={`${badge.conditions.length} rules`} size="small" />
                                        <Chip
                                            icon={<FilterListIcon />}
                                            label={badge.logic_type === "ALL" ? "All rules" : "Any rule"}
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
                    {!isPending && badges?.length === 0 && (
                        <Grid size={{ xs: 12 }}>
                            <Paper
                                sx={{
                                    p: 4,
                                    textAlign: "center",
                                    borderRadius: 3,
                                    ...glass(0.06),
                                }}
                            >
                                <TipsAndUpdatesIcon sx={{ fontSize: 48, color: theme.palette.text.secondary }} />
                                <Typography sx={{ mt: 1 }} color="text.secondary">
                                    No badges to display. Try adjusting your search or add a new one.
                                </Typography>
                            </Paper>
                        </Grid>
                    )}
                    {isPending && [...new Array(4)].map((_, i) => (
                        <Grid key={i} size={{ xs: 12, sm: 6, md: 4, lg: 3, }}>
                            <LevelCardSkeleton />
                        </Grid>
                    ))}
                </Grid>
                <CustomPagination<SystemSettingDataType>
                    filteredData={badges || []}
                    page={page}
                    limit={pageSize}
                    total={badgesData?.total || 0}
                    handlePageSizeChange={handlePageSizeChange}
                    handleChangePage={handleChangePage}
                    name="Badges"
                    pageSizeOptions={[20, 40, 80, 120]}
                />
            </Box>

            {dialogMode === "delete" && (
                <Dialog open={dialogOpen} >
                    <DialogTitle>Confirm Delete</DialogTitle>
                    <DialogContent>
                        <Typography>Are you sure you want to delete the Badge "{selectedBadge?.title}"?</Typography>
                        <Typography color="text.secondary" sx={{ mt: 1 }}>
                            This action cannot be undone.
                        </Typography>
                    </DialogContent>
                    <DialogActions>
                        <Button disabled={isPendingDelete} onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button
                            disabled={isPendingDelete}
                            onClick={() => {
                                if (selectedBadge?.id) {
                                    deleteLevel(selectedBadge.id)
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

            {(dialogOpen && dialogMode !== "delete") && <AddEdit
                open={dialogOpen}
                mode={dialogMode === "edit" ? "edit" : "create"}
                selectedBadge={selectedBadge}
                setSelectedBadge={setSelectedBedge}
                onClose={() => setDialogOpen(false)}
            />}
        </Box>
    )
}

