import CustomPagination from "@/components/common/CustomPagination"
import TableSkeleton from "@/components/common/table-skeleton"
import { useUserChallengeActivities } from "@/services/challenges"
import { ReelDataType } from "@/services/reel/type"
import { UserDataType } from "@/services/user/types"
import { DEFAULT_LIMIT, formatDate } from "@/util"
import { Box, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useTheme } from "@mui/material"
import { useState } from "react"
import { useNavigate } from "react-router"

import Info from "@mui/icons-material/Info"
import PlayArrow from "@mui/icons-material/PlayArrow"

const UserUploadedReels = ({user}: {user?: UserDataType}) => {  
    const navigate = useNavigate();  
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(DEFAULT_LIMIT)
    const {data: userVideo, isPending} = useUserChallengeActivities(page,limit,user?.id,false)        
    const theme = useTheme();
    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600)
        const minutes = Math.floor((seconds % 3600) / 60)
        const secs = seconds % 60
        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
        }
        return `${minutes}:${secs.toString().padStart(2, "0")}`
    }
    const handleChangePage = (_: React.ChangeEvent<unknown>, value: number) => {
        setPage(value)
    }
    const handlePageSizeChange = (newSize: number) => {
        setLimit(newSize)
        setPage(1)
    }    
    return (
        <>
            <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                        Reels Activity
                    </Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 600 }}>Reel</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Tags</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Category</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Duration</TableCell>  
                                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>                                                                                                           
                                    <TableCell sx={{ fontWeight: 600 }}>Created At</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {!isPending && userVideo?.data?.map((activity: ReelDataType) => (
                                    <TableRow key={activity.id}>
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <PlayArrow sx={{ color: theme.palette.primary.main }} />
                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                    {activity.name}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>{activity.description}</TableCell>
                                        <TableCell>{activity.tags}</TableCell>
                                        <TableCell>{activity.category}</TableCell>
                                        <TableCell>{formatDuration(activity.duration || 0)}</TableCell>
                                        <TableCell>{activity.status}</TableCell>
                                        <TableCell>{formatDate(activity.createdAt)}</TableCell>                                        
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1,cursor: "pointer" }} onClick={() => navigate(`/reels/${activity.id}`)} >
                                                <Info sx={{ mr: 1 }} /> View Details
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {userVideo?.data?.length === 0 &&
                                    <TableRow>
                                        <TableCell colSpan={8} sx={{ textAlign: "center" }}>
                                            No Data Found
                                        </TableCell>
                                    </TableRow>
                                }
                                {isPending &&
                                    <TableSkeleton rows={3} columns={7} />
                                }
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <CustomPagination<ReelDataType>
                        filteredData={userVideo?.data || []}
                        page={page}
                        limit={limit}
                        total={userVideo?.total || 0}
                        handlePageSizeChange={handlePageSizeChange}
                        handleChangePage={handleChangePage}
                        name="Tenants"
                    />
                </CardContent>
            </Card>
        </>
    )
}
export default UserUploadedReels;