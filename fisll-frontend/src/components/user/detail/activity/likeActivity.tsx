import { formatDate } from "@/util"
import { alpha, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, useTheme } from "@mui/material"
import { useNavigate } from "react-router"

import Favorite from "@mui/icons-material/Favorite"

type Props = {
    likeData?: { likedAt: string,
					description:string,
					name:string,
					reel_id:string,
					total_comments: number,
					total_likes:number,
					total_views:number  }[]
}
const LikeActivity = ({ likeData }: Props) => {
    const theme = useTheme()
    const navigate = useNavigate()
    // const [page, setPage] = useState(1)
    // const [limit, setLimit] = useState(DEFAULT_LIMIT)
    // const handleChangePage = (_: React.ChangeEvent<unknown>, value: number) => {
    //     setPage(value)
    // }
    // const handlePageSizeChange = (newSize: number) => {
    //     setLimit(newSize)
    //     setPage(1)
    // }    
    return (
        <>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Like</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Title</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Views</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Likes</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Comments</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Like AT</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {likeData?.map((item, key) => (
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
                                <TableCell>
                                    <Favorite color="error" />
                                </TableCell>
                                 <TableCell>{item?.name}</TableCell>
                                <TableCell>{item?.total_views}</TableCell>
                                <TableCell>{item?.total_likes}</TableCell>
                                <TableCell>{item?.total_comments}</TableCell>
                                <TableCell>{formatDate(item?.likedAt)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            {/* <CustomPagination<{ createdAt: string, comment_id: string, comment: string }>
                filteredData={commentData}
                page={page}
                limit={limit}
                total={commentData?.length || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="login activity"
            /> */}
        </>
    )
}

export default LikeActivity