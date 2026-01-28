import { Box, Typography, Avatar, Dialog, useTheme, Stack, useMediaQuery, DialogTitle, IconButton, } from '@mui/material';
import ChatWindow from './ChatWindow';
import CloseIcon from "@mui/icons-material/Close"
interface GroupChatProps {
    openChatDialog: boolean;
    setOpenChatDialog: (value: boolean) => void;
    viewData: any;
    group_type: string;
}

const GroupChat = ({ openChatDialog, setOpenChatDialog, viewData, group_type }: GroupChatProps) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"))
    return (
        <Dialog
            open={openChatDialog}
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
                            Member {viewData?.members?.length}
                        </Typography>
                    </Box>
                </Stack>
                <IconButton onClick={() => setOpenChatDialog(false)} size="small" sx={{ ml: 1 }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            {/* Header */}
            {/* <Box sx={{ */}
            {/*     p: 2, */}
            {/*     bgcolor: 'grey.100', */}
            {/*     borderBottom: '1px solid #e0e0e0', */}
            {/*     display: 'flex', */}
            {/*     alignItems: 'center' */}
            {/* }}> */}
            {/*     <Avatar */}
            {/*         alt={viewData?.name} */}
            {/*         src={viewData?.avatar} */}
            {/*         sx={{ width: 40, height: 40, mr: 2 }} */}
            {/*     /> */}
            {/*     <Box sx={{ display: 'flex', flexDirection: 'column', mt: 2 }}> */}
            {/*         <Typography variant="h6" sx={{ fontWeight: 500 }}> */}
            {/*             {viewData?.name} */}
            {/*         </Typography> */}
            {/*         <Typography variant="body2" sx={{ fontWeight: 400 }}> */}
            {/*             Member {viewData?.members?.length} */}
            {/*         </Typography> */}
            {/*     </Box> */}
            {/*     <Box sx={{ flexGrow: 1 }} /> */}
            {/*     <IconButton onClick={() => setOpenChatDialog(false)} sx={{}}> */}
            {/*         <Close /> */}
            {/*     </IconButton> */}

            {/* </Box> */}
            <ChatWindow group_type={group_type} members={viewData?.members} group_details={viewData} groupName={viewData?.name} agora_channel_id={viewData?.agora_channel_id} />
        </Dialog>
    );
};

export default GroupChat;
