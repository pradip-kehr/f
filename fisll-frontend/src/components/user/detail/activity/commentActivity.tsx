import { formatDate } from "@/util"
import { alpha, Box, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from "@mui/material"
import { useNavigate } from "react-router"


type Props = {
    commentData?: { commentAt:string, description:string, comment_id:string, comment:string, reel_id:string, id:string, name:string, total_views:number, total_likes:number, total_comments:number }[];
    // exclusive_start_key?: lastEvaluatedKeyLike | null;
    // loadMore: () => void
}

// const CommentActivity = ({ commentData, exclusive_start_key, loadMore }: Props) => {
const CommentActivity = ({ commentData }: Props) => {
    const theme = useTheme()
    const navigate = useNavigate()
    return (
        <>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Comment</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Comments</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Likes</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Total Views</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>Time</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {commentData?.map((item, key) => (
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
                                    {item?.name}                                    
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                        <Typography variant="body2">{item?.comment}</Typography>
                                    </Box>
                                </TableCell>
                                <TableCell>
                                    {item?.total_comments}                                    
                                </TableCell>
                                <TableCell>
                                    {item?.total_likes}                                    
                                </TableCell>
                                <TableCell>
                                    {item?.total_views}                                    
                                </TableCell>
                                <TableCell>{formatDate(item?.commentAt)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>

                </Table>
            </TableContainer>
            {/* <Box sx={{ mt: 2 }} display="flex" justifyContent="center">
                {exclusive_start_key && <Button
                    variant="outlined"
                    color="primary"
                    onClick={loadMore}
                >
                    Load More
                </Button>}
            </Box> */}
        </>
    )
}

export default CommentActivity