import { useState } from "react"
import {
    Alert,
    Box,
    Button,
    IconButton,
    Stack,
    Typography,
    Tooltip,
    alpha,
    Paper,
    Snackbar,
    TableContainer,
    Table,
    TableHead,
    TableRow,
    TableCell,
    Checkbox,
    TableBody,
    Avatar,
    Toolbar,
} from "@mui/material"

import AddIcon from "@mui/icons-material/Add"
import EditIcon from "@mui/icons-material/Edit"
import DeleteOutline from "@mui/icons-material/DeleteOutline"
import ContentCopyIcon from "@mui/icons-material/ContentCopy"
import { useNavigate } from "react-router"
import TableSkeleton from "../common/table-skeleton"
import CustomPagination from "../common/CustomPagination"
import { NfcTag, TARGET_TYPE } from "./types"
import { useQueryClient } from "@tanstack/react-query"
import TagDialog from "./create-tag-dialog"
import { useCreateNfcTag, useGetNfcTags, useUpdateNfcTag, useDeleteNfcTag } from "@/services/nfcTag"
import DeleteNfcTagModal from "./DeleteNfcTagModal";

export default function NfcTagComponent() {
    const navigate = useNavigate()
    const [openDialog, setOpenDialog] = useState(false)
    const queryClient = useQueryClient()
    const [editingTag, setEditingTag] = useState<NfcTag | null>(null)
    const [snack, setSnack] = useState<{ message: string; severity?: "success" | "error" } | null>(null)
    const [tagsToDelete, setTagsToDelete] = useState<(NfcTag | null)[]>([]);
    const [selectedTags, setSelectedTags] = useState<string[]>([]); // State to manage selected tag IDs
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const { data: nfcTags, isLoading } = useGetNfcTags({
        page,
        pageSize
    });
    const { mutate: createNfcTagHandler } = useCreateNfcTag({
        onSuccess: (response) => {
            // Assuming your API returns a response like { success: boolean, ... }
            if (response.success) {
                setOpenDialog(false)
                queryClient.invalidateQueries({ queryKey: ["getNfcTags"] })
                setSnack({ message: "Smart Link created successfully!", severity: "success" })
            } else {
                setSnack({ message: response.message || "Failed to create Smart Link.", severity: "error" })
            }
        }
    })
    const { mutate: updateNfcTagHandler } = useUpdateNfcTag({
        onSuccess: (response) => {
            // Assuming your API returns a response like { success: boolean, ... }
            if (response.success) {
                setOpenDialog(false)
                queryClient.invalidateQueries({ queryKey: ["getNfcTags"] })
                setSnack({ message: "Smart Link updated successfully!", severity: "success" })
            } else {
                setSnack({ message: response.message || "Failed to update Smart Link.", severity: "error" })
            }
        }
    })
    const { mutate: deleteNfcTag, isPending: isDeleting } = useDeleteNfcTag({
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["getNfcTags"] })
            setSnack({ message: data?.message || "Smart Link deleted successfully!", severity: "success" })
            setTagsToDelete([])
        },
        onError: (error: any) => {
            setSnack({ message: error?.message || "Failed to delete Smart Link. Please try again.", severity: "error" })
        },
    })

    const openCreate = () => {
        setEditingTag(null)
        setOpenDialog(true)
    }
    const openEdit = (row: NfcTag) => {
        setEditingTag(row)
        setOpenDialog(true)
    }

    const handleDeleteClick = (tag: NfcTag) => {
        setTagsToDelete([tag]);
    };

    const handleBulkDeleteClick = () => {
        const tags = nfcTags?.data?.filter(tag => selectedTags.includes(tag.id)) || [];
        setTagsToDelete(tags);
    }

    const handleConfirmDelete = () => {
        if (tagsToDelete.length > 1) {
            const tags = tagsToDelete.map(tag => (tag as NfcTag)?.id);
            deleteNfcTag(tags)
        } else if (tagsToDelete.length === 1 && tagsToDelete[0]) {
            deleteNfcTag([tagsToDelete[0].id])
        }
    };

    const handleDialogSave = async (payload: Partial<NfcTag>) => {
        try {
            console.log(payload, editingTag, "EDITING TAG");
            if (editingTag) {
                // For updates, ensure all relevant fields are passed.
                updateNfcTagHandler({
                    token: editingTag.token,
                    target_id: payload.target_id,
                    target_type: payload.type,
                });
            } else {
                // For creates, use the full payload.
                createNfcTagHandler({
                    token: payload.token,
                    target_id: payload.target_id,
                    target_type: payload.type
                });
            }
        } catch (err: any) {
            console.log(err, "ERROR");
            setSnack({ message: "Failed to save", severity: "error" })
        }
    }

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }

    const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.checked) {
            const newSelecteds = nfcTags?.data?.map((n) => n.id) || [];
            setSelectedTags(newSelecteds);
            return;
        }
        setSelectedTags([]);
    };

    const handleClick = (_event: React.MouseEvent<unknown>, id: string) => {
        const selectedIndex = selectedTags.indexOf(id);
        let newSelected: string[] = [];

        if (selectedIndex === -1) {
            newSelected = [...selectedTags, id];
        } else {
            newSelected = selectedTags.filter((selectedId) => selectedId !== id);
        }
        setSelectedTags(newSelected);
    };

    const isSelected = (id: string) => selectedTags.indexOf(id) !== -1;

    const handleTargetClick = (e: React.MouseEvent, tagId: string) => {
        e.stopPropagation(); // Prevent row click event
        navigate(`/nfc_tags/${tagId}`);
    };

    return (
        <Box p={2}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                <Typography variant="h6">Smart Link Management</Typography>
                <Stack direction="row" spacing={1}>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                        Create Smart Link
                    </Button>
                </Stack>
            </Stack>
            <Paper sx={{ width: "100%", overflow: "hidden" }}>
                {selectedTags.length > 0 && (
                    <Toolbar
                        sx={{
                            pl: { sm: 2 },
                            pr: { xs: 1, sm: 1 },
                            bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
                        }}
                    >
                        <Typography
                            sx={{ flex: '1 1 100%' }}
                            color="inherit"
                            variant="subtitle1"
                            component="div"
                        >
                            {selectedTags.length} selected
                        </Typography>

                        <Tooltip title="Delete">
                            <IconButton onClick={handleBulkDeleteClick}>
                                <DeleteOutline />
                            </IconButton>
                        </Tooltip>
                    </Toolbar>
                )}
                <TableContainer>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell padding="checkbox">
                                    <Checkbox
                                        color="primary"
                                        indeterminate={
                                            selectedTags.length > 0 &&
                                            selectedTags.length < (nfcTags?.data?.length || 0)
                                        }
                                        checked={
                                            (nfcTags?.data?.length || 0) > 0 &&
                                            selectedTags.length === (nfcTags?.data?.length || 0)
                                        }
                                        onChange={handleSelectAllClick}
                                    />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Token</TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Target Type</TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Target</TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Taps</TableCell>
                                {/* <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Last Tapped</TableCell> */}
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {isLoading ? (
                                <TableSkeleton columns={6} />
                            ) : nfcTags?.data?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} sx={{ textAlign: "center", py: 4 }}>
                                        <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                            No Smart Links found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                nfcTags?.data?.map((row) => (
                                    <TableRow
                                        hover
                                        onClick={(event) => handleClick(event, row.id)}
                                        role="checkbox"
                                        aria-checked={isSelected(row.id)}
                                        tabIndex={-1}
                                        key={row.id}
                                        selected={isSelected(row.id)}
                                    >
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                color="primary"
                                                checked={isSelected(row.id)}
                                                inputProps={{
                                                    'aria-labelledby': `nfc-tag-checkbox-${row.id}`,
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>{row.token || '-'}</TableCell>
                                        <TableCell>{`${row.target_type}`}</TableCell>
                                        <TableCell>
                                            {
                                                row.target_type === TARGET_TYPE.REEL && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Avatar sx={{ width: "30px", height: "30px", borderRadius: "25px" }} src={row?.reel?.thumbnail} />
                                                        <Typography variant="body2">{row?.reel?.name}</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.GAME && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Avatar sx={{ width: "30px", height: "30px", borderRadius: "25px" }} src={row?.course?.thumbnail} />
                                                        <Typography variant="body2">{row?.course?.title}</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.CHALLENGE && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Typography variant="body2">{row?.challenge?.title} sdfsdf</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.PROFILE && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Avatar sx={{ width: "30px", height: "30px", borderRadius: "25px" }} src={row?.profile?.profile_url} />
                                                        <Typography variant="body2">{`${row?.profile?.first_name} ${row?.profile?.last_name}`}</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.BADGE && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Avatar sx={{ width: "30px", height: "30px", borderRadius: "25px" }} src={row?.badge?.image} />
                                                        <Typography variant="body2">{row?.badge?.title}</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.XP && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Typography variant="body2">{row?.xp?.name}</Typography>
                                                    </Box>
                                                )
                                            }
                                            {
                                                row.target_type === TARGET_TYPE.SUBTITLE && (
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", cursor: 'pointer' }} onClick={(e) => handleTargetClick(e, row.id)}>
                                                        <Typography variant="body2">{row?.subtitle?.title}</Typography>
                                                    </Box>
                                                )
                                            }
                                        </TableCell>
                                        <TableCell>{row.tap_count}</TableCell>
                                        {/* <TableCell>{formatDate(row.last_tapped_at ?? undefined)}</TableCell> */}
                                        <TableCell>
                                            <Stack direction="row" spacing={0}>
                                                <Tooltip title="Edit">
                                                    <IconButton size="small" onClick={(e) => {
                                                        e.stopPropagation()
                                                        openEdit(row)
                                                    }}>
                                                        <EditIcon sx={{ color: "#3B82F6" }} fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Copy URL">
                                                    <IconButton
                                                        sx={{ color: "#10B981" }}
                                                        size="small"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            const u = `${window.location.origin}/nfc_tags?token=${row.token}`
                                                            navigator.clipboard.writeText(u)
                                                            setSnack({ message: "URL copied", severity: "success" })
                                                        }}
                                                    >
                                                        <ContentCopyIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete">
                                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDeleteClick(row) }}>
                                                        <DeleteOutline sx={{ color: "#DC2626" }} fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <Box sx={{ m: 4 }}>
                    <CustomPagination
                        filteredData={nfcTags?.data}
                        page={page}
                        limit={pageSize}
                        total={nfcTags?.total || 0}
                        handlePageSizeChange={(newSize) => {
                            console.log(newSize)
                            // setPageSize(newSize); // If you want to allow changing page size
                            setPageSize(newSize)
                            setPage(1)
                        }}
                        handleChangePage={handleChangePage}
                        name="Smart Links"
                    />
                </Box>
            </Paper>

            <TagDialog
                open={openDialog}
                onClose={() => setOpenDialog(false)}
                onSave={handleDialogSave}
                initial={editingTag}
            />

            <DeleteNfcTagModal
                open={tagsToDelete.length > 0}
                onClose={() => setTagsToDelete([])}
                onConfirm={handleConfirmDelete}
                isPending={isDeleting}
                tags={tagsToDelete}
            />

            {snack && (
                <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack(null)}>
                    {snack && (
                        <Alert onClose={() => setSnack(null)} severity={snack.severity as any}>
                            {snack.message}
                        </Alert>
                    )}
                </Snackbar>
            )}
        </Box>
    )
}
