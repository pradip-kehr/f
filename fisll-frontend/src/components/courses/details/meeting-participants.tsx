import { COURSE_CONTENT_TYPES, CourseSUbscriberUserType as CourseSubscriberUserType, ModuleSectionDataType } from "@/services/course/types"
import { Avatar, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, InputAdornment, List, ListItem, ListItemAvatar, ListItemText, Skeleton, Stack, TextField, Typography } from "@mui/material"
import React, { useEffect, useState } from "react"
import { useGetInCompletedCoursesUser, useUpdateCourseSectionProgress } from "@/services/course"
import { Link, useParams } from "react-router"

import Close from "@mui/icons-material/Close"
import Email from "@mui/icons-material/Email"
import Search from "@mui/icons-material/Search"
import VideoCall from "@mui/icons-material/VideoCall"

type Props = {
    participantsModalOpen: boolean
    handleParticipantsModalClose: () => void
    selectedMeeting?: ModuleSectionDataType
}
const MeetingParticipants = ({ participantsModalOpen, handleParticipantsModalClose, selectedMeeting }: Props) => {
    const { id } = useParams<{ id: string }>();
    const [participants, setParticipants] = useState<CourseSubscriberUserType[]>([]);
    const [searchTerm, setSearchTerm] = useState<string>("");
    const { data: inCompletedCoursesUser, isFetching: isPending } = useGetInCompletedCoursesUser({ id, section_id: selectedMeeting?.id || "" });
    useEffect(() => {
        if (inCompletedCoursesUser?.data) {
            setParticipants(inCompletedCoursesUser?.data?.filter((participant) => {
                return (participant?.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (`${participant?.first_name || ""} ${participant?.last_name || ""}`).toLowerCase().includes(searchTerm.toLowerCase()) ||
                    participant?.email?.toLowerCase().includes(searchTerm.toLowerCase()));
            }) || [])
        }
    }, [inCompletedCoursesUser, searchTerm]);

    return (
        <div>
            <Dialog
                open={participantsModalOpen}
                onClose={handleParticipantsModalClose}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        position: "sticky",
                        top: 0,
                        backgroundColor: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        pb: 2,
                        borderBottom: "1px solid",
                        zIndex: 10,
                    }}
                >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <VideoCall />
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {selectedMeeting?.title} - Participants
                            </Typography>
                        </Box>
                    </Box>
                    <IconButton onClick={handleParticipantsModalClose} sx={{}}>
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 3 }}>
                    <Box>
                        <List sx={{ bgcolor: "background.paper", borderRadius: 2 }}>
                            <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center", mb: 3 }}>
                                <TextField
                                    autoFocus
                                    fullWidth
                                    placeholder="Search..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    slotProps={{
                                        input: {
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <Search color="action" />
                                                </InputAdornment>
                                            )
                                        }
                                    }}
                                    sx={{
                                        minWidth: 300,
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: 3,
                                            backgroundColor: "background.paper",
                                        },
                                    }}
                                />
                            </Box>
                            {!isPending && participants?.map((participant, index) => {
                                return (
                                    <React.Fragment key={index}>
                                        <UserTile participant={participant} setParticipants={setParticipants} section_id={selectedMeeting?.id || ""} />
                                        {index < participants.length - 1 && <Divider />}
                                    </React.Fragment>
                                )
                            })}
                        </List>
                        {isPending && <UserListSkeleton />}
                        {!isPending && participants.length === 0 && (
                            <Box
                                sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    py: 6,
                                    textAlign: "center",
                                }}
                            >
                                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                                    No participants
                                </Typography>
                                <Typography variant="body2" color="text.disabled">
                                    There are no participants in this meeting.
                                </Typography>
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: 3, pt: 0 }}>
                    <Button
                        onClick={handleParticipantsModalClose}
                        variant="outlined"
                    >
                        Close
                    </Button>
                    {/* <Button */}
                    {/*     variant="contained" */}
                    {/*     sx={{ */}
                    {/*         backgroundColor: getTypeColor("meeting"), */}
                    {/*         "&:hover": { */}
                    {/*             backgroundColor: getTypeColor("meeting"), */}
                    {/*             filter: "brightness(0.9)", */}
                    {/*         }, */}
                    {/*     }} */}
                    {/* > */}
                    {/*     Save Attendance */}
                    {/* </Button> */}
                </DialogActions>
            </Dialog>
        </div>
    )
}
export default MeetingParticipants

const UserTile = ({ participant,setParticipants, section_id }: { participant: CourseSubscriberUserType, section_id: string, setParticipants: React.Dispatch<React.SetStateAction<CourseSubscriberUserType[]>> }) => {
    const { mutate: updateMeetingAttendance, isPending: inProgress } = useUpdateCourseSectionProgress({
        onSuccess: (user_id:string) => {
            setParticipants(prev=>prev?.filter(file=>file.user_id!==user_id));
        }
    });
    const updateParticipantAttendance = (participant: CourseSubscriberUserType) => {
        updateMeetingAttendance({
            user_id: participant?.user_id || "",
            progress: 100,
            section_id: section_id || "",
        })
    }
    return (
        <ListItem
            sx={{
                py: 2,
                background: `linear-gradient(135deg,#10b98108 0%, #10b98103 100%)`,
                borderRadius: 2,
            }}
            secondaryAction={
                <Box sx={{ display: "flex", gap: 1 }}>
                    <Button
                        disabled={inProgress}
                        size="small"
                        variant={"contained"}
                        onClick={() => updateParticipantAttendance(participant)}
                        sx={{
                            minWidth: "auto",
                            px: 2,
                            backgroundColor: "#10b981",
                            borderColor: "#10b981",
                            color: "white",
                            "&:hover": {
                                backgroundColor: "#10b981",
                                color: "white",
                            },
                        }}
                    >
                        {inProgress && <CircularProgress size={20} sx={{ color: "white" }} />}
                        {inProgress ? "Updating..." : "Present"}
                    </Button>
                </Box>
            }
        >
            <Link to={`/users/${participant.username}`} style={{ textDecoration: 'none', color: "inherit", display: "flex", alignItems: "center", gap: 2 }}>
                <ListItemAvatar>
                    <Avatar
                        src={participant.profile_url || "./default-profile.png"}
                        sx={{
                            width: 48,
                            height: 48,
                            backgroundColor: COURSE_CONTENT_TYPES.meeting.color,
                        }}
                    >
                        FI
                    </Avatar>
                </ListItemAvatar>
            </Link>
            <ListItemText
                primary={
                    <Link to={`/users/${participant.username}`} style={{ textDecoration: 'none', color: "inherit", display: "flex", alignItems: "center", gap: 2 }}>
                        <Box sx={{ alignItems: "center", gap: 2, mb: 0.5 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                {participant.first_name || ""} {participant.last_name || ""}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {participant?.display_name || ""}
                            </Typography>
                        </Box>
                    </Link>
                }
                secondary={
                    <Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <Email sx={{ fontSize: 14 }} />
                                <Typography variant="caption" color="text.secondary">
                                    {participant?.email || ""}
                                </Typography>
                            </Box>
                        </Box>
                    </Box>
                }
                slotProps={{
                    secondary: {
                        component: 'div'
                    },
                    primary: {
                        component: "div"
                    }
                }}
            />
        </ListItem>

    )
}


export const UserListSkeleton = () => {
    return (
        <Stack spacing={2}>
            {Array.from({ length: 3 }).map((_, idx) => (
                <Box
                    key={idx}
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    p={2}
                    sx={{
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        backgroundColor: "background.paper",
                    }}
                >
                    {/* Left: Avatar + Name/Email */}
                    <Box display="flex" alignItems="center" gap={2}>
                        <Skeleton variant="circular">
                            <Avatar sx={{ width: 48, height: 48 }} />
                        </Skeleton>

                        <Box>
                            <Skeleton variant="text" width={120} height={24} />
                            <Skeleton variant="text" width={180} height={18} />
                        </Box>
                    </Box>

                    {/* Right: Button */}
                    <Skeleton
                        variant="rounded"
                        width={80}
                        height={36}
                        sx={{ borderRadius: "20px" }}
                    />
                </Box>
            ))}
        </Stack>
    );
}
