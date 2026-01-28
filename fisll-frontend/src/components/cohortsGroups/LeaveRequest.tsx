import { Box, Typography, Avatar, Dialog, useTheme, Stack, useMediaQuery, DialogTitle, IconButton, DialogContent, LinearProgress, Chip, } from '@mui/material';
import CloseIcon from "@mui/icons-material/Close"
import { useGetLeaveRequestApprovedReject, useUpdateGroupLeaveRequestMutation } from '@/services/cohortsGroup';
import { useEffect, useState } from 'react';
import { formatDate, getAvatarColor, getAvatarInitials, getStatusColor, STATUS } from '@/util';
import { getCohortGroupLeaveRequestResponse } from '@/services/cohortsGroup/cohortsGroupType';
import { CalendarToday } from '@mui/icons-material';
interface LeaveRequestProps {
    openLeaveRequestDialog: boolean;
    setOpenLeaveRequestDialog: (value: boolean) => void;
    viewData: any;
}

const LeaveRequest = ({ openLeaveRequestDialog, setOpenLeaveRequestDialog, viewData }: LeaveRequestProps) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"))
    const [groupid, setGroupid] = useState("")
    const { data: groupListingData, isPending: groupsStatsPending } = useGetLeaveRequestApprovedReject(groupid)
    const { mutate: updateLeaveRequest, isPending: isPendingUpdate } = useUpdateGroupLeaveRequestMutation({
            onSuccess: () => {
                console.log("User added to sandbox successfully.")                
            }
        })
    console.log("groupListingData",groupListingData)

    useEffect(() => {
        setGroupid(viewData.id)
    }, [viewData])

    const RequestSubmit = (user:getCohortGroupLeaveRequestResponse, status:string) => {
        console.log("userasasass",status, user)
        const payload = {
            group_id: groupid,
            user_id: user.user.id,
            status: status
        }
        updateLeaveRequest(payload)
    }

    return (
        <Dialog
            open={openLeaveRequestDialog}
            maxWidth="md"
            fullWidth
            fullScreen={isMobile}
            PaperProps={{
                sx: {
                    height: isMobile ? "100vh" : "80vh",
                    maxHeight: "80vh",
                    borderRadius: isMobile ? 0 : 2,
                },
            }}
        >
            <DialogTitle
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    p: 2,
                    borderBottom: `1px solid ${theme.palette.divider}`,
                }}
            >
                <Stack direction="row" alignItems="center" spacing={2} flex={1}>
                    <Avatar src={viewData?.avatar} sx={{ bgcolor: "primary.main" }}>{viewData?.name?.slice(0, 1)}</Avatar>
                    <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {viewData?.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                            Group member: {viewData?.members?.length}
                        </Typography>
                    </Box>                   
                </Stack>
                <IconButton onClick={() => setOpenLeaveRequestDialog(false)} size="small" sx={{ ml: 1 }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ mt: 2 }}>
                { groupListingData?.data?.length !== undefined && groupListingData?.data?.length > 0 && ( <Typography variant="h6" sx={{ fontWeight: 600 }}>Leave Group Request List</Typography>)}
                    <Box display="flex" flexWrap="wrap" gap={2} sx={{ mt: 2 }}>
                        {groupsStatsPending && (
                            <Box sx={{ width: '100%' }}>
                                <LinearProgress />
                            </Box>
                        )}
                        {groupListingData?.data?.length === 0 && (
                            <Box sx={{ width: '100%', alignItems: "center", justifyContent: "center", display: "flex", flexDirection: "column" }}>
                                <Typography variant="body1" sx={{ color: "text.secondary" }}>
                                    No Leave Request Found
                                </Typography>
                            </Box>
                        )}
                        {groupListingData?.data?.map((user, index) => (
                            <Box
                                key={index}
                                sx={{
                                    position: "relative",
                                    width: 250,
                                    p: 1.5,
                                    borderRadius: 2,
                                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    bgcolor: "#fff",
                                }}
                            >
                                <Box
                                    sx={{
                                        position: "absolute",
                                        top: 0,
                                        right: 0,
                                        p: 1,                                        
                                    }}
                                >
                                     <Chip
                                        label={`${STATUS[(user.status as keyof typeof STATUS)]?.label}`}
                                        size="small"
                                        sx={{
                                            backgroundColor: getStatusColor(user.status).backgroundColor,
                                            color: getStatusColor(user.status).color,
                                            textTransform: "capitalize",
                                        }}
                                    />
                                </Box>
                                <Avatar
                                    sx={{
                                        width: 85,
                                        height: 85,
                                        backgroundColor: getAvatarColor(user?.user?.first_name),
                                        mb: 0.5,
                                    }}
                                    src={user?.user?.profile_url || undefined}
                                >
                                    {getAvatarInitials(
                                        `${user?.user?.first_name || ""} ${user?.user?.last_name || ""}`
                                    )}
                                </Avatar>
                                <Typography
                                    variant="body2"
                                    align="center"
                                    sx={{ fontWeight: 500, fontSize: 14 }}
                                >
                                    {`${user?.user?.first_name} ${user?.user?.last_name}`}
                                </Typography>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                                    <CalendarToday sx={{ fontSize: 16, color: "text.secondary" }} />
                                    <Typography variant="body2" color="text.secondary">
                                        {formatDate(user?.createdAt)}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mt: 1,
                                        gap: 0.5,                                        
                                    }}
                                >
                                    <IconButton title='Approve' disabled={isPendingUpdate} onClick={() => {RequestSubmit(user,STATUS.approved.value)}} >    
                                        <Typography variant="body2" fontWeight={700} color="primary">Approve</Typography>
                                    </IconButton>
                                    <IconButton title='Reject' disabled={isPendingUpdate} onClick={() => {RequestSubmit(user,STATUS.rejected.value)}} >    
                                        <Typography variant="body2" fontWeight={700} color="error">Reject</Typography>
                                    </IconButton>
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>
            </DialogContent>

        </Dialog>
    );
};

export default LeaveRequest;
