import { capitalize } from "@thirteen-13/string-utility";
import { useParams, Link as RouterLink } from "react-router";
import React, { Dispatch, SetStateAction, useState } from "react"
import { COURSE_CONTENT_TYPES, COURSE_STATUS_VALUES, ModuleSectionDataType, TASK_TYPES } from "@/services/course/types";
import { Box, Chip, Divider, IconButton, List, ListItem, ListItemIcon, ListItemText, Typography } from "@mui/material";
import SendNotificationDialog from "./send-notification";
import { downloadFile, formatDuration, getStatusColor, STATUS } from "@/util";
import { getTypeIcon } from "@/components/common/getTypeIcon";

import FlagIcon from '@mui/icons-material/Flag';
import LinkIcon from '@mui/icons-material/Link';
import PeopleIcon from '@mui/icons-material/People';
import RepeatIcon from '@mui/icons-material/Repeat';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import DownloadForOfflineIcon from '@mui/icons-material/DownloadForOffline';

type Props = {
    module_id: string;
    handleContentMenuClick: (event: React.MouseEvent<HTMLElement>, content: ModuleSectionDataType) => void;
    sections: ModuleSectionDataType[];
    setIsVideoPlayerOpen: Dispatch<SetStateAction<boolean>>
    setSelectedContent: Dispatch<SetStateAction<ModuleSectionDataType | undefined>>
    setParticipantsModalOpen: Dispatch<SetStateAction<boolean>>
    setIsAudioPlayerOpen: Dispatch<SetStateAction<boolean>>
    setVideoDetails: Dispatch<SetStateAction<{ name: string, video_sign_url: string } | undefined>>;
}
const stageInfo = { label: STATUS.processing.value, color: "#607d8b" }
const SectionListing = ({ setVideoDetails, sections, handleContentMenuClick, setIsVideoPlayerOpen, setSelectedContent, setParticipantsModalOpen, setIsAudioPlayerOpen }: Props) => {
    const [sendNotificationOpen, setSendNotificationOpen] = useState(false);
    const [sectionId, setSectionId] = useState<string>();
    const { id } = useParams<{ id: string }>();

    return (
        <>
            <List component="div">
                {sections?.map((content, index) => (
                    <React.Fragment key={content.id}>
                        <ListItem
                            sx={{
                                py: 2,
                                borderRadius: 2,
                                "&:hover": {
                                    backgroundColor: "action.hover",
                                },
                                ...(content.status === COURSE_STATUS_VALUES.processing.value ? {
                                    background: `linear-gradient(45deg, ${stageInfo.color}15, ${stageInfo.color}25, ${stageInfo.color}15)`,
                                    backgroundSize: "200% 200%",
                                    animation: "gradientShift 4s ease-in-out infinite",
                                    "@keyframes gradientShift": {
                                        "0%": { backgroundPosition: "0% 50%" },
                                        "50%": { backgroundPosition: "100% 50%" },
                                        "100%": { backgroundPosition: "0% 50%" },
                                    }
                                } : {})
                            }}
                            secondaryAction={
                                <IconButton onClick={(e) => handleContentMenuClick(e, content)}>
                                    <MoreVertIcon />
                                </IconButton>
                            }
                        >
                            <ListItemIcon>
                                <DragIndicatorIcon sx={{ color: "text.disabled", mr: 1 }} />
                                {getTypeIcon(content.type)}
                            </ListItemIcon>
                            <ListItemText
                                primary={
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                            {index + 1}. {content.title}
                                        </Typography>
                                        <Chip
                                            label={content.type}
                                            size="small"
                                            sx={{
                                                backgroundColor: `${COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color}15`,
                                                color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                textTransform: "capitalize",
                                            }}
                                        />
                                        <Chip label={capitalize(content.status)} size="small" sx={{ backgroundColor: getStatusColor(content.status).backgroundColor, color: getStatusColor(content.status).color }} />
                                    </Box>
                                }
                                secondary={
                                    <Box>
                                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                            {content.description}
                                        </Typography>
                                        {
                                            content.type === 'video' && (
                                                <Box sx={{ display: "flex", gap: 2 }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Duration: {formatDuration(parseFloat(`${content.duration || 0}`))}
                                                    </Typography>
                                                </Box>
                                            )
                                        }
                                        {content.type === 'meeting' && (
                                            <Box component="a" href={content.source} target="_blank" sx={{ ":hover": { textDecoration: 'underline' }, textDecoration: "none", display: "flex", alignItems: "center", gap: 0.5 }}>
                                                <LinkIcon sx={{
                                                    fontSize: 12,
                                                    color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                }} />
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{ textTransform: "capitalize" }}
                                                >
                                                    Meeting Link
                                                </Typography>
                                            </Box>
                                        )}
                                        {content?.task_type && (
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                                <FlagIcon
                                                    sx={{
                                                        fontSize: 12,
                                                        color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                    }}
                                                />
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{ textTransform: "capitalize", pr: 2 }}
                                                >
                                                    {TASK_TYPES.single_time.value === content.task_type ? "Single Time" : ""}
                                                    {TASK_TYPES.multi_day.value === content.task_type ? "Multi Day" : ""}
                                                    {TASK_TYPES.referral.value === content.task_type ? "Referral" : ""}
                                                </Typography>
                                                {content.task_type === TASK_TYPES.multi_day.value && <>
                                                    <ScheduleIcon sx={{
                                                        fontSize: 12,
                                                        color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                    }} />
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ textTransform: "capitalize", pr: 2 }}
                                                    >
                                                        {content.task_interval} Day Interval
                                                    </Typography>
                                                    <RepeatIcon sx={{
                                                        fontSize: 12,
                                                        color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                    }} />
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ textTransform: "capitalize", pr: 2 }}
                                                    >
                                                        {content?.task_count} Uploads
                                                    </Typography>
                                                </>}
                                                {content?.auto_approve_task &&
                                                    <>
                                                        <AutoAwesomeIcon sx={{
                                                            fontSize: 12,
                                                            color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                        }} />
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            sx={{ textTransform: "capitalize" }}
                                                        >
                                                            Auto Approved
                                                        </Typography>
                                                    </>
                                                }
                                                {content.task_type === TASK_TYPES.referral.value && <>
                                                    <PeopleIcon sx={{
                                                        fontSize: 12,
                                                        color: COURSE_CONTENT_TYPES?.[content.type as keyof typeof COURSE_CONTENT_TYPES]?.color,
                                                    }} />
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ textTransform: "capitalize" }}
                                                    >
                                                        {content?.referral_count} Referrals
                                                    </Typography>
                                                </>
                                                }
                                            </Box>
                                        )}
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
                            {![STATUS.rejected.value, STATUS.processing.value].includes(`${content.status}`) && <>
                                {content?.type === COURSE_CONTENT_TYPES.pdf.value && (
                                    <IconButton title="Download" onClick={() => { downloadFile(content.source, content.title) }} >
                                        <DownloadForOfflineIcon sx={{ fontSize: 24 }} />
                                    </IconButton>
                                )}
                                {(content?.type === COURSE_CONTENT_TYPES.task.value && [TASK_TYPES.single_time.value, TASK_TYPES.multi_day.value].includes(`${content.task_type}`)) && (
                                    <RouterLink title="View Submissions" to={`/games/${id}/submitted-task/${content.id}`}>
                                        {getTypeIcon(content.type)}
                                    </RouterLink>
                                )}
                                {(content?.status !== COURSE_STATUS_VALUES?.processing?.value && content.type === COURSE_CONTENT_TYPES.video.value) &&
                                    <IconButton title="Play Video" onClick={() => {
                                        // setSelectedContent(content); 
                                        setVideoDetails({
                                            name: content?.title || "",
                                            video_sign_url: content?.source || ""
                                        });
                                        setIsVideoPlayerOpen(true)

                                    }} >
                                        <PlayArrowIcon sx={{ fontSize: 24 }} />
                                    </IconButton>
                                }
                                {(content.type === COURSE_CONTENT_TYPES.audio.value) &&
                                    <IconButton title="Play Audio" onClick={() => {
                                        setSelectedContent(content);
                                        setIsAudioPlayerOpen(true);
                                    }} >
                                        <PlayArrowIcon sx={{ fontSize: 24 }} />
                                    </IconButton>
                                }

                                {content?.type === COURSE_CONTENT_TYPES.meeting.value && (
                                    <>
                                        <IconButton title="Participants" onClick={() => {
                                            setSelectedContent(content);
                                            setParticipantsModalOpen(true)
                                        }} >
                                            <PeopleIcon sx={{ fontSize: 24 }} />
                                        </IconButton>
                                        <IconButton title="Send Notification" onClick={() => {
                                            setSectionId(content.id);
                                            setSendNotificationOpen(true);
                                        }} >
                                            <NotificationsIcon sx={{ fontSize: 24 }} />
                                        </IconButton>
                                    </>
                                )}
                                {(content.type === COURSE_CONTENT_TYPES.image.value && content.source) && (
                                    <Box sx={{ mr: 2 }}>
                                        <img
                                            src={content.source || ""}
                                            alt={content.title}
                                            style={{
                                                width: 80,
                                                height: 60,
                                                objectFit: "cover",
                                                borderRadius: 8,
                                            }}
                                        />
                                    </Box>
                                )}
                            </>}
                        </ListItem>
                        {index < sections.length - 1 && <Divider />}
                    </React.Fragment>
                ))}
            </List >
            <SendNotificationDialog open={sendNotificationOpen} onClose={() => { setSectionId(undefined); setSendNotificationOpen(false) }} section_id={sectionId || ""} />
        </>
    )
}
export default SectionListing;
