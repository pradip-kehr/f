import {
    Box,
    Typography,
    Card,
    CardContent,
    Grid,
    Chip,
} from "@mui/material"

import BasicInformation from "./basic-information"
import ChangePassword from "./change-password"
import UploadAvatar from "./upload-avatar"
import NotificationManagement from "./notifications"
import { useAppSelector } from "@/hooks/reduxHooks"


const Profile = () => {
    const profile = useAppSelector(store => store?.user?.details);
    return (
        <Box sx={{ maxWidth: 1200, mx: "auto" }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                    Profile Settings
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Manage your account settings and preferences
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {/* Profile Picture Section */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <UploadAvatar />
                    {/* Quick Stats */}
                    <Card sx={{ borderRadius: 3, mt: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                Account Status
                            </Typography>
                            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="body2">Email Verified</Typography>
                                    <Chip label="Verified" color="success" size="small" />
                                </Box>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", }} component={"div"}>
                                    <Typography variant="body2">2FA Enabled</Typography>
                                    <Chip
                                        label={profile?.enable_mfa ? "Enabled" : "Disabled"}
                                        color={profile?.enable_mfa ? "success" : "warning"}
                                        size="small"
                                    />
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Main Content */}
                <Grid size={{ xs: 12, md: 8 }}>
                    {/* Basic Information */}
                    <BasicInformation />

                    <NotificationManagement />
                    {/* Change Password */}
                    <ChangePassword />
                </Grid>
            </Grid>

            {/* Avatar Upload Dialog */}

        </Box>
    )
}
export default Profile;
