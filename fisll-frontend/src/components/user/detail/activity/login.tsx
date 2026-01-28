import { useState } from "react"
import { DEFAULT_LIMIT, formatDate } from "@/util"
import { LoginActivityType } from "@/services/user/types"
import { alpha, Box, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from "@mui/material"
import CustomPagination from "@/components/common/CustomPagination"

import TabletIcon from "@mui/icons-material/Tablet"
import ComputerIcon from "@mui/icons-material/Computer"
import SmartphoneIcon from "@mui/icons-material/Smartphone"

type Props = {
    loginActivityData?: LoginActivityType[]
}
const LoginActivity = ({ loginActivityData }: Props) => {
    const theme = useTheme()
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(DEFAULT_LIMIT)
    const handleChangePage = (_: React.ChangeEvent<unknown>, value: number) => {
        setPage(value)
    }
    const handlePageSizeChange = (newSize: number) => {
        setLimit(newSize)
        setPage(1)
    }
    const paginatedData = loginActivityData?.slice((page - 1) * limit, page * limit)

    const getDeviceIcon = (device: string) => {
        switch (device.toLowerCase()) {
            case "web":
            case "desktop":
                return <ComputerIcon fontSize="small" />
            case "mobile":
                return <SmartphoneIcon fontSize="small" />
            case "tablet":
                return <TabletIcon fontSize="small" />
            default:
                return <SmartphoneIcon fontSize="small" />
        }
    }

    return (
        <>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Device</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loginActivityData?.map((log, key) => (
                            <TableRow key={key}>
                                <TableCell>
                                    <Chip
                                        label={log?.type}
                                        size="small"
                                        sx={{
                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                            color: theme.palette.primary.main,
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                        {getDeviceIcon(log.clientType || "")}
                                        <Typography variant="body2">{log.clientType}</Typography>
                                    </Box>
                                </TableCell>
                                <TableCell>{formatDate(log.created_at)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <CustomPagination<LoginActivityType>
                filteredData={paginatedData}
                page={page}
                limit={limit}
                total={loginActivityData?.length || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="login activity"
            />
        </>
    )
}

export default LoginActivity