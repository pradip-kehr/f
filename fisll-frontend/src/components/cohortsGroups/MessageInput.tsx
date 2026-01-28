
import type React from "react"
import { Paper, Stack, TextField, IconButton, Tooltip, useTheme, Chip, Box, Fade, Avatar, Typography } from "@mui/material"
import { Send as SendIcon, AttachFile as AttachFileIcon, Close } from "@mui/icons-material"
import { MessageType } from "@/services/cohortsGroup/cohortsGroupType"
import { useAppSelector } from "@/hooks/reduxHooks"
import { useEffect, useState } from "react"

interface MessageInputProps {
    message: string
    onChange: (value: string) => void
    onSend: () => void
    selectedFiles: File[]
    setSelectedFiles: (value: File[]) => void
    fileUploadRef: React.RefObject<HTMLInputElement | null>
    selectedReply?: MessageType
    setSelectedReply: (reply: MessageType | undefined) => void
}

export default function MessageInput({ message, onChange, onSend, selectedFiles, setSelectedFiles, fileUploadRef, selectedReply, setSelectedReply }: MessageInputProps) {
    const theme = useTheme()
    const [isCurrentUser, setIsCurrentUser] = useState(false);
    const userId = useAppSelector((store) => store?.user?.details?.username);
    useEffect(() => {
        setIsCurrentUser(selectedReply?.from === userId?.replace(/-/g, ""))
    }, [message, userId]);
    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            onSend()
        }
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;
        const imageFiles = Array.from(files).filter((file) =>
            file.type.startsWith("image/")
        );

        setSelectedFiles(imageFiles);
    }

    const removeFile = (index: number) => {
        setSelectedFiles(selectedFiles.filter((_, i) => i !== index))
    }

    const handleAttachClick = () => {
        fileUploadRef.current?.click()
    }

    return (
        <Paper
            elevation={2}
            sx={{
                p: 0,
                borderRadius: 0,
                bgcolor: "background.paper",
                borderTop: `1px solid ${theme.palette.divider}`,
            }}
        >
            <Stack spacing={0}>
                {selectedReply && (
                    <Fade in={!!selectedReply} timeout={300}>
                        <Box
                            sx={{
                                p: 1.5,
                                borderLeft: `4px solid ${theme.palette.primary.main}`,
                                bgcolor: theme.palette.mode === "dark" ? "action.hover" : "primary.lighter",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 1,
                            }}
                        >
                            <Stack direction="row" spacing={1} alignItems="center" flex={1} minWidth={0}>
                                <Avatar
                                    src={selectedReply.user?.avatar}
                                    sx={{
                                        width: 36,
                                        height: 36,
                                        bgcolor: isCurrentUser ? "primary.main" : "secondary.main",
                                        fontSize: "0.875rem",
                                        fontWeight: 600,
                                    }}
                                >
                                    {selectedReply.user?.first_name?.slice(0, 1) || ""}
                                </Avatar>
                                <Stack flex={1} minWidth={0}>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 600,
                                            color: "text.primary",
                                        }}
                                    >
                                        Replying to {selectedReply.user?.display_name || `${selectedReply.user?.first_name || ""} ${selectedReply.user?.last_name || ""}`}
                                    </Typography>
                                    {selectedReply.type === "img" && (
                                        <Box
                                            sx={{
                                                display: "flex",
                                                width: "100%",
                                                mb: 1.5,
                                            }}
                                        >
                                            <Avatar
                                                src={selectedReply.url}
                                                variant="square"
                                                sx={{
                                                    width: 36,
                                                    height: 36,
                                                    borderRadius: 1, 
                                                    border: "2px solid",
                                                    borderColor: "divider",
                                                    bgcolor: isCurrentUser ? "primary.main" : "secondary.main",
                                                    fontSize: "0.875rem",
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {selectedReply.user?.first_name?.slice(0, 1) || ""}
                                            </Avatar>
                                        </Box>
                                    )}
                                    {selectedReply.type === "txt" && (
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: "text.secondary",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {selectedReply.msg}
                                        </Typography>
                                    )}
                                </Stack>
                            </Stack>
                            <Tooltip title="Clear reply">
                                <IconButton
                                    size="small"
                                    onClick={() => {
                                        setSelectedReply(undefined);
                                    }}
                                    sx={{
                                        color: "text.secondary",
                                        "&:hover": { bgcolor: "action.hover" },
                                        flexShrink: 0,
                                    }}
                                >
                                    <Close sx={{ fontSize: 18 }} />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Fade>
                )}
                {selectedFiles.length > 0 && (
                    <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {selectedFiles.map((file, index) => (
                                <Chip
                                    key={index}
                                    icon={<AttachFileIcon />}
                                    label={file.name}
                                    onDelete={() => removeFile(index)}
                                    variant="outlined"
                                    sx={{
                                        borderColor: "primary.main",
                                        color: "primary.main",
                                        maxWidth: "100%",
                                        "& .MuiChip-label": {
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                        },
                                    }}
                                />
                            ))}
                        </Stack>
                    </Box>
                )}

                {/* Input area */}
                <Stack direction="row" spacing={1} alignItems="flex-end" p={2}>
                    {/* Action buttons */}
                    <Tooltip title="Attach file">
                        <IconButton
                            onClick={handleAttachClick}
                            size="small"
                            sx={{
                                color: "action.active",
                                "&:hover": { bgcolor: "action.hover" },
                            }}
                        >
                            <AttachFileIcon sx={{ fontSize: 22 }} />
                        </IconButton>
                    </Tooltip>

                    {/* <Tooltip title="Insert emoji"> */}
                    {/*     <IconButton */}
                    {/*         size="small" */}
                    {/*         sx={{ */}
                    {/*             color: "action.active", */}
                    {/*             "&:hover": { bgcolor: "action.hover" }, */}
                    {/*         }} */}
                    {/*     > */}
                    {/*         <EmojiIcon sx={{ fontSize: 22 }} /> */}
                    {/*     </IconButton> */}
                    {/* </Tooltip> */}

                    {/* Text input */}
                    <TextField
                        fullWidth
                        multiline
                        maxRows={4}
                        placeholder={selectedFiles.length > 0 ? "Attached files" : "Type your message... (Shift+Enter for new line)"}
                        value={message}
                        onChange={(e) => onChange(e.target.value)}
                        disabled={selectedFiles.length > 0}
                        onKeyPress={handleKeyPress}
                        variant="outlined"
                        size="small"
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                borderRadius: 8,
                                transition: "all 0.2s ease",
                                backgroundColor: selectedFiles.length > 0 ? "#f3f4f6" : "white",
                                cursor: selectedFiles.length > 0 ? "not-allowed" : "text",
                                opacity: selectedFiles.length > 0 ? 0.7 : 1,

                                "& fieldset": {
                                    borderColor: selectedFiles.length > 0 ? "#d1d5db" : undefined,
                                },

                                "&:hover fieldset": {
                                    borderColor: selectedFiles.length > 0 ? "#d1d5db" : theme.palette.primary.main,
                                },

                                "&.Mui-focused fieldset": {
                                    borderColor: selectedFiles.length > 0 ? "#d1d5db" : theme.palette.primary.main,
                                },
                            },
                        }}
                    />

                    {/* Send button */}
                    <Tooltip title="Send message">
                        <IconButton
                            onClick={onSend}
                            disabled={!message.trim() && !selectedFiles.length}
                            size="small"
                            sx={{
                                color: message.trim() ? "primary.main" : "action.disabled",
                                "&:hover": {
                                    bgcolor: "primary.lighter",
                                },
                                transition: "all 0.2s ease",
                                animation: message.trim() ? "pulse 1s infinite" : "none",
                            }}
                        >
                            <SendIcon sx={{ fontSize: 22 }} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Stack>
            <input id="chatfileInput" accept="image/*" type="file" style={{ display: "none" }} ref={fileUploadRef} onChange={handleFileSelect} />
        </Paper>
    )
}
