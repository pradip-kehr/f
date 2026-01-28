import { useAppSelector } from '@/hooks/reduxHooks'
import { useUpdateProfile } from '@/services/authentication'
import { phoneRegex } from '@/util'
import { yupResolver } from '@hookform/resolvers/yup'
import { Box, Button, Card, CardContent, CircularProgress, Grid, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import * as yup from "yup"

import Edit from '@mui/icons-material/Edit'
import Save from '@mui/icons-material/Save'
import Email from '@mui/icons-material/Email'
import Person from '@mui/icons-material/Person'
import Cancel from '@mui/icons-material/Cancel'

type FormData = {
    first_name: string
    last_name: string
    display_name: string
    phone: string
}
const validationSchema = yup.object({
    first_name: yup.string().required("First name is required").trim(),
    last_name: yup.string().required("Last name is required").trim(),
    display_name: yup.string().required("Display name is required").trim(),
    phone: yup.string()
        .required("Phone number is required")
        .trim()
        .matches(phoneRegex, "Phone number is invalid"),
})
const BasicInformation = () => {
    const [isEditing, setIsEditing] = useState(false);
    const profile = useAppSelector(store => store?.user?.details);
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            first_name: profile?.first_name,
            last_name: profile?.last_name,
            display_name: profile?.display_name,
            phone: profile?.phone
        },
    });
    useEffect(() => {
        setValue('first_name', profile?.first_name || "")
        setValue('last_name', profile?.last_name || "")
        setValue('display_name', profile?.display_name || "")
        setValue('phone', profile?.phone || "")
    }, [JSON.stringify(profile)]);
    // const queryClient = useQueryClient();
    // const { isPending: loading, mutate: saveProfile } = useMutation({
    //     mutationFn: async (newTodo: FormData) => {
    //         return await updateTenantStaffHandler({ ...newTodo, id: profile?.id })

    //     },
    //     onSuccess: () => {
    //         queryClient.invalidateQueries({ queryKey: ['userDetails'] })
    //         toast.success("Profile updated successfully!");
    //         setIsEditing(false)
    //     },
    //     onError: (error) => {
    //         toast.error(error?.message || "Failed to update profile. Please try again.");
    //     },
    // })
    const { isPending: loading, mutate: saveProfile } = useUpdateProfile(() => {
        setIsEditing(false)
    })

    const handleCancelEdit = () => {
        reset({
            first_name: profile?.first_name || "",
            last_name: profile?.last_name || "",
            display_name: profile?.display_name || "",
            phone: profile?.phone || ""
        });
        setIsEditing(false)
    }

    return (
        <Card sx={{ borderRadius: 3, mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
                <Box
                    component="form"
                    onSubmit={handleSubmit((data) => saveProfile({ ...data, id: profile?.id, username: profile?.username }))}
                    sx={{ display: "flex", flexDirection: "column", gap: 2.5, mt: 3 }}

                >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Person color="primary" />
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                Basic Information
                            </Typography>
                        </Box>
                        <Button
                            variant={isEditing ? "outlined" : "contained"}
                            startIcon={isEditing ? <Cancel /> : <Edit />}
                            onClick={isEditing ? handleCancelEdit : () => setIsEditing(true)}
                            size="small"
                        >
                            {isEditing ? "Cancel" : "Edit"}
                        </Button>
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
                                            startAdornment: <Person sx={{ mr: 1, color: "text.secondary" }} />,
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
                                        label="Display Name"
                                        fullWidth
                                        disabled={!isEditing}
                                        error={!!errors.display_name}
                                        helperText={errors.display_name?.message}
                                        InputProps={{
                                            startAdornment: <Person sx={{ mr: 1, color: "text.secondary" }} />,
                                        }}
                                    />
                                )}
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
                                        />
                                        {isEditing && <Typography variant='caption' color='textDisabled' sx={{ ml: 2 }}>Ex: +19876567876</Typography>}
                                    </>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label="Email"
                                value={profile.email}
                                disabled={true}
                                InputProps={{
                                    startAdornment: <Email sx={{ mr: 1, color: "text.secondary" }} />,
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <TextField
                                fullWidth
                                label="Role"
                                value={profile.role?.display_name}
                                disabled={true}
                            />
                        </Grid>
                    </Grid>

                    {isEditing && (
                        <Box sx={{ display: "flex", gap: 2, mt: 3, justifyContent: "flex-end" }}>
                            <Button variant="outlined" onClick={handleCancelEdit} disabled={loading}>
                                Cancel
                            </Button>
                            <Button
                                type='submit'
                                variant="contained"
                                startIcon={loading ? <CircularProgress size={16} color='info' /> : <Save />}
                                disabled={loading}
                            >
                                {loading ? "Saving..." : "Save Changes"}
                            </Button>
                        </Box>
                    )}
                </Box>
            </CardContent>
        </Card>
    )
}

export default BasicInformation
