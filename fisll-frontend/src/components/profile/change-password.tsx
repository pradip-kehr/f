import { Box, Button, Card, CardContent, CircularProgress, Grid, IconButton, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import PasswordStrength from '@/components/common/password-strength'
import { useChangePasswordMutation } from '@/services/authentication'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

import Security from '@mui/icons-material/Security'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'

const validationSchema = yup.object({
    currentPassword: yup
        .string()
        .required('Current password is required'),

    newPassword: yup
        .string()
        .required('New password is required')
        .min(8, 'New password must be at least 8 characters')
        .matches(/[A-Z]/, 'New password must contain an uppercase letter')
        .matches(/[a-z]/, 'New password must contain a lowercase letter')
        .matches(/[0-9]/, 'New password must contain a number')
        .matches(/[@$!%*?&#]/, 'New password must contain a special character'),

    confirmPassword: yup
        .string()
        .oneOf([yup.ref('newPassword')], 'Passwords must match')
        .required('Confirm password is required'),
})
interface PasswordData {
    currentPassword: string
    newPassword: string
    confirmPassword: string
}

const ChangePassword = () => {
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    })
    const {
        control,
        handleSubmit,
        reset,
        watch,
        formState: { errors },
    } = useForm<PasswordData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        },
    });
    const passwordData = watch();

    const { mutate: changePassword, isPending: loading } = useChangePasswordMutation(() => {
        reset()
    })
    return (
        <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                    <Security color="primary" />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Change Password
                    </Typography>
                </Box>
                <Box component={"form"} onSubmit={handleSubmit((data) => changePassword({ currentPassword: data?.currentPassword, newPassword: data?.newPassword }))}>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="currentPassword"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Current Password"
                                        type={showPasswords.current ? "text" : "password"}
                                        error={!!errors.currentPassword}
                                        helperText={errors.currentPassword?.message}
                                        InputProps={{
                                            endAdornment: (
                                                <IconButton
                                                    onClick={() => setShowPasswords((prev) => ({ ...prev, current: !prev.current }))}
                                                    edge="end"
                                                >
                                                    {showPasswords.current ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            ),
                                        }}
                                    />
                                )}
                            />

                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="newPassword"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="New Password"
                                        type={showPasswords.new ? "text" : "password"}
                                        InputProps={{
                                            endAdornment: (
                                                <IconButton
                                                    onClick={() => setShowPasswords((prev) => ({ ...prev, new: !prev.new }))}
                                                    edge="end"
                                                >
                                                    {showPasswords.new ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            ),
                                        }}
                                        error={!!errors.newPassword}
                                        helperText={errors.newPassword?.message}
                                    />
                                )}
                            />

                            {passwordData.newPassword && (
                                <PasswordStrength password={passwordData.newPassword} />
                            )}
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="confirmPassword"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Confirm New Password"
                                        type={showPasswords.confirm ? "text" : "password"}
                                        error={!!errors.confirmPassword}
                                        helperText={errors.confirmPassword?.message}
                                        InputProps={{
                                            endAdornment: (
                                                <IconButton
                                                    onClick={() => setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))}
                                                    edge="end"
                                                >
                                                    {showPasswords.confirm ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            ),
                                        }}
                                    />
                                )}
                            />

                        </Grid>
                    </Grid>
                    <Box sx={{ mt: 3 }}>
                        <Button
                            type='submit'
                            variant="contained"
                            startIcon={loading ? <CircularProgress size={16} /> : <Security />}
                            disabled={loading}
                        >
                            {loading ? "Changing Password..." : "Change Password"}
                        </Button>
                    </Box>
                </Box>

            </CardContent>
        </Card>
    )
}

export default ChangePassword