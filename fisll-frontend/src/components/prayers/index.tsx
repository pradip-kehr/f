import React, { lazy, Suspense, useEffect, useRef, useState } from "react"
import {
    Box,
    Typography,
    TextField,
    InputAdornment,
    IconButton,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
    CircularProgress,
    TableHead,
    Tooltip,
    Tabs,
    useTheme,
    Tab,
} from "@mui/material"

import CustomTableCell from "@/components/common/CustomTableCell"
import CustomPagination from "@/components/common/CustomPagination"

import { DEFAULT_LIMIT, formatDate, formatTime } from "@/util"
import { useGetPrayersData } from "@/services/prayers"
import { PrayerDataType } from "@/services/prayers/type"
import MapViewModal from "./viewMap"

import Search from "@mui/icons-material/Search"
import Clear from "@mui/icons-material/Clear"
import Map from "@mui/icons-material/Map"
import Person from "@mui/icons-material/Person"

const MapTab = lazy(() => import("./map-tab"))

const PrayerManagement = () => {
    const theme = useTheme()
    const [page, setPage] = useState(1)
    const [showDeleted] = useState(false)
    const [search, setSearchTerm] = useState("")
    const [currentTab, setCurrentTab] = useState(0)
    const [totalCount, setTotalCount] = useState(0)
    const [viewMapOpen, setViewMapOpen] = useState(false)
    const [limit, setRowsPerPage] = useState(DEFAULT_LIMIT)
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [viewMap, setViewMap] = useState({} as PrayerDataType)
    const [sortOrder, setOrder] = useState<"asc" | "desc">("desc")
    const [sortBy, setOrderBy] = useState<keyof PrayerDataType>("createdAt")

    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    const { data: pyayers, isFetching: prayerLoading } = useGetPrayersData({
        page,
        limit,
        search: debouncedSearch,
        sortBy,
        sortOrder,
        is_deleted: showDeleted,
    })

    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }

    const handlePageSizeChange = (newSize: number) => {
        setRowsPerPage(newSize)
        setPage(1)
    }

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value)
        setPage(1)
    }

    const handleRequestSort = (property: keyof PrayerDataType) => {
        const isAsc = sortBy === property && sortOrder === "asc"
        setOrder(isAsc ? "desc" : "asc")
        setOrderBy(property)
        setPage(1)
    }
    const createSortHandler = (property: keyof PrayerDataType) => () => {
        handleRequestSort(property)
    }

    const handleViewMapClick = (prayer: PrayerDataType) => {
        setViewMapOpen(true)
        setViewMap(prayer)
    }
    const handleCloseViewMapClick = () => {
        setViewMapOpen(false)
    }
    const TabPanel = ({ children, value, index }: { children: React.ReactNode; value: number; index: number }) => (
        <div hidden={value !== index}>{value === index && <Box sx={{ pt: 3 }}>{children}</Box>}</div>
    )

    useEffect(() => {
        if (!prayerLoading) setTotalCount(pyayers?.total || 0)
    }, [pyayers?.total, prayerLoading])

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)

        debounceRef.current = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [search])

    return (
        <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    Prayers
                </Typography>
            </Box>
            {/* Data Table */}
            <Paper sx={{ width: "100%", overflow: "hidden" }}>
                {/* Tabs */}
                <Box sx={{ display: "flex", justifyContent: "space-between", borderBottom: 1, borderColor: "divider" }}>
                    <Tabs
                        value={currentTab}
                        onChange={(_, newValue) => setCurrentTab(newValue)}
                        variant={"standard"}
                        scrollButtons="auto"
                        sx={{
                            px: 3,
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
                                        theme.palette.mode === "light"
                                            ? "rgba(59, 130, 246, 0.08)"
                                            : "rgba(255, 255, 255, 0.05)",
                                    color: theme.palette.text.primary,
                                },
                                "&.Mui-selected": {
                                    backgroundColor:
                                        theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                    color: theme.palette.primary.main,
                                    fontWeight: 600,
                                    boxShadow:
                                        theme.palette.mode === "light"
                                            ? "0 2px 8px rgba(0, 0, 0, 0.1)"
                                            : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                    border:
                                        theme.palette.mode === "light"
                                            ? "1px solid #e5e7eb"
                                            : "1px solid rgba(255, 255, 255, 0.1)",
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
                                    <Map /> Map
                                </Box>
                            }
                        />
                        <Tab
                            label={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <Person /> Users
                                </Box>
                            }
                        />
                    </Tabs>
                    {currentTab === 1 && (
                        <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap", mr: 2 }}>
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
                        </Box>
                    )}
                </Box>
                {/* Tab Panels */}
                <Box sx={{ px: 2, pb: 3 }}>
                    {/* Comments Tab */}
                    <TabPanel value={currentTab} index={0}>
                        <Suspense fallback={<CircularProgress />}>
                            <MapTab />
                        </Suspense>
                    </TabPanel>

                    {/* Likes Tab */}
                    <TabPanel value={currentTab} index={1}>
                        <TableContainer>
                            <Table stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                            <CustomTableCell<PrayerDataType>
                                                property={"user"}
                                                isSorting={false}
                                                order={sortOrder}
                                                orderBy={sortBy}
                                                createSortHandler={createSortHandler}
                                            >
                                                User
                                            </CustomTableCell>
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                            <CustomTableCell<PrayerDataType>
                                                property={"time"}
                                                order={sortOrder}
                                                orderBy={sortBy}
                                                createSortHandler={createSortHandler}
                                            >
                                                Duration
                                            </CustomTableCell>
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                            <CustomTableCell<PrayerDataType>
                                                property={"event_id"}
                                                order={sortOrder}
                                                orderBy={sortBy}
                                                createSortHandler={createSortHandler}
                                            >
                                                Event ID
                                            </CustomTableCell>
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 600, color: "#374151" }}>
                                            <CustomTableCell<PrayerDataType>
                                                property={"createdAt"}
                                                order={sortOrder}
                                                orderBy={sortBy}
                                                createSortHandler={createSortHandler}
                                            >
                                                Player Time
                                            </CustomTableCell>
                                        </TableCell>

                                        <TableCell sx={{ fontWeight: 600, color: "#374151" }}>Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {prayerLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={7} sx={{ textAlign: "center", py: 4 }}>
                                                <CircularProgress size={40} />
                                            </TableCell>
                                        </TableRow>
                                    ) : pyayers?.data?.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} sx={{ textAlign: "center", py: 4 }}>
                                                <Typography variant="body2" sx={{ color: "#6B7280" }}>
                                                    No prayer found
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pyayers?.data?.map((prayer) => (
                                            <TableRow key={prayer.id} hover>
                                                <TableCell>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                        {prayer?.user?.first_name || prayer?.user?.last_name
                                                            ? `${prayer?.user?.first_name || ""} ${
                                                                  prayer?.user?.last_name || ""
                                                              }`.trim()
                                                            : "N/A"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">
                                                        {" "}
                                                        {formatTime(prayer?.time || 0)}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">
                                                        {" "}
                                                        {prayer?.event_id || "N/A"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">
                                                        {" "}
                                                        {formatDate(prayer?.createdAt) || "N/A"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Box sx={{ display: "flex", flexWrap: "wrap" }}>
                                                        <Tooltip
                                                            title={
                                                                prayer?.latitude == "0.0" && prayer?.longitude == "0.0"
                                                                    ? "Map view not available."
                                                                    : "view map"
                                                            }
                                                            placement="right"
                                                        >
                                                            <span>
                                                                <IconButton
                                                                    disabled={
                                                                        prayer?.latitude == "0.0" &&
                                                                        prayer?.longitude == "0.0"
                                                                    }
                                                                    size="small"
                                                                    onClick={() => handleViewMapClick(prayer)}
                                                                    sx={{ py: 1 }}
                                                                >
                                                                    <Map sx={{ fontSize: "1.125rem" }} />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    </Box>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <Box sx={{ m: 4 }}>
                            <CustomPagination<PrayerDataType>
                                filteredData={pyayers?.data || []}
                                page={page}
                                limit={limit}
                                total={totalCount || 0}
                                handlePageSizeChange={handlePageSizeChange}
                                handleChangePage={handleChangePage}
                                name="Prayers"
                            />
                        </Box>
                        <MapViewModal open={viewMapOpen} onClose={handleCloseViewMapClick} prayer={viewMap} />
                    </TabPanel>
                </Box>
            </Paper>
        </Box>
    )
}

export default PrayerManagement
