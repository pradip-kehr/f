import { Paper, Typography, useTheme } from "@mui/material"
import { LinkPreviewCard } from "./LinkPreviewCard"
import { MessageType } from "@/services/cohortsGroup/cohortsGroupType"

const CustomMessage = ({ message, isCurrentUser, onClick }: { message: MessageType, isCurrentUser: boolean, onClick: () => void }) => {
    const theme = useTheme()
    const urlRegex = /(https?:\/\/[^\s]+)/;
    return (
        <Paper
            elevation={0}
            sx={{
                p: 1.5,
                borderRadius: 2,
minWidth: "300px",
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
            {urlRegex.test(message?.customExts?.branch_io || "") ?
                <LinkPreviewCard url={message?.customExts?.branch_io || ""} customClick={onClick} /> :
                <Typography variant="body2" sx={{ lineHeight: 1.5 }}>{message?.customExts?.branch_io || ""}</Typography>
            }
            {/* <TextWithLinks text={message?.customExts?.branch_io || ""} isCurrentUser={isCurrentUser}/> */}
        </Paper>
    )
}

export default CustomMessage
