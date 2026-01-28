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
    Chip,
    FormControlLabel,
    Checkbox,
} from "@mui/material"
import CustomTableCell from "../common/CustomTableCell"
import { formatDate, getAvatarColor, getAvatarInitials, getStatusColor } from "@/util"
import { UserDataType } from "@/services/user/types"
import { useRestoreUser, useUserLists } from "@/services/user"
import DeleteConfirmationModal from "./delete-confirmation-modal"
import { Link } from "react-router"
import TableSkeleton from "../common/table-skeleton"
import CustomPagination from "../common/CustomPagination"

import Clear from "@mui/icons-material/Clear"
import Search from "@mui/icons-material/Search"
import Delete from "@mui/icons-material/Delete"
import RemoveRedEye from "@mui/icons-material/RemoveRedEye"
import RestoreOutlined from "@mui/icons-material/RestoreOutlined"

const UserList = () => {
    const [showDeleted, setShowDeleted] = useState(false);
    const [page, setPage] = useState(1)
    const [search, setSearchTerm] = useState("")
    const [totalCount, setTotalCount] = useState(0)
    const [pageSize, setRowsPerPage] = useState(10)
    const [selectedUser, setSelectedUser] = useState<UserDataType | null>(null)
    const [sortBy, setSortBy] = useState<keyof UserDataType>("createdAt")
    const [sortOrder, setOrder] = useState<"asc" | "desc">("desc");
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const [restoreId, setRestoreId] = useState("");
    const { data: users, isFetching: loading } = useUserLists({ page, pageSize, search: debouncedSearch, is_deleted: showDeleted ,sortBy, sortOrder });
    const { mutate: restoreUser, isPending: restoreLoading } = useRestoreUser();
    useEffect(() => {
        if (!loading)
            setTotalCount(users?.total || 0)
    }, [users?.total, loading]);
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

    const handleRequestSort = (property: keyof UserDataType) => {
        const isAsc = sortBy === property && sortOrder === "asc"
        setOrder(isAsc ? "desc" : "asc")
        setSortBy(property)
        setPage(1)
    }

    const createSortHandler = (property: keyof UserDataType) => () => {
        console.log("Sorting by:", property)
        handleRequestSort(property)
    }

    const handleDeleteClick = (user: UserDataType) => {
        setSelectedUser(user);
        setDeleteModalOpen(true)
    }
    const handleDeleteModalClose = () => {
        setSelectedUser(null)
        setDeleteModalOpen(false)
    }

    return (
        <Box>
            {/* Header */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    User Management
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
                    <FormControlLabel sx={{ mr: "0px", pr: "0px" }} control={<Checkbox checked={showDeleted} onChange={() => setShowDeleted(prev => !prev)} />} label="Show deleted" />

                </Box>
            </Box>


            {/* Data Table */}
            <Paper sx={{ width: "100%", overflow: "hidden" }}>
                <TableContainer>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"first_name"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >Name</CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"email"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Email
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"phone"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Phone
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"status"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Status
                                    </CustomTableCell>
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"createdAt"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Register on
                                    </CustomTableCell>
                                </TableCell>
                                {showDeleted && <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                    <CustomTableCell<UserDataType> property={"deletedAt"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler} >
                                        Deleted on
                                    </CustomTableCell>
                                </TableCell>}
                                <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableSkeleton />
                            ) : users?.data?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} sx={{ textAlign: "center", py: 4 }}>
                                        <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                            No users found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users?.data?.map((user) => (
                                    <TableRow key={user?.id} hover>
                                        <TableCell>
                                            <Box component={Link} to={`/users/${user?.username}`} sx={{ display: "flex", alignItems: "center", gap: 2, textDecoration: "none", color: "#000" }}>
                                                <Avatar
                                                    sx={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: getAvatarColor(user?.first_name),
                                                        fontSize: "0.875rem",
                                                        fontWeight: 600,
                                                    }}
                                                    src={user?.profile_url || undefined}
                                                >
                                                    {getAvatarInitials(`${user?.first_name || ""} ${user?.last_name || ""}`)}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{
                                                        `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || "N/A"
                                                    }
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {user?.email || "N/A"}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2"> {user?.phone || "N/A"}</Typography>
                                        </TableCell>

                                        <TableCell>
                                            <Chip
                                                onClick={() => { }}
                                                label={user.status || "Unknown"}
                                                size="small"
                                                sx={{
                                                    ...getStatusColor(user.status),
                                                    fontWeight: 500,
                                                    fontSize: "0.75rem",
                                                    textTransform: "capitalize",
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">{formatDate(user?.createdAt)}</Typography>
                                        </TableCell>
                                        {showDeleted && <TableCell>
                                            <Typography variant="body2">{formatDate(user?.deletedAt)}</Typography>
                                        </TableCell>}
                                        <TableCell>
                                            <Box sx={{ display: "flex" }}>
                                                <IconButton size="small" onClick={() => { }} sx={{ py: 1 }} title="View">
                                                    <Link to={`/users/${user?.username}`}>
                                                        <RemoveRedEye sx={{ fontSize: "1.125rem" }} />
                                                    </Link>
                                                </IconButton>
                                                {showDeleted ?
                                                    <IconButton disabled={restoreLoading} size="small" onClick={() => {
                                                        if (user?.id) {
                                                            setRestoreId(user?.id)
                                                            restoreUser(user?.id)
                                                        }
                                                    }} sx={{
                                                        color: "#6B7280",
                                                        ...((restoreLoading && restoreId === user?.id) ? {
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
                                                    <IconButton size="small" onClick={() => handleDeleteClick(user)} sx={{ py: 1 }} title="Delete">
                                                        <Delete sx={{ fontSize: "1.125rem", color: "#DC2626" }} />
                                                    </IconButton>

                                                }
                                            </Box>

                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <Box sx={{ m: 4 }}>
                    <CustomPagination<UserDataType>
                        filteredData={users?.data || []}
                        page={page}
                        limit={pageSize}
                        total={totalCount || 0}
                        handlePageSizeChange={handlePageSizeChange}
                        handleChangePage={handleChangePage}
                        name="Users"
                    />
                </Box>
                <DeleteConfirmationModal
                    open={deleteModalOpen}
                    onClose={handleDeleteModalClose}
                    user={selectedUser}
                />
            </Paper >
        </Box >
    )
}

export default UserList
