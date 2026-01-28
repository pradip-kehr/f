import { useAppDispatch, useAppSelector } from '@/hooks/reduxHooks';
import { useUpdateProfile } from '@/services/authentication';
import { TenantStaffDataType } from '@/services/tenant-staff/types';
import { setUserDetails } from '@/store/user';
import { Box, Card, CardContent, CircularProgress, FormControlLabel, Switch, Typography } from '@mui/material'
import { useState } from 'react';

import Notifications from '@mui/icons-material/Notifications'

const NotificationManagement = () => {
    const profile = useAppSelector(store => store?.user?.details);
    const { mutate: updateUserProfile, isPending } = useUpdateProfile();
    const [updatedField, setUpdatedField] = useState("");
    const dispatch = useAppDispatch();
    const handleProfileChange = (field: keyof TenantStaffDataType, value: any) => {
        setUpdatedField(field);
        updateUserProfile({ id: profile?.id, [field]: value })
        dispatch(setUserDetails({ [field]: value }));
    }
    return (
        <Card sx={{ borderRadius: 3, mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                    <Notifications color="primary" />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Notification Settings
                    </Typography>
                </Box>

                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={profile?.notification}
                                onChange={(e) => handleProfileChange("notification", e.target.checked)}
                            />
                        }
                        label={
                            <Box>
                                <Box display="flex" alignItems="center" gap={1}>
                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                        Push Notifications
                                    </Typography>
                                    {(isPending && updatedField === "notification") && (
                                        <CircularProgress size={16} thickness={5} />
                                    )}
                                </Box>
                                <Typography variant="caption" color="text.secondary">
                                    Receive push notifications in browser
                                </Typography>
                            </Box>
                        }
                    />
                    <FormControlLabel
                        control={
                            <Switch
                                checked={profile?.enable_mfa}
                                onChange={(e) => handleProfileChange("enable_mfa", e.target.checked)}
                            />
                        }
                        label={
                            <Box>
                                <Box display="flex" alignItems="center" gap={1}>
                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                        Two-Factor Authentication
                                    </Typography>
                                    {(isPending && updatedField === "enable_mfa") && (
                                        <CircularProgress size={16} thickness={5} />
                                    )}
                                </Box>
                                <Typography variant="caption" color="text.secondary">
                                    Add an extra layer of security to your account
                                </Typography>
                            </Box>
                        }
                    />
                </Box>
            </CardContent>
        </Card>
    )
}

export default NotificationManagement