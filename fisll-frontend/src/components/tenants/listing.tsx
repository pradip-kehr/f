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
    TableHead,
    Button,
    FormControlLabel,
    Checkbox,
    Chip,
} from "@mui/material"
import EditAgencyModal from "./edit"
import DeleteConfirmationModal from "./delete-confirmation-modal"
import CustomTableCell from "../common/CustomTableCell"
import { TenantDataType } from "@/services/tenant/types"
import { restoreTenantHandler, useGetTenantsData } from "@/services/tenant"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { DEFAULT_LIMIT, formatDate, getAvatarColor, getAvatarInitials, getStatusColor } from "@/util"
import { toast } from "react-toastify"
import CustomPagination from "../common/CustomPagination"
import TableSkeleton from "../common/table-skeleton"

import Add from "@mui/icons-material/Add"
import Edit from "@mui/icons-material/Edit"
import Clear from "@mui/icons-material/Clear"
import Search from "@mui/icons-material/Search"
import Delete from "@mui/icons-material/Delete"
import RestoreOutlined from "@mui/icons-material/RestoreOutlined"

const TenantManagement = () => {
    const [showDeleted, setShowDeleted] = useState(false);
    const [page, setPage] = useState(1)
    const [limit, setRowsPerPage] = useState(DEFAULT_LIMIT)
    const [totalCount, setTotalCount] = useState(0)
    const [search, setSearchTerm] = useState("")
    const [selectedTenant, setSelectedTenant] = useState<TenantDataType | null>(null)
    const [sortBy, setOrderBy] = useState<keyof TenantDataType>("created_at")
    const [sortOrder, setOrder] = useState<"asc" | "desc">("desc");
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const [restoreId, setRestoreId] = useState("");
    const queryClient = useQueryClient()
    // const { data: tenants, /* isPending, isLoading,*/ isFetching: loading } = useQuery({
    //     queryKey: ['tenants', { page, limit, debouncedSearch, sortBy, sortOrder, showDeleted }],
    //     queryFn: () => getTenantsData({ page, limit, search: debouncedSearch, sortBy, sortOrder, is_deleted: showDeleted }),
    //     staleTime: REFETCH_INTERVAL_SHORT,

    // });
    const { data: tenants, isFetching: loading } = useGetTenantsData({ page, limit, search: debouncedSearch, sortBy, sortOrder, is_deleted: showDeleted });

    const { mutate: restoreTenant, isPending: restoreLoading } = useMutation({
        mutationFn: async (tenant: TenantDataType) => {
            setRestoreId(tenant?.id || "")
            return await restoreTenantHandler(tenant?.id || "")
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['tenants'] })
            toast.success(data?.message);
        },
        onError: (error) => {
            toast.error(error?.message || "Failed to restore the data. please try again");
        },
    })
    useEffect(() => {
        if (!loading)
            setTotalCount(tenants?.total || 0)
    }, [tenants?.total, loading]);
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
    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value)
        setPage(1);
    }

    const handleRequestSort = (property: keyof TenantDataType) => {
        const isAsc = sortBy === property && sortOrder === "asc"
        setOrder(isAsc ? "desc" : "asc")
        setOrderBy(property)
        setPage(1)
    }

    const createSortHandler = (property: keyof TenantDataType) => () => {
        console.log("Sorting by:", property)
        handleRequestSort(property)
    }

    const handleEditModalClose = () => {
        setEditModalOpen(false)
        setSelectedTenant(null)
        setSelectedTenant(null)

    }
    const handleEditClick = (tenant?: TenantDataType) => {
        setEditModalOpen(true)
        setSelectedTenant(tenant || null)
    }


    const handleDeleteModalClose = () => {
        setDeleteModalOpen(false)
        setSelectedTenant(null)
    }
    const handleDeleteClick = (tenant: TenantDataType) => {
        setDeleteModalOpen(true)
        setSelectedTenant(tenant)
    }
    return (
        <Box>
            {/* Header */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    Tenant Management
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
                        <Typography variant="body1">Add Tenant</Typography>
                    </Button>
                </Box>
            </Box>


            {/* Data Table */}
            <Paper sx={{ width: "100%", overflow: "hidden" }}>
                <TableContainer>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"name"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >Name</CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"email"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Email
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"phone"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Phone
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"phone"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Address
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"status"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Status
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"created_at"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Register on
                                    </CustomTableCell>
                                </TableCell>
                                {showDeleted && <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<TenantDataType> property={"deleted_at"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Deleted on
                                    </CustomTableCell>
                                </TableCell>}
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableSkeleton rows={5} columns={7} />
                            ) : tenants?.data?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} sx={{ textAlign: "center", py: 4 }}>
                                        <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                            No tenants found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                tenants?.data?.map((tenant) => (
                                    <TableRow key={tenant.id} hover>
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: getAvatarColor(tenant?.name),
                                                        fontSize: "0.875rem",
                                                        fontWeight: 600,
                                                    }}
                                                    src={undefined}
                                                >
                                                    {getAvatarInitials(tenant.name)}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                        {tenant?.name || "N/A"}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {tenant?.email || "N/A"}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2"> {tenant?.phone || "N/A"}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2"> {tenant?.address || "N/A"}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                onClick={() => { }}
                                                label={tenant.status || "Unknown"}
                                                size="small"
                                                sx={{
                                                    ...getStatusColor(tenant.status),
                                                    fontWeight: 500,
                                                    fontSize: "0.75rem",
                                                    textTransform: "capitalize",
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">{formatDate(tenant?.created_at)}</Typography>
                                        </TableCell>
                                        {showDeleted && <TableCell>
                                            <Typography variant="body2">{formatDate(tenant?.deleted_at)}</Typography>
                                        </TableCell>}
                                        <TableCell>
                                            {showDeleted ?
                                                <IconButton disabled={restoreLoading} size="small" onClick={() => restoreTenant(tenant)} sx={{
                                                    color: "#6B7280",
                                                    ...((restoreLoading && restoreId === tenant?.id) ? {
                                                        animation: 'spin 1s linear infinite',
                                                        '@keyframes spin': {
                                                            from: { transform: 'rotate(360deg)' },
                                                            to: { transform: 'rotate(0deg)' }
                                                        }
                                                    } : {})
                                                }}>
                                                    <RestoreOutlined />
                                                </IconButton>
                                                : <Box sx={{ display: 'flex', flexWrap: "wrap", }}>
                                                    <IconButton size="small" onClick={() => handleEditClick(tenant)} sx={{ py: 1 }} title="Edit">
                                                        <Edit sx={{ fontSize: "1.125rem" }} />
                                                    </IconButton>
                                                    <IconButton size="small" onClick={() => handleDeleteClick(tenant)} sx={{ py: 1 }} title="Delete">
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
                    {/* <Pagination
                        count={Math.ceil(totalCount / limit)}
                        page={page}
                        onChange={(event, value) => handleChangePage(event, value)}
                        color="primary"
                        sx={{
                            "& .MuiPaginationItem-root": {
                                borderRadius: "100%",
                                transition: "all 0.3s ease",
                                "&:hover": {
                                    transform: "translateY(-1px)",
                                    boxShadow: "0 4px 12px rgba(139, 92, 246, 0.3)",
                                },
                                "&.Mui-selected": {
                                    backgroundColor: "primary.main",
                                    color: "white",
                                    "&:hover": {
                                        backgroundColor: "primary.light",
                                    },
                                },
                            },
                        }}
                    /> */}
                    <CustomPagination<TenantDataType>
                        filteredData={tenants?.data || []}
                        page={page}
                        limit={limit}
                        total={totalCount || 0}
                        handlePageSizeChange={handlePageSizeChange}
                        handleChangePage={handleChangePage}
                        name="Tenants"
                    />
                </Box>
            </Paper>

            <EditAgencyModal
                open={editModalOpen}
                onClose={handleEditModalClose}
                tenant={selectedTenant}
            />
            <DeleteConfirmationModal
                open={deleteModalOpen}
                onClose={handleDeleteModalClose}
                tenant={selectedTenant}
            />

        </Box>
    )
}

export default TenantManagement
