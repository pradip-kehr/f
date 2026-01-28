import { Autocomplete, Avatar, Box, Button, Card, Chip, CircularProgress, createFilterOptions, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, Grid, IconButton, Switch, TextField, Typography, useTheme } from "@mui/material"
import { Controller, useForm } from "react-hook-form"
import { useEffect, useState } from "react"
import { useGenerateCohortAvatarUploadUrl } from "@/services/cohortsGroup"
import { getFileExtension } from "@thirteen-13/string-utility"
import { Close, CloudUpload } from "@mui/icons-material"
import { UserDataType } from "@/services/user/types"
import { createImageBlob, hashFileMD5 } from "@/util"
import { GROUP_TYPE } from "@/services/cohortsGroup/cohortsGroupType"

type GroupUser = {
    user_id: string;
    chat_id: string;
}
type FormValues = {
    name: string;
    description: string;
    avatar: string;
    member: string[];
    members: GroupUser[];
    selectedMember: GroupUser[];
    file_path: string;
    uploadSignedUrl: string;
    file: File;
    admin_only: boolean;
    allow_member_leave: boolean;
    allow_forum: boolean;
    allow_member_forum: boolean;
    hash: string;
}
type Props = {
    open: boolean
    onClose: () => void
    initial: FormValues | null
    onSave: (payload: Partial<FormValues>) => Promise<void>
    users: UserDataType[]
    isPendingAddUser: boolean
    group_type: string
}
export default function AddCohortGroup({ open, onClose, initial, onSave, users, isPendingAddUser, group_type }: Props) {
    const theme = useTheme();
    const [cohortAvatar, setCohortAvatar] = useState<File>()
    const [cohortAvatarPreview, setCohortAvatarPreview] = useState<string>("")
    const { mutate: generatethumnailUploadLink, data: s3ThumbnailUploadUrl, isPending: docUploadUrlLoader } = useGenerateCohortAvatarUploadUrl()
    const [hash, setHash] = useState<string>("");
    useEffect(() => {
        if (s3ThumbnailUploadUrl?.signedUrl && cohortAvatar) {
            createImageBlob(cohortAvatar).then((result) => {
                setCohortAvatarPreview(result as string)
            })
            // const reader = new FileReader()
            // reader.onload = (e) => {
            //     const result = e.target?.result as string
            //     setCohortAvatarPreview(result)
            // }
            // reader.readAsDataURL(cohortAvatar);
        }
    }, [s3ThumbnailUploadUrl])

    const handleThumbnailUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setCohortAvatar(file);
            hashFileMD5(file).then((hash) => {
                setHash(hash);
                generatethumnailUploadLink({
                    file_type: getFileExtension(file.name),
                    hash
                });
            })
        }
    }
    const {
        reset,
        control,
        handleSubmit,
        setValue,
        watch,
        formState: { errors, },
    } = useForm<FormValues>({
        defaultValues: {
            name: "",
            description: "",
            avatar: "",
            member: [],
            selectedMember: [],
            admin_only: true,
            allow_member_leave: false,
        },
    })
    useEffect(() => {
        if (initial) {
            reset({
                name: initial.name ?? "",
                description: initial.description ?? "",
                avatar: initial.avatar ?? "",
                member: initial.members.map((m) => m.user_id),
                admin_only: !!initial.admin_only,
                allow_member_leave: !!initial.allow_member_leave,
                allow_forum: !!initial.allow_forum,
                allow_member_forum: !!initial.allow_member_forum,
            })
        } else {
            setValue("member", [])
            setValue("name", "")
            setValue("description", "")
            setValue("admin_only", true)
            setValue("allow_member_leave", false)
            setValue("allow_forum", false)
            setValue("allow_member_forum", false)

        }
    }, [initial, open])

    const handleSave = async (data: FormValues) => {
        const selectedMember = users.filter(u => data.member.includes(u.id || ""))
            .map(u => ({
                user_id: u.id || "",
                chat_id: u.agora_user_id || ""
            }))
        await onSave({
            name: data.name,
            description: data.description,
            avatar: s3ThumbnailUploadUrl?.file_path,
            member: data.member,
            selectedMember: selectedMember,
            uploadSignedUrl: s3ThumbnailUploadUrl?.signedUrl,
            file: cohortAvatar,
            allow_member_leave: data.allow_member_leave,
            admin_only: data.admin_only,
            allow_forum: data.allow_forum,
            allow_member_forum: data.allow_member_forum,
            hash: hash
        })
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="tag-dialog-title">
            <form onSubmit={handleSubmit(handleSave)}>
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
                            {initial ? `Edit ${initial.name}` : "Create New Cohort Group"}
                        </Typography>
                    </Box>
                    <IconButton onClick={onClose} sx={{}}>
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent>

                    <Grid container>
                        <Grid size={{ xs: 12, md: 8 }}>
                            <Controller
                                name="name"
                                control={control}
                                rules={{
                                    required: "Name is required",
                                    maxLength: {
                                        value: 200,
                                        message: "Name must be less than 200 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        sx={{ mb: 2, mt: 2 }}
                                        fullWidth
                                        placeholder="Enter group name..."
                                        label="Group Name"
                                        error={!!errors.name}
                                        helperText={errors.name?.message}
                                    />
                                )}
                            />
                            <Controller
                                name="description"
                                control={control}
                                rules={{
                                    // required: "Name is required",
                                    maxLength: {
                                        value: 250,
                                        message: "Description must be less than 250 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        sx={{ mb: 2 }}
                                        fullWidth
                                        multiline
                                        rows={4}
                                        placeholder="Enter group description..."
                                        label="Group Description"
                                        error={!!errors.description}
                                        helperText={errors.description?.message}
                                    />
                                )}
                            />

                            {
                                !initial && (
                                    <Controller
                                        name="member"
                                        control={control}
                                        rules={{
                                            required: "Member is required",
                                            minLength: { value: 1, message: "Member is required" }
                                        }}
                                        render={({ field }) => (
                                            <FormControl fullWidth error={!!errors.member}>
                                                <Autocomplete
                                                    multiple
                                                    disabled={initial !== null}
                                                    filterOptions={filter}
                                                    options={users}
                                                    value={users.filter((u: UserDataType) => field.value?.includes(u?.id || ""))}  // convert ID array → user objects
                                                    onChange={(_, selected) => field.onChange(selected.map(u => u.id))} // convert user objects → ID array
                                                    getOptionLabel={(user) =>
                                                        user.display_name ||
                                                        `${user.first_name || ""} ${user.last_name || ""}`.trim()
                                                    }
                                                    renderTags={(selected, getTagProps) =>
                                                        selected.map((user, index) => (
                                                            <Chip
                                                                {...getTagProps({ index })}
                                                                key={user.id}
                                                                avatar={
                                                                    <Avatar
                                                                        src={user.profile_url || undefined}
                                                                        sx={{ width: 28, height: 28 }}
                                                                    >
                                                                        {`${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`}
                                                                    </Avatar>
                                                                }
                                                                label={user.display_name || `${user.first_name} ${user.last_name}`}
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
                                    />)
                            }
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, md: 6 }}>
                                    <FormControlLabel
                                        control={<Switch
                                            checked={watch("admin_only") || false}
                                            onChange={(e) => {
                                                setValue("admin_only", e.target.checked)
                                            }} />
                                        }
                                        label="Only admin can send message"
                                        sx={{ ml: "auto" }}
                                    />
                                </Grid>
                                {group_type === GROUP_TYPE.COHORT &&
                                    <>
                                        <Grid size={{ xs: 12, md: 6 }}>
                                            <FormControlLabel
                                                control={<Switch
                                                    checked={watch("allow_member_leave") || false}
                                                    onChange={(e) => {
                                                        setValue("allow_member_leave", e.target.checked)
                                                    }} />
                                                }
                                                label="Allow Member to Leave"
                                                sx={{ ml: "auto" }}
                                            />
                                        </Grid>
                                        <Grid size={{ xs: 12, md: 6 }}>
                                            <FormControlLabel
                                                control={<Switch
                                                    checked={watch("allow_forum") || false}
                                                    onChange={(e) => {
                                                        setValue("allow_member_forum", false)
                                                        setValue("allow_forum", e.target.checked)
                                                    }} />
                                                }
                                                label="Forum Access"
                                                sx={{ ml: "auto" }}
                                            />
                                        </Grid>

                                        <Grid size={{ xs: 12, md: 6 }}>
                                            <FormControlLabel
                                                control={<Switch
                                                    disabled={!watch("allow_forum")}
                                                    checked={watch("allow_member_forum") || false}
                                                    onChange={(e) => {
                                                        setValue("allow_member_forum", e.target.checked)
                                                    }} />
                                                }
                                                label="Forum access for members"
                                                sx={{ ml: "auto" }}
                                            />

                                        </Grid>
                                    </>
                                }
                            </Grid>
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                            <Box sx={{ ml: 2 }}>
                                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                    Cohort Avatar
                                </Typography>
                                <Card
                                    sx={{
                                        height: 200,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        border: "2px dashed",
                                        borderColor: "divider",
                                        cursor: "pointer",
                                        transition: "all 0.3s ease",
                                        "&:hover": {
                                            borderColor: "primary.main",
                                            backgroundColor: "action.hover",
                                        },
                                    }}
                                    onClick={() => document.getElementById("cohort-upload")?.click()}
                                >
                                    {(cohortAvatarPreview || initial?.avatar) ? (
                                        <img
                                            src={cohortAvatarPreview || initial?.avatar || ""}
                                            alt="Cohort avatar preview"
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                borderRadius: 8,
                                            }}
                                        />
                                    ) : (
                                        <Box sx={{ textAlign: "center", p: 2 }}>
                                            {docUploadUrlLoader ?
                                                <CircularProgress size={40} color='inherit' sx={{ mr: 1 }} /> :
                                                <CloudUpload sx={{ fontSize: 48, color: "text.secondary", mb: 1 }} />
                                            }
                                            <Typography variant="body2" color="text.secondary">
                                                Click to upload cohort avatar
                                            </Typography>
                                        </Box>
                                    )}
                                </Card>
                                <input
                                    id="cohort-upload"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleThumbnailUpload}
                                    style={{ display: "none" }}
                                />
                            </Box>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose}>Cancel</Button>
                    <Button
                        disabled={isPendingAddUser}
                        type="submit"
                        variant="contained">
                        {isPendingAddUser && <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />}
                        {initial ? "Update" : "Create"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    )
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
