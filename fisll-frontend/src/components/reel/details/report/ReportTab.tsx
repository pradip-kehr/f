import { useGetReelReports } from "@/services/reel"
import { formatDate } from "@/util"
import {
    Avatar,
    Box,
    Divider,
    List,
    ListItem,
    ListItemAvatar,
    ListItemText,
    Paper,
    Skeleton,
    TablePagination,
    Typography,
} from "@mui/material"
import React, { useState } from "react"

type User = {
    id: string
    first_name: string
    last_name: string
    display_name: string
    profile_url: string
}

type Report = {
    id: string
    reason: string
    createdAt: string
    user: User
}

export type ReelReportTabProps = {
    reel_id: string
}

const ReportTab = ({ reel_id }: ReelReportTabProps) => {
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const { data: reelReportData, isLoading: reelReportLoading } = useGetReelReports({ id: reel_id, page, pageSize })
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage + 1) // API is 1-based, MUI is 0-based
    }

    const handlePageSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setPageSize(parseInt(event.target.value, 10))
        setPage(1)
    }

    const reports: Report[] = reelReportData?.data || []
    const totalReports = reelReportData?.total || 0

    const renderSkeletons = () => (
        <List>
            {[...Array(3)].map((_, index) => (
                <React.Fragment key={index}>
                    <ListItem alignItems="center">
                        <ListItemAvatar>
                            <Skeleton variant="circular" width={40} height={40} />
                        </ListItemAvatar>
                        <ListItemText
                            primary={<Skeleton variant="text" width="40%" />}
                            secondary={<Skeleton variant="text" width="25%" />}
                        />
                        <Skeleton variant="rounded" width={120} height={24} />
                    </ListItem>
                    {index < 2 && <Divider variant="inset" component="li" />}
                </React.Fragment>
            ))}
        </List>
    )

    return (
        <Paper variant="outlined" sx={{ mt: -3, mx: -2, border: "none" }}>
            {reelReportLoading && reports.length === 0 ? (
                renderSkeletons()
            ) : !reports || reports.length === 0 ? (
                <Box sx={{ textAlign: "center", py: 8 }}>
                    <Typography variant="h6" color="text.secondary">
                        No Reports Found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        This reel has not been reported by any users.
                    </Typography>
                </Box>
            ) : (
                <>
                    <List sx={{ p: 0 }}>
                        {reports.map((report, index) => (
                            <React.Fragment key={report.id}>
                                <ListItem alignItems="center">
                                    <ListItemAvatar>
                                        <Avatar alt={report.user.display_name} src={report.user.profile_url} />
                                    </ListItemAvatar>
                                    <Box>
                                        <ListItemText
                                            primary={`${report.user.first_name} ${report.user.last_name}`}
                                            secondary={`@${report.user.display_name} • ${formatDate(report.createdAt)}`}
                                        />
                                        <Typography variant="body2" sx={{ mb: 1 }}>
                                            <strong>Reason:</strong> {report.reason}
                                        </Typography>
                                    </Box>
                                </ListItem>
                                {index < reports.length - 1 && <Divider variant="inset" component="li" />}
                            </React.Fragment>
                        ))}
                    </List>
                    <TablePagination
                        component="div"
                        count={totalReports}
                        page={page - 1} // MUI is 0-based
                        onPageChange={handleChangePage}
                        rowsPerPage={pageSize}
                        onRowsPerPageChange={handlePageSizeChange}
                        rowsPerPageOptions={[5, 10, 25]}
                    />
                </>
            )}
        </Paper>
    )
}

export default ReportTab
