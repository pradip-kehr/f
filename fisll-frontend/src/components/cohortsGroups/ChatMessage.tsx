
import { Box, Stack, Paper, Avatar, Typography, IconButton, Tooltip, useTheme, CircularProgress, Fade, Chip, Popover } from "@mui/material"
import { useEffect, useState } from "react"
import { CUSTOM_MESSAGE_TYPES, GROUP_TYPE, MessageType, SYSTEM_MESSAGE_TYPES } from "@/services/cohortsGroup/cohortsGroupType"
import { useAppSelector } from "@/hooks/reduxHooks"
import {
    PlayCircle,
    Reply as ReplyIcon,
    AddReaction as AddReactionIcon,
} from "@mui/icons-material"
import { TextWithLinks } from "./LinkPreviewCard"
import VideoDialog from "../reel/video-dialog"
import CustomMessage from "./CustomMessage"
import EmojiPicker, { EmojiStyle } from "emoji-picker-react"

interface ChatMessageProps {
    message: MessageType
    showTimestamp: boolean
    selectedReply?: MessageType
    setSelectedReply: (reply: MessageType) => void
    onScrollToMessage: (messageId: string) => void
    isHighlighted: boolean
    group_type: string
    sendReaction?: (data: any) => void
}

export default function ChatMessage({ message, showTimestamp, setSelectedReply, onScrollToMessage, isHighlighted, group_type, sendReaction }: ChatMessageProps) {
    const theme = useTheme()
    const [hovered, setHovered] = useState(false);
    const [isCurrentUser, setIsCurrentUser] = useState(false);
    const [emojiAnchor, setEmojiAnchor] = useState(false);
    const userId = useAppSelector((store) => store?.user?.details?.username);
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);    
    useEffect(() => {
        setIsCurrentUser(message.from === userId?.replace(/-/g, ""))
    }, [message, userId]);
    const formatTime = (date: Date) => {
        return new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
        }).format(date)
    }

    const formatDate = (date: Date) => {
        return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
        }).format(date)
    }

    return (
        <Box
            className="chat-message"
        >
            {showTimestamp && (
                <Box sx={{ textAlign: "center", my: 2 }}>
                    <Typography
                        variant="caption"
                        sx={{
                            bgcolor: "action.hover",
                            px: 1.5,
                            py: 0.5,
                            borderRadius: 3,
                            color: "text.secondary",
                        }}
                    >
                        {formatDate(new Date(message.time))}
                    </Typography>
                </Box>
            )}
            {/* Action buttons */}
            {(() => {
                if ([SYSTEM_MESSAGE_TYPES.GROUP_CREATED, SYSTEM_MESSAGE_TYPES.GROUP_MEMBER_REMOVED, SYSTEM_MESSAGE_TYPES.GROUP_UPDATED, SYSTEM_MESSAGE_TYPES.GROUP_MEMBER_ADDED].includes(message?.ext?.type || '')) {
                    return (
                        <Box sx={{ textAlign: "center", my: 2 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    bgcolor: "action.hover",
                                    px: 1.5,
                                    py: 0.5,
                                    borderRadius: 3,
                                    color: "text.secondary",
                                }}
                            >
                                {`${message.ext.user_id === userId ? "You " : `${message?.ext.actor_name}`} ${message.msg}`}
                            </Typography>
                        </Box>
                    )
                } else if ([SYSTEM_MESSAGE_TYPES.GROUP_MEMBER_PROMOTED, SYSTEM_MESSAGE_TYPES.GROUP_MEMBER_DEMOTED].includes(message?.ext?.type || '')) {
                    return (
                        <Box sx={{ textAlign: "center", my: 2 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    bgcolor: "action.hover",
                                    px: 1.5,
                                    py: 0.5,
                                    borderRadius: 3,
                                    color: "text.secondary",
                                }}
                            >
                                {`${message.ext.user_id === userId ? "You are " : `${message?.ext.actor_name} is `} ${message.msg}`}
                            </Typography>
                        </Box>
                    )
                } else {
                    return (
                        <Stack
                            className={"chatnewmessage"}
                            direction={isCurrentUser ? "row-reverse" : "row"}
                            spacing={1.5}
                            // alignItems="flex-end"
                            onMouseEnter={() => setHovered(true)}
                            onMouseLeave={() => setHovered(false)}
                            sx={{
                                transition: "all 0.3s ease",
                                bgcolor: isHighlighted
                                    ? theme.palette.mode === "dark"
                                        ? "rgba(255, 193, 7, 0.15)"
                                        : "rgba(255, 193, 7, 0.2)"
                                    : "transparent",
                                borderRadius: 2,
                                p: 1,
                                pb: 3,
                                ml: -1,
                                mr: -1,
                            }}
                        >

                            <Avatar
                                src={message.user?.avatar}
                                sx={{
                                    width: 36,
                                    height: 36,
                                    bgcolor: isCurrentUser ? "primary.main" : "secondary.main",
                                    fontSize: "0.875rem",
                                    fontWeight: 600,
                                }}
                            >
                                {message.user?.first_name?.slice(0, 1) || ""}
                            </Avatar>

                            {/* Message Content */}
                            <Stack direction="column" flex={1} spacing={0.5} sx={{ display: "flex", alignItems: isCurrentUser ? "flex-end" : "flex-start" }}>
                                {/* Sender info and time */}
                                <Stack
                                    direction={isCurrentUser ? "row-reverse" : "row"}
                                    spacing={1}
                                    alignItems="center"
                                    justifyContent={isCurrentUser ? "flex-end" : "flex-start"}
                                    width="100%"
                                    sx={{
                                        position: "relative",
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                        justifyContent={isCurrentUser ? "flex-end" : "flex-start"}
                                        flex={1}
                                    >
                                        <Typography variant="caption" sx={{ fontWeight: 600, color: "text.primary" }}>
                                            {message?.user?.display_name || `${message?.user?.first_name || ""} ${message?.user?.last_name || ""}`}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                            {formatTime(new Date(message.time))}
                                        </Typography>
                                    </Stack>
                                </Stack>
                                {message?.ext?.reply_to_msg_id && (
                                    <Paper
                                        elevation={0}
                                        onClick={() => onScrollToMessage(message.ext.reply_to_msg_id!)}
                                        sx={{
                                            p: 1,
                                            borderRadius: 1,
                                            bgcolor: theme.palette.mode === "dark" ? "rgba(76, 175, 80, 0.1)" : "rgba(76, 175, 80, 0.08)",
                                            borderLeft: `3px solid ${theme.palette.success.main}`,
                                            maxWidth: "500px",
                                            cursor: "pointer", // show clickable cursor
                                            transition: "all 0.2s ease",
                                            "&:hover": {
                                                bgcolor: theme.palette.mode === "dark" ? "rgba(76, 175, 80, 0.15)" : "rgba(76, 175, 80, 0.12)",
                                                borderLeftColor: theme.palette.success.light,
                                            },
                                        }}
                                    >
                                        <Typography variant="caption" sx={{ fontWeight: 600, color: "text.secondary", display: "block" }}>
                                            Replying to {message.ext.reply_to_sender_id === userId ? "You" : `${message.ext.reply_to_sender}`}
                                        </Typography>
                                        {message.ext.reply_to_type === "img" && (
                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    justifyContent: isCurrentUser ? "flex-end" : "flex-start",
                                                    width: "100%",
                                                    mb: 1.5,
                                                }}
                                            >
                                                <Paper
                                                    sx={{
                                                        p: 1,
                                                        borderRadius: 2,
                                                        maxWidth: "145px",
                                                        maxHeight: "350px",
                                                    }}
                                                >
                                                    <Box
                                                        component="img"
                                                        src={message.ext.reply_to_url}
                                                        alt={"shared image"}
                                                        role="img"
                                                        sx={{
                                                            width: "100%",
                                                            height: "auto",
                                                            borderRadius: 1,
                                                            objectFit: "contain",

                                                            // Makes ANY image size behave well
                                                            maxHeight: 350,
                                                            display: "block",
                                                        }}
                                                    />
                                                </Paper>
                                            </Box>
                                        )}
                                        {message.type === "txt" && (
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    color: "text.secondary",
                                                    display: "block",
                                                    mt: 0.25,
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                    whiteSpace: "nowrap",
                                                }}
                                            >
                                                "{message.ext.reply_to_content}"
                                            </Typography>
                                        )}
                                    </Paper>
                                )}
                                
                               
                                {/* Message bubble */}
                                <Box sx={{ display: "flex", justifyContent: isCurrentUser ? "flex-end" : "flex-start" }}>
                                    {message.isSending && (<Stack direction="row">
                                        <Tooltip title="sending">
                                            <IconButton
                                                size="small"
                                            >
                                                <CircularProgress size={20} color="inherit" />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                    )}
                                    {message.type === "img" && (
                                        <Box
                                            sx={{
                                                display: "flex",
                                                justifyContent: isCurrentUser ? "flex-end" : "flex-start",
                                                width: "100%",
                                                mb: 1.5,
                                            }}
                                            onClick={() => {
                                                window.open(message.url ?? "", "_blank", "noopener,noreferrer");
                                            }}
                                        >
                                            <Paper
                                                sx={{
                                                    p: 1,
                                                    borderRadius: 2,
                                                    maxWidth: "70%",
                                                    bgcolor: "background.paper",
                                                    border: "1px solid",
                                                    borderColor: "divider",
                                                    cursor: "pointer",
                                                    transition: "all 0.2s ease",
                                                    "&:hover": {
                                                        boxShadow: (theme) => `0 4px 12px ${theme.palette.primary.main}40`,
                                                        borderColor: "primary.main",
                                                    },

                                                    ...(isCurrentUser
                                                        ? {
                                                            borderTopRightRadius: 4,
                                                        }
                                                        : {
                                                            borderTopLeftRadius: 4,
                                                        }),
                                                }}
                                            >
                                                <Box
                                                    component="img"
                                                    src={message.url}
                                                    alt={"shared image"}
                                                    role="img"
                                                    sx={{
                                                        width: "100%",
                                                        height: "auto",
                                                        borderRadius: 1,
                                                        objectFit: "contain",

                                                        // Makes ANY image size behave well
                                                        maxHeight: 350,
                                                        display: "block",
                                                    }}
                                                />
                                            </Paper>
                                        </Box>
                                    )}
                                    {message.type === "video" && (
                                        <Box
                                            sx={{
                                                display: "flex",
                                                justifyContent: isCurrentUser ? "flex-end" : "flex-start",
                                                width: "100%",
                                                mb: 1.5,
                                            }}
                                            onClick={() => setIsVideoPlayerOpen(true)}
                                        >
                                            <Paper
                                                sx={{
                                                    p: 1,
                                                    borderRadius: 2,
                                                    maxWidth: "145px",
                                                    maxHeight: "350px",
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        position: "relative",
                                                        width: "100%",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    {/* Video Thumbnail */}
                                                    <Box
                                                        component="video"
                                                        src={message.url}
                                                        muted
                                                        sx={{
                                                            width: "100%",
                                                            height: "auto",
                                                            borderRadius: 1,
                                                            objectFit: "contain",
                                                            maxHeight: 350,
                                                            display: "block",
                                                        }}
                                                    />

                                                    {/* Play Button Overlay */}
                                                    <IconButton
                                                        sx={{
                                                            position: "absolute",
                                                            top: "40%",
                                                            left: "30%",
                                                            transform: "translate(-0%, -0%)",
                                                            backgroundColor: "rgba(0,0,0,0.4)",
                                                            "&:hover": { backgroundColor: "rgba(0,0,0,0.6)" },
                                                        }}
                                                    >
                                                        <PlayCircle sx={{ fontSize: 40, color: "#fff" }} />
                                                    </IconButton>
                                                </Box>
                                            </Paper>
                                        </Box>
                                    )}
                                    {message.type === "custom" && [CUSTOM_MESSAGE_TYPES.SHARE_COURSE, CUSTOM_MESSAGE_TYPES.SHARE_REEL].includes(message.customEvent) &&
                                        <CustomMessage message={message} isCurrentUser={isCurrentUser} onClick={() => {
                                            if (message.customEvent === CUSTOM_MESSAGE_TYPES.SHARE_COURSE) {
                                                window.open(`/games/${message.customExts?.courseId}`, "_blank", "noopener,noreferrer");
                                            }
                                            if (message.customEvent === CUSTOM_MESSAGE_TYPES.SHARE_REEL) {
                                                window.open(`/reels/${message.customExts?.reelId}`, "_blank", "noopener,noreferrer");
                                            }
                                        }} />
                                    }
                                    {message.type === "txt" && (
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2,
                                                bgcolor: isCurrentUser
                                                    ? theme.palette.mode === "dark"
                                                        ? "primary.dark"
                                                        : "primary.light"
                                                    : theme.palette.mode === "dark"
                                                        ? "action.hover"
                                                        : "action.selected",
                                                color: isCurrentUser ? "primary.contrastText" : "text.primary",
                                                wordBreak: "break-word",
                                                transition: "all 0.2s ease",
                                                "&:hover": {
                                                    boxShadow:
                                                        theme.palette.mode === "dark" ? "0 4px 16px rgba(0, 0, 0, 0.3)" : "0 4px 16px rgba(0, 0, 0, 0.1)",
                                                },
                                            }}
                                        >
                                            <TextWithLinks text={message.msg || "Video"} isCurrentUser={isCurrentUser} />                                            
                                        </Paper>
                                    )}
                                </Box>
                                <Stack
                                    direction="column"
                                    spacing={0.5}
                                    alignItems={isCurrentUser ? "flex-end" : "flex-start"}
                                    flex={1}
                                    sx={{ position: "relative", minHeight:"22px" }}
                                >
                                    {(hovered || (message.reactions && message.reactions.length > 0)) && (<>
                                        <Fade in timeout={200}>
                                            <Stack
                                                direction="row"
                                                spacing={0.5}
                                                alignItems="center"
                                            >
                                                {message.reactions &&
                                                    message.reactions.map((reaction, idx) => (
                                                        <Tooltip
                                                            key={idx}
                                                            onClose={() => { setEmojiAnchor(false) }}
                                                            title={
                                                                <Box sx={{ p: 1, alignItems:"center", display:"flex", flexDirection:"column" }}>
                                                                    <Typography variant="h3" sx={{ fontWeight: 600, display: "block", mb: 0.5 }}>
                                                                        {reaction.reaction}
                                                                    </Typography>                                                                    
                                                                    <Typography variant="caption" sx={{ fontWeight: 600, display: "block", mb: 0.5 }}>
                                                                        {reaction.members?.map((m:any) => m.display_name).join(", ")}
                                                                    </Typography>
                                                                </Box>
                                                            }
                                                            arrow
                                                            placement="top"
                                                        >
                                                            <Chip
                                                                key={reaction.reaction}
                                                                size="small"
                                                                clickable
                                                                label={`${reaction.reaction} ${reaction.count}`}
                                                                onClick={() => sendReaction && group_type === GROUP_TYPE.COHORT ? sendReaction({ emoji: reaction.reaction, message }) : {}}
                                                                sx={{
                                                                    height: 22,
                                                                    fontSize: "12px",
                                                                    bgcolor: reaction.userList?.includes(userId?.replace(/-/g, "") || "")
                                                                        ? "#e3f8ff"
                                                                        : "",
                                                                    border: reaction.userList?.includes(userId?.replace(/-/g, "") || "")
                                                                        ? "1px solid"
                                                                        : "none",
                                                                    boxShadow: "0 0 0 1px var(--dt_color-base-inv-hgl-1)",
                                                                    borderColor: "primary.main",
                                                                }}
                                                            />                                                            
                                                        </Tooltip>
                                                    ))}

                                                {/* Add reaction button */}
                                                {hovered && group_type === GROUP_TYPE.COHORT && (
                                                    <>
                                                        <Tooltip title="Add reaction">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => setEmojiAnchor(true)}
                                                                sx={{
                                                                    color: "text.secondary",
                                                                    transition: "all 0.2s ease",
                                                                    padding:"2px",
                                                                    "&:hover": {
                                                                        color: "primary.main",
                                                                        transform: "scale(1.1)",
                                                                    },
                                                                }}
                                                            >
                                                                <AddReactionIcon sx={{ fontSize: 18 }} />
                                                            </IconButton>
                                                        </Tooltip>

                                                        {/* Reply button */}
                                                        <Tooltip title="Reply">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => {
                                                                    setSelectedReply(message);
                                                                }}
                                                                sx={{
                                                                    color: "text.secondary",
                                                                    transition: "all 0.2s ease",
                                                                    padding:"2px",
                                                                    "&:hover": {
                                                                        color: "info.main",
                                                                        transform: "scale(1.1)",
                                                                    },
                                                                }}
                                                            >
                                                                <ReplyIcon sx={{ fontSize: 18 }} />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </>
                                                )}
                                            </Stack>
                                        </Fade>                                        
                                    </>
                                    )}
                                </Stack>                                
                            </Stack>
                        </Stack>);
                }

            })()}

             <Popover
                open={Boolean(emojiAnchor)}
                className="emojipopovertest"
                // anchorEl={emojiAnchor}
                onClose={() => setEmojiAnchor(false)}
                sx={{
                    minHeight: '450px !important',
                    minWidth: '350px !important'  ,
                }}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "center",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "center",
                }}
            >
                <EmojiPicker                                        
                    open={emojiAnchor}
                    reactionsDefaultOpen={false}
                    searchDisabled={true}
                    allowExpandReactions={false}
                    emojiStyle={EmojiStyle.NATIVE}                    
                    onEmojiClick={(emoji) => {
                        if (sendReaction) {
                            console.log("sendReaction");                                                
                            sendReaction({ emoji: emoji.emoji, message })
                            setEmojiAnchor(false)
                        }
                    }}
                />
            </Popover>

            {isVideoPlayerOpen && message.type === "video" && (
                <VideoDialog isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={{ name: message.msg, video_sign_url: message.url }} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
            )
            }
        </Box>

    )
}
