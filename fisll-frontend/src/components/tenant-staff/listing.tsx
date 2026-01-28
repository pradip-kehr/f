import type React from "react"
import { useEffect, useRef, useState } from "react"
import {
    Box,
    Typography,
    TextField,
    InputAdornment,
    Avatar,
    IconButton,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
    CircularProgress,
    TableHead,
    Button,
    Chip,
    FormControlLabel,
    Checkbox,
} from "@mui/material"
import { toast } from "react-toastify"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import EditTenantStaffModal from "./edit"
import DeleteConfirmationModal from "./delete-confirmation-modal"
import { TenantStaffDataType } from "@/services/tenant-staff/types"
import { DEFAULT_LIMIT, formatDate, getAvatarColor, getAvatarInitials, getStatusColor, REFETCH_INTERVAL_SHORT } from "@/util"
import { getTenantStaffData, restoreTenantStaffHandler, useEnableMFA } from "@/services/tenant-staff"
import { getRoles } from "@/services/role"
import CustomTableCell from "../common/CustomTableCell"
import CustomPagination from "../common/CustomPagination"
import TableSkeleton from "../common/table-skeleton"

import Add from "@mui/icons-material/Add"
import Edit from "@mui/icons-material/Edit"
import Clear from "@mui/icons-material/Clear"
import Search from "@mui/icons-material/Search"
import Delete from "@mui/icons-material/Delete"
import MobileFriendly from "@mui/icons-material/MobileFriendly"
import RestoreOutlined from "@mui/icons-material/RestoreOutlined"

const TenantStaffManagement = () => {
    const [showDeleted, setShowDeleted] = useState(false);
    const [page, setPage] = useState(1)
    const [limit, setRowsPerPage] = useState(DEFAULT_LIMIT)
    const [totalCount, setTotalCount] = useState(0)
    const [search, setSearchTerm] = useState("")
    const [selectedTenantStaff, setSelectedStaff] = useState<TenantStaffDataType | null>(null)
    const [sortBy, setOrderBy] = useState<keyof TenantStaffDataType>("createdAt")
    const [sortOrder, setOrder] = useState<"asc" | "desc">("desc");
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const [restoreId, setRestoreId] = useState("");
    const queryClient = useQueryClient()

    const { data: tenantStaff, /* isPending, isLoading,*/ isFetching: loading } = useQuery({
        queryKey: ['getTenantStaff', { page, limit, debouncedSearch, sortBy, sortOrder, showDeleted }],
        queryFn: () => getTenantStaffData({ page, limit, search: debouncedSearch, sortBy, sortOrder, is_deleted: showDeleted }),
        staleTime: REFETCH_INTERVAL_SHORT,

    });

    const { mutate: enableMfa, isPending: loadingMfa } = useEnableMFA();
    const { data: roles } = useQuery({
        queryKey: ['getRoles',],
        queryFn: () => getRoles(),
        staleTime: REFETCH_INTERVAL_SHORT,
    });

    const { mutate: restoreTenant, isPending: restoreLoading } = useMutation({
        mutationFn: async (tenantStaff: TenantStaffDataType) => {
            setRestoreId(tenantStaff?.id || "")
            return await restoreTenantStaffHandler(tenantStaff?.id || "")
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['getTenantStaff'] })
            toast.success(data?.message);
        },
        onError: (error) => {
            toast.error(error?.message || "Failed to restore the data. please try again");
        },
    });

    useEffect(() => {
        if (!loading)
            setTotalCount(tenantStaff?.total || 0)
    }, [tenantStaff?.total, loading]);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [search])

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value)
        setPage(1);
    }
    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }
    const handleRequestSort = (property: keyof TenantStaffDataType) => {
        const isAsc = sortBy === property && sortOrder === "asc"
        setOrder(isAsc ? "desc" : "asc")
        setOrderBy(property)
        setPage(1)
    }

    const createSortHandler = (property: keyof TenantStaffDataType) => () => {
        console.log("Sorting by:", property)
        handleRequestSort(property)
    }

    const handleEditModalClose = () => {
        setEditModalOpen(false)
        setSelectedStaff(null)
        setSelectedStaff(null)

    }
    const handleEditClick = (tenant?: TenantStaffDataType) => {
        setSelectedStaff(tenant || null)
        setEditModalOpen(true)
    }

    const handleDeleteModalClose = () => {
        setSelectedStaff(null)
        setDeleteModalOpen(false)
    }
    const handleDeleteClick = (tenant: TenantStaffDataType) => {
        setSelectedStaff(tenant)
        setDeleteModalOpen(true)

    }
    const handleMFAClick = (tenant: TenantStaffDataType) => {
        setSelectedStaff(tenant);
        enableMfa({ id: tenant?.id, enable_mfa: !tenant?.enable_mfa })
    }

    return (
        <Box>
            {/* Header */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    Staff Management
                </Typography>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
                    <TextField
                        placeholder="Search..."
                        value={search}
                        onChange={handleSearchChange}
                        size="small"
                        sx={{ width: 200 }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search sx={{ color: "#9CA3AF" }} />
                                    </InputAdornment>
                                ),
                                endAdornment: search && (
                                    <InputAdornment position="end">
                                        <IconButton size="small" onClick={() => setSearchTerm("")}>
                                            <Clear sx={{ fontSize: "1rem" }} />
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                    {/* <Filter setShowDeleted={setShowDeleted} showDeleted={showDeleted} /> */}
                    <FormControlLabel sx={{ mr: "0px", pr: "0px" }} control={<Checkbox checked={showDeleted} onChange={() => setShowDeleted(prev => !prev)} />} label="Show deleted" />
                    <Button type="button" color="primary" variant="contained" onClick={() => handleEditClick()}>
                        <Add />
                        <Typography variant="body1">Add Staff</Typography>
                    </Button>
                    {/* <Button type="button" color="error" variant="contained" onClick={() => setShowDeleted(prev => !prev)}>
                        <Delete />
                        <Typography variant="body1">Trash</Typography>
                    </Button> */}
                </Box>
            </Box>

            {/* Data Table */}
            <Paper sx={{ width: "100%", overflow: "hidden" }}>
                <TableContainer>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"first_name"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >Name</CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"email"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Email
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"phone"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Phone
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"phone"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Role
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"status"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Status
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"status"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        MFA Status
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"createdAt"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Register on
                                    </CustomTableCell>
                                </TableCell>
                                {showDeleted && <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantStaffDataType> property={"deletedAt"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Deleted on
                                    </CustomTableCell>
                                </TableCell>}
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableSkeleton rows={5} columns={8} />
                            ) : tenantStaff?.data?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} sx={{ textAlign: "center", py: 4 }}>
                                        <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                            No Staff found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                tenantStaff?.data?.map((staff) => (
                                    <TableRow key={staff.id} hover>
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: getAvatarColor(staff?.first_name),
                                                        fontSize: "0.875rem",
                                                        fontWeight: 600,
                                                    }}
                                                    src={undefined}
                                                >
                                                    {getAvatarInitials(`${staff.first_name || ""} ${staff.last_name || ""}`)}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                        {`${staff.first_name || ""} ${staff.last_name || ""}`.trim() || "N/A"}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {staff?.email || "N/A"}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2"> {staff?.phone || "N/A"}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2"> {staff?.role?.display_name || "N/A"}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                onClick={() => { }}
                                                label={staff.status || "Unknown"}
                                                size="small"
                                                sx={{
                                                    ...getStatusColor(staff.status),
                                                    fontWeight: 500,
                                                    fontSize: "0.75rem",
                                                    textTransform: "capitalize",
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                onClick={() => { }}
                                                label={(staff.enable_mfa ? "Active" : "Inactive")}
                                                size="small"
                                                sx={{
                                                    ...getStatusColor(staff.enable_mfa ? "active" : "inactive"),
                                                    fontWeight: 500,
                                                    fontSize: "0.75rem",
                                                    textTransform: "capitalize",
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">{formatDate(staff?.createdAt)}</Typography>
                                        </TableCell>
                                        {showDeleted && <TableCell>
                                            <Typography variant="body2">{formatDate(staff?.deletedAt)}</Typography>
                                        </TableCell>}
                                        <TableCell>
                                            {showDeleted ?
                                                <IconButton disabled={restoreLoading} size="small" onClick={() => restoreTenant(staff)} sx={{
                                                    color: "#6B7280",
                                                    ...((restoreLoading && restoreId === staff?.id) ? {
                                                        animation: 'spin 1s linear infinite',
                                                        '@keyframes spin': {
                                                            from: { transform: 'rotate(360deg)' },
                                                            to: { transform: 'rotate(0deg)' }
                                                        }
                                                    } : {})
                                                }}>
                                                    <RestoreOutlined />
                                                </IconButton>
                                                :
                                                <Box sx={{ display: 'flex', flexWrap: "wrap", }}>
                                                    <IconButton size="small" onClick={() => handleEditClick(staff)} sx={{ color: "#6B7280" }} title="Edit">
                                                        <Edit sx={{ fontSize: "1.125rem" }} />
                                                    </IconButton>
                                                    <IconButton disabled={loadingMfa} size="small" onClick={() => handleMFAClick(staff)} sx={{ color: "#6B7280" }} title={staff?.enable_mfa ? "Disable MFA" : "Enable MFA"}>
                                                        {(selectedTenantStaff?.id === staff?.id && loadingMfa) ? <CircularProgress size={16} color="inherit" /> : <MobileFriendly sx={{ fontSize: "1.125rem" }} />}
                                                    </IconButton>
                                                    <IconButton size="small" onClick={() => handleDeleteClick(staff)} sx={{ color: "#6B7280" }} title="Delete">
                                                        <Delete sx={{ fontSize: "1.125rem", color: "#DC2626" }} />
                                                    </IconButton>
                                                </Box>
                                            }

                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <Box sx={{ m: 4 }}>
                    <CustomPagination<TenantStaffDataType>
                        filteredData={tenantStaff?.data || []}
                        page={page}
                        limit={limit}
                        total={totalCount || 0}
                        handlePageSizeChange={handlePageSizeChange}
                        handleChangePage={handleChangePage}
                        name="Tenant staff"
                    />

                </Box>
            </Paper>
            <EditTenantStaffModal
                open={editModalOpen}
                onClose={handleEditModalClose}
                tenantStaff={selectedTenantStaff}
                roles={roles}
            />
            <DeleteConfirmationModal
                open={deleteModalOpen}
                onClose={handleDeleteModalClose}
                tenantStaff={selectedTenantStaff}
            />

        </Box>
    )
}

export default TenantStaffManagement
