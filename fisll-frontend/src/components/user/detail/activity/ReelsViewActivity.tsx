import { DEFAULT_LIMIT, formatDate } from "@/util"
import { alpha, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, useTheme } from "@mui/material"
import { useNavigate } from "react-router"
import CustomPagination from "@/components/common/CustomPagination"
import { useEffect, useState } from "react"
import { useUserViewReelsList } from "@/services/user"
import TableSkeleton from "@/components/common/table-skeleton"
const ReelsViewActivity = ({ viewData, total, id }: any) => {
    const theme = useTheme()
    const navigate = useNavigate()
    const [result,setResult] = useState<any>(viewData)
    const [totalRecord,setTotalRecord] = useState(total)
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(DEFAULT_LIMIT)
    const handlePageSizeChange = (newSize: number) => {
        setLimit(newSize)
        setPage(1)
    }
    const handleChangePage = (_: React.ChangeEvent<unknown>, value: number) => {
        setPage(value)
    }
    
    const { data: userViewReelsList, isFetching: viewReelsLoading } = useUserViewReelsList({ id: id || "", page: page, pageSize: limit });    
    useEffect(() => {
        if (userViewReelsList?.data) {
            setResult(userViewReelsList?.data)
            setTotalRecord(userViewReelsList?.total || 0)
        }
    }, [userViewReelsList])
    return (
        <>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Title</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Watch Time</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Views</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Likes</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Comments</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Watched AT</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        { !viewReelsLoading && result?.map((item:any, key:number) => (
                            <TableRow key={key}>
                                <TableCell>
                                    <Chip
                                        onClick={() => navigate(`/reels/${item?.reel_id}`)}
                                        label={item?.reel_id}
                                        size="small"
                                        sx={{
                                            backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                            color: theme.palette.primary.main,
                                        }}
                                    />
                                </TableCell>
                                <TableCell>{item?.reel?.name}</TableCell>
                                <TableCell>{item?.watch_time}</TableCell>
                                <TableCell>{item?.reel?.total_views}</TableCell>
                                <TableCell>{item?.reel?.total_likes}</TableCell>
                                <TableCell>{item?.reel?.total_comments}</TableCell>
                                <TableCell>{formatDate(item?.createdAt)}</TableCell>
                            </TableRow>
                        ))}
                        {viewReelsLoading && <TableSkeleton />}
                    </TableBody>
                </Table>
            </TableContainer>
            <CustomPagination<{ createdAt: string, reel_id: string,watch_time: string }>
                filteredData={result}
                page={page || 1}
                limit={limit || DEFAULT_LIMIT}
                total={totalRecord || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Reels View Activity"
            />
        </>
    )
}

export default ReelsViewActivity