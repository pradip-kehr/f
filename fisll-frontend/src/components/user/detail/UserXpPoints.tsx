import CustomPagination from "@/components/common/CustomPagination"
import TableSkeleton from "@/components/common/table-skeleton"
import { useUserXpPointsHistory } from "@/services/user"
import { UserDataType, UserXpPointsHistoryType } from "@/services/user/types"
import { DEFAULT_LIMIT, formatDate } from "@/util"
import { Card, CardContent, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material"
import { useState } from "react"

const UserXpPoints = ({user}: {user?: UserDataType}) => {  
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(DEFAULT_LIMIT)
    const {data: userVideo, isPending} = useUserXpPointsHistory({id: user?.id || "", page, pageSize})        
    const handleChangePage = (_: React.ChangeEvent<unknown>, value: number) => {
        setPage(value)
    }
    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }    
    return (
        <>
            <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                        XP Points History
                    </Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 600 }}>Module Title</TableCell>                                  
                                    <TableCell sx={{ fontWeight: 600 }}>Earned</TableCell>  
                                    <TableCell sx={{ fontWeight: 600 }}>Created At</TableCell>
                                    {/* <TableCell sx={{ fontWeight: 600 }}>Action</TableCell> */}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {!isPending && userVideo?.data?.map((activity: UserXpPointsHistoryType) => (
                                    <TableRow key={activity.createdAt}>
                                        <TableCell>
                                            {activity.module_title}
                                        </TableCell>                                       
                                        <TableCell>{activity.earned_xp}</TableCell>                                        
                                        <TableCell>{formatDate(activity.createdAt)}</TableCell>                                        
                                        {/* <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1,cursor: "pointer" }} onClick={() => navigate(`/reels/${activity.id}`)} >
                                                <Info sx={{ mr: 1 }} /> View Details
                                            </Box>
                                        </TableCell> */}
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
                    <CustomPagination<UserXpPointsHistoryType>
                        filteredData={userVideo?.data || []}
                        page={page}
                        limit={pageSize}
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
export default UserXpPoints;
