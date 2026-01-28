import { useEffect, useState } from "react"
import {
    Box,
    Button,
    IconButton,
    Stack,
    Typography,
    alpha,
    Grid,
    Avatar,
    TextField,
    InputAdornment,
    Card,
    useTheme,
    Select,
    MenuItem,
    CardContent,
    Menu,
    ListItemIcon,
} from "@mui/material"

import EditIcon from "@mui/icons-material/Edit"
import StyleIcon from "@mui/icons-material/Style"
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline"
import { formatDate, getAvatarColor, getAvatarInitials } from "@/util"
import CustomPagination from "../common/CustomPagination"
import { useAddGroupMembers, useCreateCohortGroup, useGetGroupCount, useUpdateCohortGroup, useGetGroupsListStats, useUploadCohortAvatarImage } from "@/services/cohortsGroup"
import AddCohortGroup from "./AddCohortsGroup"
import { useGetAllUsersList } from "@/services/gamification"
import { Clear, Search, People, CalendarMonth, GroupAdd, Chat, Add, Group, Logout, Forum, MoreVert } from "@mui/icons-material"
import ViewCohortGroup from "./ViewCohortGroup"
import { GroupCardSkeleton } from "./GroupCardSkeleton"
import GroupChat from "./GroupChat"
import DotUpDownLoader from "../common/dot-loader"
import useDebounce from "@/hooks/useDebounce"
import LeaveRequest from "./LeaveRequest"
import AssessmentIcon from '@mui/icons-material/Assessment'
import { GROUP_TYPE } from "@/services/cohortsGroup/cohortsGroupType"
import { useNavigate } from "react-router"
import GroupReports from "./GroupReports"

export default function CohortGroupsComponent() {
    const theme = useTheme();
    const navigate = useNavigate()
    const [openDialog, setOpenDialog] = useState(false)
    const [page, setPage] = useState(1)
    const [type, setType] = useState(localStorage.getItem("groupType") || GROUP_TYPE.COHORT);
    const [pageSize, setPageSize] = useState(10)
    const [search, setSearchTerm] = useState("")
    const [editData, setEditData] = useState<any | null>(null)
    const [openViewDialog, setOpenViewDialog] = useState(false)
    const [openChatDialog, setOpenChatDialog] = useState(false)
    const [openLeaveRequestDialog, setOpenLeaveRequestDialog] = useState(false)
    const [viewData, setViewData] = useState<any | null>(null)
    const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null)
    const [openReportsDialog, setOpenReportsDialog] = useState(false)
    const [selectedGroup, setSelectedGroup] = useState<any | null>(null)

    // const [unreadCount, setUnreadCount] = useState<any | null>(null);
    const debouncedSearchTerm = useDebounce(search, 300)
    const { data: groupListingData, isPending: groupsStatsPending } = useGetGroupsListStats({ page, pageSize, search: debouncedSearchTerm, type: type })
    const { data: users } = useGetAllUsersList();
    const { data: groupCount, isPending: groupCountPending } = useGetGroupCount();
    const { mutate: createCohort, isPending: isPendingAddUser } = useCreateCohortGroup({
        onSuccess: () => {
            console.log("User added to sandbox successfully.")
            setOpenDialog(false)
        }
    });
    // const userId = useAppSelector((store) => store?.user?.details?.username);
    // const client = useAgoraChat(userId?.replace(/-/g, "")!);

    // const getUnreadCounts = async (chatClient: AgoraChat.Connection) => {
    //     try {
    //         const res = await chatClient.getConversationlist({
    //             pageSize: 50
    //         });
    //         const unreadList = res?.data?.channel_infos
    //             .filter((conv: any) => conv?.lastMessage?.chatType === "groupchat")
    //             .map((conv: any) => ({
    //                 groupId: conv.lastMessage.to,
    //                 unread: conv.unread_num
    //             }));
    //         return unreadList;
    //     } catch (error) {
    //         console.log(error, "error")
    //     }
    // };
    // useEffect(() => {
    //     const checkUnreadCounts = async () => {
    //         if (client) {
    //             console.log(client, "client123")
    //             const unreadCount = await getUnreadCounts(client);
    //             setUnreadCount(unreadCount)
    //         }
    //     }
    //     checkUnreadCounts()
    // }, [client, groupListingData])


    const { mutate: updateCohort, isPending: isPendingUpdate } = useUpdateCohortGroup({
        onSuccess: () => {
            console.log("User added to sandbox successfully.")
            setOpenDialog(false)
        }
    })
    const { mutateAsync: uploadThumbnail, isPending: imageUploadLoading } = useUploadCohortAvatarImage(() => {
        console.log("User added to sandbox successfully.")
    });
    const { mutate: addMemberInGroup, isPending: isPendingAddMember } = useAddGroupMembers({
        onSuccess: () => {
            console.log("User added to sandbox successfully.")
            // setOpenViewDialog(false)
        }
    });
    const handleClosedDialog = () => {
        setOpenDialog(false)
        setEditData(null)
    }
    const handleClosedViewDialog = () => {
        setOpenViewDialog(false)
        setViewData(undefined);
    }
    const handleDialogSave = async (payload: Partial<any>) => {
        try {
            const payloadData = {
                name: payload.name,
                description: payload.description,
                avatar: payload.avatar,
                member: payload.selectedMember,
                admin_only: payload.admin_only,
                allow_member_leave: payload.allow_member_leave,
                allow_forum: payload?.allow_forum,
                allow_member_forum: payload?.allow_member_forum,
            }
            const saveFuction = () => {
                if (editData) {
                    const payloadData = {
                        group_id: editData.id,
                        name: payload.name,
                        description: payload.description,
                        avatar: payload.avatar,
                        admin_only: payload.admin_only,
                        allow_member_leave: payload.allow_member_leave,
                        allow_forum: payload?.allow_forum,
                        allow_member_forum: payload?.allow_member_forum,
                    }
                    updateCohort(payloadData)
                } else {
                    createCohort(payloadData)
                }
            }
            if (payload.uploadSignedUrl && payload.file) {
                uploadThumbnail({ uploadUrl: payload.uploadSignedUrl, file: payload.file, hash: payload.hash }).then(() => {
                    saveFuction();
                })
            } else {
                saveFuction();
            }

        } catch (err) {
            console.log(err, "ERRROR")
        }
    }
    const handleAddmember = async (payload: Partial<any>) => {
        try {
            const payloadData = {
                group_id: viewData?.id,
                members: payload.selectedMember,
            }
            addMemberInGroup(payloadData)
        } catch (err) {
            console.log(err, "ERRROR")
        }
    }
    const handleChangePage = (_event: unknown, newPage: number) => {
        setPage(newPage)
    }
    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value)
        setPage(1);
    }
    const openEdit = (row: any) => {
        setEditData(row)
        setOpenDialog(true)
    }
    const openView = (row: any) => {
        console.log(row, "row")
        setViewData(row)
        setOpenViewDialog(true)
    }
    useEffect(() => {
        if (viewData) {
            const groupData = groupListingData?.data?.find((item) => item.id === viewData.id)
            setViewData(groupData)
        }
    }, [groupListingData])
    const openChat = (row: any) => {
        setViewData(row)
        setOpenChatDialog(true)
    }
    const openLeaveRequest = (row: any) => {
        setViewData(row)
        setOpenLeaveRequestDialog(true)
    }
    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, group: any) => {
        event.stopPropagation()
        setMenuAnchorEl(event.currentTarget)
        setSelectedGroup(group)
    }

    const handleMenuClose = () => {
        setMenuAnchorEl(null)
        setSelectedGroup(null)
    }

    return (
        <Box sx={{ maxWidth: "100%", mx: "auto" }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Box
                        sx={{
                            p: 0,
                            borderRadius: 2,
                            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 40,
                            aspectRatio: 1
                        }}
                    >
                        <Group />
                    </Box>
                    <Box>
                        <Typography variant="h4" fontWeight={700} color="text.primary">
                            Groups Management
                        </Typography>
                        {/* <Typography variant="body2" color="text.secondary"> */}
                        {/*     Manage and organize all video reels for the app */}
                        {/* </Typography> */}
                    </Box>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Select
                        value={type}
                        onChange={(e) => {
                            setType(e.target.value)
                            localStorage.setItem("groupType", e.target.value);
                        }
                        }>
                        <MenuItem value={GROUP_TYPE.COHORT}>Cohort Group</MenuItem>
                        <MenuItem value={GROUP_TYPE.PUBLIC}>Public Group</MenuItem>
                    </Select>
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                            py: 1.5,
                            textTransform: "none",
                            fontWeight: 600,
                            boxShadow: "0 4px 20px rgba(102, 126, 234, 0.4)",
                            "&:hover": {
                                transform: "translateY(-2px)",
                                boxShadow: "0 6px 25px rgba(102, 126, 234, 0.5)",
                            },
                        }}
                        onClick={() => setOpenDialog(true)}
                    >
                        Create cohort group
                    </Button>
                </Stack>
            </Box>
            <Grid container spacing={3} sx={{ mb: 3 }}>
                {[
                    { label: "Total Groups", value: groupCount?.total_count || 0, icon: <GroupAdd />, color: "#3B82F6" },
                    {
                        label: "Public Groups",
                        value: groupCount?.public_count || 0,
                        icon: <CheckCircleOutlineIcon sx={{ fontSize: 40, color: "#4CAF50", opacity: 0.6 }} />,
                        color: "#48bb78",
                    },
                    {
                        label: "Total Cohorts Groups",
                        value: groupCount?.cohort_count || 0,
                        icon: <StyleIcon sx={{ fontSize: 40, color: "#9C27B0", opacity: 0.6 }} />,
                        color: "#e53e3e",
                    },
                ].map((stat, index) => (
                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                        <Card
                            sx={{
                                background: `linear-gradient(135deg, ${alpha(stat.color, 0.1)} 0%, ${alpha(stat.color, 0.05)} 100%)`,
                                border: `1px solid ${alpha(stat.color, 0.2)}`,
                                borderRadius: 3,
                                transition: "all 0.3s ease",
                                "&:hover": {
                                    transform: "translateY(-4px)",
                                    boxShadow: `0 12px 40px ${alpha(stat.color, 0.2)}`,
                                },
                            }}
                        >
                            <CardContent sx={{ p: 3 }}>
                                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                    <Box>
                                        {groupCountPending ? <DotUpDownLoader size={3} color={stat.color} />
                                            : <Typography variant="h3" fontWeight={700} color={stat.color}>
                                                {stat.value}
                                            </Typography>}
                                        <Typography variant="body2" color="text.secondary" fontWeight={500} >
                                            {stat.label}
                                        </Typography>
                                    </Box>
                                    <Box
                                        sx={{
                                            p: 0,
                                            borderRadius: 2,
                                            backgroundColor: alpha(stat.color, 0.1),
                                            color: stat.color,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            width: 40,
                                            aspectRatio: 1
                                        }}
                                    >
                                        {stat.icon}
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", flexDirection: "column" }}>
                <TextField
                    placeholder="Search..."
                    value={search}
                    fullWidth
                    onChange={handleSearchChange}
                    sx={{ flexGrow: 1, mb: 2 }}
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <Search sx={{ color: "#9CA3AF" }} />
                                </InputAdornment>
                            ),
                            endAdornment: search && (
                                <InputAdornment position="end">
                                    <IconButton size="small" onClick={() => setSearchTerm("")}>
                                        <Clear sx={{ fontSize: "1rem" }} />
                                    </IconButton>
                                </InputAdornment>
                            ),
                        },
                    }}
                />
            </Box>
            <Grid container spacing={3} mb={4}>
                {groupsStatsPending ? (
                    <GroupCardSkeleton count={3} />
                ) : groupListingData?.data?.length === 0 ? (
                    <Typography sx={{ color: "#6B7280" }}>No Groups found</Typography>
                ) : (
                    groupListingData?.data.map((row) => (
                        <Grid size={{ xs: 12, md: 6, lg: 4 }} key={row.id}>
                            <Card
                                sx={{
                                    borderRadius: 3,
                                    position: "relative",
                                    overflow: "hidden",
                                    p: 2,
                                    cursor: "pointer",
                                    transition: "all 0.3s ease",
                                    border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                                    display: "flex",
                                    alignItems: "center",
                                    flexDirection: "column",
                                    "&:hover": {
                                        transform: "translateY(-2px)",
                                        boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
                                        borderColor: "transparent",
                                    },
                                }}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    openChat(row)
                                }}
                            >
                                <IconButton title="More options" size="small" onClick={(e) => handleMenuOpen(e, row)}
                                    sx={{ position: 'absolute', top: 8, right: 8 }}
                                >
                                    <MoreVert />
                                </IconButton>

                                <Avatar
                                    src={row.avatar || undefined}
                                    sx={{
                                        width: 85,
                                        height: 85,
                                        mb: 2,
                                        fontSize: 18,
                                        fontWeight: 700,
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.10)",
                                        backgroundColor: getAvatarColor(row.name || ""),
                                    }}
                                >
                                    {getAvatarInitials(row.name || "")}
                                </Avatar>
                                <Typography variant="h6" fontWeight={700} align="center" gutterBottom>
                                    {row.name}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="textSecondary"
                                    align="center"
                                    sx={{
                                        mb: 1,
                                        minHeight: '73px',
                                        display: '-webkit-box',
                                        WebkitBoxOrient: 'vertical',
                                        WebkitLineClamp: 5,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                    }}
                                >
                                    {row.description || ""}
                                </Typography>
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        width: "100%",
                                    }}
                                >
                                    <Box sx={{ width: "100%" }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, my: 1 }}>
                                            <People sx={{ fontSize: 14, color: "text.secondary" }} />
                                            <Typography variant="body1" color="text.secondary">
                                                Members {row.total_members}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, my: 1 }}>
                                            <CalendarMonth sx={{ fontSize: 14, color: "text.secondary" }} />
                                            <Typography variant="body1" color="text.secondary">
                                                Created {formatDate(row.createdAt)}
                                            </Typography>
                                        </Box>
                                        {row.creator && (
                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: 1.5,
                                                    p: 2,
                                                    backgroundColor: row.creator?.id
                                                        ? alpha(theme.palette.primary.main, 0.05)
                                                        : alpha(theme.palette.grey[500], 0.05),
                                                    borderRadius: 2,
                                                    border: `1px solid ${row.creator?.id
                                                        ? alpha(theme.palette.primary.main, 0.1)
                                                        : alpha(theme.palette.grey[500], 0.1)
                                                        }`,
                                                    minHeight: 56, // Consistent height for this section
                                                }}
                                            >
                                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 1 }}>
                                                    <>
                                                        <Box
                                                            sx={{
                                                                width: 32,
                                                                height: 32,
                                                                borderRadius: "50%",
                                                                backgroundColor: alpha(theme.palette.grey[500], 0.1),
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                            }}
                                                        >
                                                            <Avatar src={row.creator?.profile_url} sx={{ width: 32, height: 32 }} />
                                                        </Box>
                                                        <Box sx={{ flex: 1 }}>
                                                            <Typography
                                                                variant="body2"
                                                                color="text.secondary"
                                                                sx={{
                                                                    WebkitBoxOrient: "vertical",
                                                                    overflow: "hidden",
                                                                }}
                                                            >
                                                                {row.creator?.display_name || `${row.creator?.first_name} ${row.creator?.last_name}`}
                                                            </Typography>
                                                        </Box>
                                                    </>
                                                </Box>
                                            </Box>
                                        )}
                                    </Box>
                                </Box>

                                {/* Actions centered below details */}
                                <Stack direction="row" spacing={3} mt={2} justifyContent="center">
                                    <IconButton title="Modify members" size="small" onClick={(e) => {
                                        e.stopPropagation()
                                        openView(row)
                                    }}>
                                        <GroupAdd sx={{ color: "#3B82F6" }} />
                                    </IconButton>
                                    {type === GROUP_TYPE.COHORT &&
                                        <IconButton title="Edit group" size="small" onClick={(e) => {
                                            e.stopPropagation()
                                            openEdit(row)
                                        }}>
                                            <EditIcon sx={{ color: "#3B82F6" }} />
                                        </IconButton>
                                    }
                                    <IconButton title="Open chat" size="small" onClick={(e) => {
                                        e.stopPropagation()
                                        openChat(row)
                                    }}>
                                        {/* {unreadCount?.find((item: any) => item.groupId === row.agora_channel_id)?.unread > 0 && ( */}
                                        {/*     <Badge badgeContent={unreadCount?.find((item: any) => item.groupId === row.agora_channel_id)?.unread} color="warning" sx={{ width: 20, height: 20 }} /> */}
                                        {/* )} */}
                                        <Chat sx={{ color: "#3B82F6" }} />
                                    </IconButton>
                                    {type === GROUP_TYPE.COHORT &&
                                        <IconButton title="Leave request" size="small" onClick={(e) => {
                                            e.stopPropagation()
                                            openLeaveRequest(row)
                                        }}>
                                            <Logout sx={{ color: "#3B82F6" }} />
                                        </IconButton>
                                    }


                                    <IconButton title="Forums" size="small" onClick={(e) => {
                                        e.stopPropagation()
                                        navigate(`/cohorts-groups/${row.id}`);
                                    }}>
                                        <Forum sx={{ color: "#3B82F6" }} />
                                    </IconButton>
                                </Stack>
                            </Card>
                        </Grid>
                    ))
                )}
            </Grid>

            <Menu
                anchorEl={menuAnchorEl}
                open={Boolean(menuAnchorEl)}
                onClose={handleMenuClose}
                onClick={handleMenuClose}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <MenuItem onClick={(e) => {
                    e.stopPropagation()
                    setOpenReportsDialog(true)
                }}>
                    <ListItemIcon>
                        <AssessmentIcon fontSize="small" />
                    </ListItemIcon>
                    Group Reports
                </MenuItem>
            </Menu>
            <Box sx={{ m: 4 }}>
                <CustomPagination
                    filteredData={groupListingData?.data || []}
                    page={page}
                    limit={pageSize}
                    total={groupListingData?.total || 0}
                    handlePageSizeChange={(newSize) => {
                        console.log(newSize)
                        setPageSize(newSize); // If you want to allow changing page size
                        setPage(1)
                    }}
                    handleChangePage={handleChangePage}
                    name="Cohorts"
                />
            </Box>
            {
                openDialog && <AddCohortGroup
                    open={openDialog}
                    onClose={handleClosedDialog}
                    initial={editData}
                    onSave={handleDialogSave}
                    users={users || []}
                    isPendingAddUser={isPendingAddUser || isPendingUpdate || imageUploadLoading}
                    group_type={type}
                />
            }
            <ViewCohortGroup
                open={openViewDialog}
                onClose={handleClosedViewDialog}
                initial={viewData}
                members={viewData?.members || []}
                onSave={handleAddmember}
                users={users || []}
                loading={isPendingAddMember}
                group_type={type}
            />
            {
                openChatDialog &&
                <GroupChat
                    openChatDialog={openChatDialog}
                    setOpenChatDialog={setOpenChatDialog}
                    viewData={viewData}
                    group_type={type}
                />
            }
            {
                openLeaveRequestDialog &&
                <LeaveRequest
                    openLeaveRequestDialog={openLeaveRequestDialog}
                    setOpenLeaveRequestDialog={setOpenLeaveRequestDialog}
                    viewData={viewData}
                />
            }
            {
                openReportsDialog && <GroupReports
                    open={openReportsDialog}
                    onClose={() => {
                        setOpenReportsDialog(false);
                        handleMenuClose();
                    }}
                    group={selectedGroup}
                />
            }
        </Box >
    )
}
