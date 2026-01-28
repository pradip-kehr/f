import { useState } from "react"
import { Link } from "react-router"
import CustomPagination from "@/components/common/CustomPagination"
import TableSkeleton from "@/components/common/table-skeleton"
import { useUserFriendList } from "@/services/user"
import { UserDataType } from "@/services/user/types"
import { DEFAULT_LIMIT, formatDate, getAvatarColor, getAvatarInitials } from "@/util"
import { Avatar, Box, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material"

const UserFriendList = ({user}: {user?: UserDataType}) => {  
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(DEFAULT_LIMIT)
     const {data: userFriendList, isFetching: friendLoading} = useUserFriendList({ id: user?.id || "", page, pageSize });
    console.log("userFriendList",userFriendList,friendLoading)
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
                        Friend List
                    </Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 600 }}>Profile Image</TableCell>                                 
                                    <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>  
                                    <TableCell sx={{ fontWeight: 600 }}>Display Name</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Created At</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {!friendLoading && userFriendList?.data?.map((activity: UserDataType) => (
                                    <TableRow key={activity.createdAt}>
                                        <TableCell>
                                            <Box component={Link} to={`/users/${activity?.username}`} sx={{ display: "flex", alignItems: "center", gap: 2, textDecoration: "none", color: "#000" }}>
                                                <Avatar
                                                    sx={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: getAvatarColor(activity?.first_name),
                                                        fontSize: "0.875rem",
                                                        fontWeight: 600,
                                                    }}
                                                    src={activity?.profile_url || undefined}
                                                >
                                                    {getAvatarInitials(`${activity?.first_name || ""} ${activity?.last_name || ""}`)}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                        {`${activity?.first_name || ""} ${activity?.last_name || ""}`.trim() || "N/A"}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>                                      
                                        <TableCell>{activity.email}</TableCell>                                        
                                        <TableCell>{activity.display_name}</TableCell>                                        
                                        <TableCell>{formatDate(activity.createdAt)}</TableCell>                                        
                                    </TableRow>
                                ))}
                                {userFriendList?.data?.length === 0 &&
                                    <TableRow>
                                        <TableCell colSpan={8} sx={{ textAlign: "center" }}>
                                            No Data Found
                                        </TableCell>
                                    </TableRow>
                                }
                                {friendLoading &&
                                    <TableSkeleton rows={3} columns={7} />
                                }
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <CustomPagination<UserDataType>
                        filteredData={userFriendList?.data || []}
                        page={page}
                        limit={pageSize}
                        total={userFriendList?.total || 0}
                        handlePageSizeChange={handlePageSizeChange}
                        handleChangePage={handleChangePage}
                        name="Tenants"
                    />
                </CardContent>
            </Card>
        </>
    )
}
export default UserFriendList;
