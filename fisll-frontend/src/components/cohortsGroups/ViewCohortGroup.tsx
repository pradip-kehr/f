import { alpha, Autocomplete, Avatar, Box, Button, Chip, CircularProgress, createFilterOptions, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, Grid, IconButton, LinearProgress, TextField, Typography, useTheme } from "@mui/material"
import { Controller, useForm } from "react-hook-form"
import { useEffect, useState } from "react"
import { Close, Warning } from "@mui/icons-material"
import { GroupMembers, UserDataType } from "@/services/user/types"
import { getAvatarColor, getAvatarInitials } from "@/util"
import { GROUP_MEMBER_ROLE, GROUP_TYPE } from "@/services/cohortsGroup/cohortsGroupType"
import { useRemoveGroupMembers } from "@/services/cohortsGroup"

type GroupUser = {
    user_id: string;
    chat_id: string;
}
type FormValues = {
    id: string;
    name: string;
    member: string[];
    members: GroupUser[];
    selectedMember: GroupUser[];
}

export default function ViewCohortGroup({
    open,
    onClose,
    initial,
    onSave,
    users,
    members,
    loading,
    group_type
}: {
    open: boolean
    onClose: () => void
    initial?: FormValues
    onSave: (payload: Partial<FormValues>) => Promise<void>
    users: UserDataType[]
    members?: GroupMembers[]
    loading: boolean
    group_type: string
}) {
    const theme = useTheme();
    const [openDelete, setOpenDelete] = useState(false)
    const [deleteMember, setDeleteMember] = useState<any | null>(null)
    const {
        reset,
        control,
        handleSubmit,
        setValue,
        formState: { errors, },
    } = useForm<FormValues>({
        defaultValues: {
            member: [],
            selectedMember: [],
        },
    })
    useEffect(() => {
        if (initial) {
            reset({
                member: [],
            })
        } else {
            setValue("member", [])

        }
    }, [initial, open])
    const onCloseDelete = () => {
        setOpenDelete(false)
        setDeleteMember(null)
    }
    const { mutate: deleteMemberGroup, isPending: isPendingRemoveGroupMembers } = useRemoveGroupMembers({
        onSuccess: () => {
            onCloseDelete()
        }
    })
    const handleSave = async (data: FormValues) => {
        const selectedMember = users.filter(u => data.member.includes(u.id || ""))
            .map(u => ({
                user_id: u.id || "",
                chat_id: u.agora_user_id || ""
            }))
        await onSave({
            member: data.member,
            selectedMember: selectedMember,
        })
    }
    const handleRemoveMember = (user: GroupMembers) => {
        setDeleteMember(user)
        setOpenDelete(true)
    }
    const handleDelete = (user: GroupMembers) => {
        const deleteMemberGroupRequest = {
            group_id: initial?.id,
            members: [{
                user_id: user.user_id,
                chat_id: user.agora_user_id || ""
            }]
        }
        deleteMemberGroup(deleteMemberGroupRequest)
    }
    return (<>
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="tag-dialog-title">
            <DialogTitle
                component="div"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    pb: 2,
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    position: "sticky",
                    top: 0,
                    backgroundColor: "white",
                    zIndex: 10,
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Add Member to {initial?.name}
                    </Typography>
                </Box>
                <IconButton onClick={onClose} sx={{}}>
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                {group_type === GROUP_TYPE.COHORT &&
                    <form onSubmit={handleSubmit(handleSave)}>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, sm: 10, md: 10, lg: 10, xl: 10 }}>
                                <Controller
                                    name="member"
                                    control={control}
                                    rules={{
                                        required: "Member is required",
                                        minLength: { value: 1, message: "Member is required" }
                                    }}
                                    render={({ field }) => (
                                        <FormControl fullWidth error={!!errors.member} sx={{ mb: 2 }}>
                                            <Autocomplete
                                                multiple
                                                options={users.filter((u: UserDataType) => !members?.some((m: GroupMembers) => m.user_id === u.id))}
                                                value={users.filter((u: UserDataType) => field.value?.includes(u?.id || ""))}  // convert ID array → user objects
                                                onChange={(_, selected) => field.onChange(selected.map(u => u.id))} // convert user objects → ID array
                                                disableCloseOnSelect
                                                filterOptions={filter}
                                                getOptionLabel={(user) =>
                                                    user.display_name ||
                                                    `${user.first_name || ""} ${user.last_name || ""}`.trim()
                                                }
                                                sx={{
                                                    mt: 2
                                                }}

                                                renderTags={(selected, getTagProps) =>
                                                    selected.map((user, index) => (
                                                        <Chip
                                                            {...getTagProps({ index })}
                                                            key={user.id}
                                                            avatar={
                                                                <Avatar
                                                                    src={user.profile_url || undefined}
                                                                    sx={{
                                                                        width: 28,
                                                                        height: 28,
                                                                        backgroundColor: getAvatarColor(user.first_name),
                                                                    }}
                                                                >
                                                                    {getAvatarInitials(
                                                                        `${user?.first_name || ""} ${user?.last_name || ""}`
                                                                    )}
                                                                </Avatar>
                                                            }
                                                            label={`${user.first_name} ${user.last_name}`}
                                                            sx={{ height: 32 }}
                                                        />
                                                    ))
                                                }
                                                renderInput={(params) => (
                                                    <TextField
                                                        {...params}
                                                        label="Select Member"
                                                        placeholder="Search members..."
                                                        error={!!errors.member}
                                                        helperText={errors.member?.message}
                                                    />
                                                )}
                                                renderOption={(props, user) => (
                                                    <li {...props} key={user.id}>
                                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, py: 1 }}>
                                                            <Avatar
                                                                sx={{ width: 40, height: 40 }}
                                                                src={user.profile_url || undefined}
                                                            >
                                                                {`${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`}
                                                            </Avatar>

                                                            <Box sx={{ display: "flex", flexDirection: "column" }}>
                                                                <Typography sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                                                                    {user.display_name || `${user.first_name} ${user.last_name}`}
                                                                </Typography>

                                                                <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                                                                    {`${user.first_name} ${user.last_name}`}
                                                                </Typography>
                                                            </Box>
                                                        </Box>
                                                    </li>
                                                )}
                                                fullWidth
                                            />
                                        </FormControl>
                                    )}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 2, md: 2, lg: 2, xl: 2 }}>
                                <Button
                                    loading={loading}
                                    disabled={loading}
                                    variant="contained"
                                    color="primary"
                                    type="submit"
                                    sx={{ mt: 3 }}
                                >
                                    {loading && <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />}
                                    Add
                                </Button>
                            </Grid>
                        </Grid>
                    </form>
                }
                <Box sx={{ mt: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>Group Members</Typography>
                    <Box display="flex" flexWrap="wrap" gap={2} sx={{ mt: 2 }}>
                        {loading || isPendingRemoveGroupMembers && (
                            <Box sx={{ width: '100%' }}>
                                <LinearProgress />
                            </Box>
                        )}
                        {members?.map((user, index) => (
                            <Box
                                key={index}
                                sx={{
                                    position: "relative",
                                    width: 120,
                                    p: 1.5,
                                    borderRadius: 2,
                                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    bgcolor: "#fff",
                                }}
                            >
                                {/* Close icon (just UI; wire up onClick later) */}
                                {user?.role !== GROUP_MEMBER_ROLE.OWNER && group_type === GROUP_TYPE.COHORT &&
                                    <IconButton
                                        size="small"
                                        sx={{
                                            position: "absolute",
                                            top: 4,
                                            right: 4,
                                            p: 0.3,
                                        }}
                                        onClick={() => handleRemoveMember(user)}  // your delete handler
                                    >
                                        <Close sx={{ fontSize: 16, color: "#9CA3AF" }} />
                                    </IconButton>}
                                <Avatar
                                    sx={{
                                        width: 48,
                                        height: 48,
                                        backgroundColor: getAvatarColor(user?.first_name),
                                        mb: 0.5,
                                    }}
                                    src={user?.profile_url || undefined}
                                >
                                    {getAvatarInitials(
                                        `${user?.first_name || ""} ${user?.last_name || ""}`
                                    )}
                                </Avatar>
                                <Typography
                                    variant="body2"
                                    align="center"
                                    sx={{ fontWeight: 500, fontSize: 13 }}
                                >
                                    {user?.display_name || `${user.first_name} ${user.last_name}`}
                                </Typography>
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mt: 1,
                                        gap: 0.5,
                                        backgroundColor: alpha("#f59e0b", 0.1),
                                        borderRadius: 2,
                                        px: 1.5,
                                        py: 0.5,
                                        border: `1px solid ${alpha("#f59e0b", 0.2)}`,
                                    }}
                                >
                                    <Typography variant="body2" fontWeight={700} color="#f59e0b">
                                        {user?.role}
                                    </Typography>
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
        <Dialog
            open={openDelete}
            onClose={onCloseDelete}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: "12px",
                    p: 1,
                },
            }}
        >
            <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: "#DC2626" }}>
                    Delete User
                </Typography>
                <IconButton onClick={onCloseDelete} size="small" disabled={loading}>
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2, pb: 1 }}>
                {/* Warning Icon */}
                <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
                    <Box
                        sx={{
                            width: 64,
                            height: 64,
                            borderRadius: "50%",
                            backgroundColor: "#FEE2E2",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Warning sx={{ color: "#DC2626", fontSize: "2rem" }} />
                    </Box>
                </Box>


                {/* Warning Message */}
                <Box sx={{ textAlign: "center", mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: "#1F2937" }}>
                        Are you sure?
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#6B7280", lineHeight: 1.6 }}>
                        You want to delete &nbsp;
                        <Typography component="span" sx={{ fontWeight: 600, color: "#1F2937" }}>
                            {deleteMember?.first_name} {deleteMember?.last_name}
                        </Typography>
                    </Typography>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button
                    onClick={onCloseDelete}
                    variant="outlined"
                    disabled={loading}
                >
                    Cancel
                </Button>
                <Button
                    onClick={() => handleDelete(deleteMember)}
                    variant="contained"
                    disabled={loading}
                >

                    {loading ? "Deleting..." : "Yes, Delete"}
                </Button>
            </DialogActions>
        </Dialog>
    </>)
}
const filter = createFilterOptions<UserDataType>({
    stringify: (user) =>
        [
            user.first_name?.toLowerCase(),
            user.last_name?.toLowerCase(),
            user.display_name?.toLowerCase()
        ]
            .filter(Boolean)
            .join(" ")
});
