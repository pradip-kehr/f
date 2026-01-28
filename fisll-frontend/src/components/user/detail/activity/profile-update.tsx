import CustomPagination from "@/components/common/CustomPagination"
import { ProfileUpdateActivityType } from "@/services/user/types"
import { DEFAULT_LIMIT, formatDate } from "@/util"
import { alpha, Box, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from "@mui/material"
import { titleCase, toSpaceCase } from "@thirteen-13/string-utility"
import { useState } from "react"

type Props = {
    activityData?: ProfileUpdateActivityType[]
}
const ProfileUpdateActivity = ({ activityData }: Props) => {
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
    const paginatedData = activityData?.slice((page - 1) * limit, page * limit)
    return (
        <>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Changes</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {paginatedData?.map((log, key) => (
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
                                    <FieldChangeList data={log?.data || "[]"} />
                                </TableCell>
                                <TableCell>{formatDate(log.created_at)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <CustomPagination<ProfileUpdateActivityType>
                filteredData={paginatedData}
                page={page}
                limit={limit}
                total={activityData?.length || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="profile update activity"
            />
        </>
    )
}

export default ProfileUpdateActivity;

type Change = {
    field: string
    oldValue: string
    newValue: string
}

type FieldChangeProps = {
    data: string
    initialVisible?: number
}

const FieldChangeList = ({ data, initialVisible = 3 }: FieldChangeProps) => {
    const parsed: Change[] = JSON.parse(data)
    const [visibleCount, setVisibleCount] = useState(initialVisible)

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            {parsed.slice(0, visibleCount).map((change, idx) => (
                <Box key={idx} display="flex" gap={1} flexWrap="wrap" alignItems="center">
                    <Typography fontWeight={600}>
                        {toSpaceCase(titleCase(change.field))}:
                    </Typography>
                    <Typography color="error.main" fontWeight={500}>
                        {`${change.oldValue || null}`}
                    </Typography>
                    <Typography fontWeight={500}>→</Typography>
                    <Typography color="success.main" fontWeight={500}>
                        {`${change.newValue || null}`}
                    </Typography>
                </Box>
            ))}
            {visibleCount < parsed?.length &&
                <Typography
                    onClick={() => setVisibleCount(parsed.length)}
                    sx={{ alignSelf: 'flex-start', mt: 1, cursor: "pointer", color: "info.main" }}
                >
                    Show More
                </Typography>}
            {initialVisible < visibleCount && <Typography
                onClick={() => setVisibleCount(initialVisible)}
                sx={{ alignSelf: 'flex-start', mt: 1, cursor: "pointer", color: "info.main" }}
            >
                hide
            </Typography>
            }
        </Box>
    )
}
