import * as yup from "yup"
import { useState } from "react";
import { Controller, useForm } from 'react-hook-form'
import { Box, Button, Card, CardContent, CircularProgress, FormControl, FormControlLabel, Grid, InputLabel, List, ListItem, ListItemIcon, ListItemText, MenuItem, Select, Switch, TextField, Typography } from "@mui/material";
import { removeSpecialChars, toSnakeCase } from "@thirteen-13/string-utility";

import { UserDataType } from "@/services/user/types";
import { useUpdateUserDetails } from "@/services/user";
import { formatDate, phoneRegex } from "@/util";
import { yupResolver } from "@hookform/resolvers/yup";

import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import CancelIcon from "@mui/icons-material/Cancel";
import PersonIcon from "@mui/icons-material/Person";
import ShieldIcon from "@mui/icons-material/Shield";
import SecurityIcon from "@mui/icons-material/Security";
import NotificationsIcon from "@mui/icons-material/Notifications";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";

type Props = {
    user?: UserDataType;
}
type FormData = {
    id: string
    first_name: string
    last_name: string
    phone: string;
    display_name: string;
    about: string | null;
    notification: boolean
    enable_mfa: boolean;
    status: string;
}
const validationSchema = yup.object({
    id: yup.string().required().trim(),
    first_name: yup.string().required("First name is required").trim(),
    last_name: yup.string().required("Last name is required").trim(),
    display_name: yup.string().required("Last name is required").trim(),
    status: yup.string().required("Status is required").trim(),
    about: yup.string().notRequired().default("").trim(),
    phone: yup.string()
        .required("Phone number is required")
        .trim()
        .matches(phoneRegex, "Phone number is invalid"),
    notification: yup.boolean().required("Notification value required"),
    enable_mfa: yup.boolean().required("MFA value is required"),
})
const Profile = ({ user }: Props) => {
    const [isEditing, setIsEditing] = useState(false)
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, },
    } = useForm<FormData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            id: user?.id,
            first_name: user?.first_name,
            last_name: user?.last_name,
            phone: user?.phone,
            about: user?.about ?? "",
            display_name: user?.display_name,
            enable_mfa: !!user?.enable_mfa,
            notification: !!user?.notification,
            status: user?.status
        },
    });

    const ACCOUNT_STATUS = [
        { name: "Active", value: "active" },
        { name: "Inactive", value: "inactive" },
        // { name: "Deleted", label: "deleted" },
    ]

    const { isPending: loading, mutate: saveProfile } = useUpdateUserDetails(() => {
        setIsEditing(false)
    })
    const handleCancel = () => {
        reset()
        setIsEditing(false)
    }

    return (
        <Box
            component="form"
            onSubmit={handleSubmit((data) => {
                saveProfile({ ...data, username: user?.username })
            })}

        >
            <Grid container spacing={3}>
                {/* Personal Information */}
                <Grid size={{ xs: 12, lg: 8 }}>
                    <Card sx={{ borderRadius: 3, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Box sx={{ display: "flex", alignItems: "center", mb: 3, justifyContent: "space-between" }}>
                                <Typography variant="h6" sx={{ fontWeight: 600, }}>
                                    Personal Information
                                </Typography>
                                <Box sx={{ display: "flex", justifyContent: "flex-end", }}>
                                    {isEditing ? (
                                        <Box sx={{ display: "flex", gap: 1 }}>
                                            <Button variant="outlined" onClick={handleCancel} disabled={loading}>
                                                <CancelIcon sx={{ mr: 1 }} />
                                                Cancel
                                            </Button>
                                            <Button
                                                type="submit"
                                                variant="contained"
                                                disabled={loading}
                                                startIcon={loading ? <CircularProgress color="info" size={16} /> : <SaveIcon />}
                                            >
                                                {loading ? "Saving..." : "Save Changes"}
                                            </Button>
                                        </Box>
                                    ) : (
                                        <Button variant="contained" onClick={() => setIsEditing(true)} startIcon={<EditIcon />}>
                                            Edit Profile
                                        </Button>
                                    )}
                                </Box>
                            </Box>
                            <Grid container spacing={3}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="first_name"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="First Name"
                                                fullWidth
                                                disabled={!isEditing}
                                                error={!!errors.first_name}
                                                helperText={errors.first_name?.message}
                                                InputProps={{
                                                    startAdornment: <PersonIcon sx={{ mr: 1, color: "text.secondary" }} />,
                                                }}
                                            />
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="last_name"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Last Name"
                                                disabled={!isEditing}
                                                fullWidth
                                                error={!!errors.last_name}
                                                helperText={errors.last_name?.message}
                                            />
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="display_name"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                onChange={(e) => {
                                                    setValue("display_name", toSnakeCase(removeSpecialChars(e.target?.value || "")))
                                                }}
                                                label="User name"
                                                disabled={!isEditing}
                                                fullWidth
                                                error={!!errors.display_name}
                                                helperText={errors.display_name?.message}
                                            />
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        label="Email"
                                        value={user?.email}
                                        disabled={true}
                                        InputProps={{
                                            startAdornment: <EmailIcon sx={{ mr: 1, color: "text.secondary" }} />,
                                        }}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Controller
                                        name="phone"
                                        control={control}
                                        render={({ field }) => (
                                            <>
                                                <TextField
                                                    {...field}
                                                    label="Phone"
                                                    disabled={!isEditing}
                                                    fullWidth
                                                    error={!!errors.phone}
                                                    helperText={errors.phone?.message}
                                                    InputProps={{
                                                        startAdornment: <PhoneIcon sx={{ mr: 1, color: "text.secondary" }} />,
                                                    }}
                                                />
                                                {isEditing && <Typography variant='caption' color='textDisabled' sx={{ ml: 2 }}>Ex: +19876567876</Typography>}
                                            </>
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, }}>
                                    <Controller
                                        name="about"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                fullWidth
                                                multiline
                                                rows={4}
                                                label="About"
                                                disabled={!isEditing}
                                                error={!!errors.about}
                                                helperText={errors.about?.message}
                                                placeholder="Tell us about yourself..."
                                            />
                                        )}
                                    />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Security Settings */}
                    <Card sx={{ borderRadius: 3, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 600, mb: 3, display: "flex", alignItems: "center", gap: 1 }}
                            >
                                <SecurityIcon />
                                Security Settings
                            </Typography>
                            <Grid container spacing={3}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <FormControlLabel
                                        control={
                                            <Controller
                                                name="enable_mfa"
                                                control={control}
                                                render={({ field }) => (
                                                    <Switch
                                                        {...field}
                                                        checked={field?.value}
                                                        disabled={!isEditing}
                                                    />
                                                )}
                                            />

                                        }
                                        label={
                                            <Box>
                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                    Multi-Factor Authentication
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Require additional verification for login
                                                </Typography>
                                            </Box>
                                        }
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Box>
                                        <Controller
                                            name="status"
                                            control={control}
                                            render={({ field }) => (
                                                <FormControl fullWidth>
                                                    <InputLabel>Account Status</InputLabel>
                                                    <Select  {...field} label="Select role" disabled={!isEditing} error={!!errors?.status}>
                                                        {ACCOUNT_STATUS?.map((value, index) => {
                                                            return (
                                                                <MenuItem key={index} value={value?.value}>{value?.name}</MenuItem>
                                                            )
                                                        })}

                                                    </Select>
                                                    <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.status?.message}</Typography>
                                                </FormControl>
                                            )}
                                        />
                                    </Box>
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>

                    {/* Notification Preferences */}
                    <Card sx={{ borderRadius: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 600, mb: 3, display: "flex", alignItems: "center", gap: 1 }}
                            >
                                <NotificationsIcon />
                                Notification Preferences
                            </Typography>
                            <Grid container spacing={3}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <FormControlLabel
                                        control={
                                            <Controller
                                                name="notification"
                                                control={control}
                                                render={({ field }) => (
                                                    <Switch
                                                        {...field}
                                                        checked={field?.value}
                                                        disabled={!isEditing}
                                                    />
                                                )}
                                            />
                                        }
                                        label={
                                            <Box>
                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                    Email Notifications
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Receive notifications via email
                                                </Typography>
                                            </Box>
                                        }
                                    />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Account Summary Sidebar */}
                <Grid size={{ xs: 12, lg: 4 }}>
                    <Card sx={{ borderRadius: 3, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                Account Summary
                            </Typography>
                            <List sx={{ p: 0 }}>
                                <ListItem sx={{ px: 0 }}>
                                    <ListItemIcon>
                                        <ShieldIcon sx={{ color: user?.enable_mfa ? "#10b981" : "#6b7280" }} />
                                    </ListItemIcon>
                                    <ListItemText primary="Multi-Factor Auth" secondary={user?.enable_mfa ? "Enabled" : "Disabled"} />
                                </ListItem>
                                <ListItem sx={{ px: 0 }}>
                                    <ListItemIcon>
                                        <CalendarMonthIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Account created" secondary={formatDate(user?.createdAt)} />
                                </ListItem>
                                <ListItem sx={{ px: 0 }}>
                                    <ListItemIcon>
                                        <NotificationsIcon sx={{ color: user?.notification ? "#10b981" : "#6b7280" }} />
                                    </ListItemIcon>
                                    <ListItemText primary="Push Notifications" secondary={user?.notification ? "On" : "Off"} />
                                </ListItem>
                            </List>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    )
}

export default Profile;