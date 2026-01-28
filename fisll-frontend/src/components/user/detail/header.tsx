import { useGenerateProfileS3UploadUrl, useUploadProfile } from '@/services/authentication'
import { useUpdateUserDetails, useUserCurrentLevel } from '@/services/user'
import { UserDataType } from '@/services/user/types'
import { getAvatarInitials, getRoleColor, getStatusColor, hashFileMD5 } from '@/util'
import { alpha, Avatar, Badge, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography, useTheme } from '@mui/material'
import { titleCase } from '@thirteen-13/string-utility'
import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'react-toastify'

import Cancel from '@mui/icons-material/Cancel'
import Shield from '@mui/icons-material/Shield'
import ArrowBack from '@mui/icons-material/ArrowBack'
import CloudUpload from '@mui/icons-material/CloudUpload'
import MilitaryTech from '@mui/icons-material/MilitaryTech'
import PhotoCamera from '@mui/icons-material/PhotoCamera'
import EmojiEvents from '@mui/icons-material/EmojiEvents'
import Stars from '@mui/icons-material/Stars'
import { Delete } from '@mui/icons-material'

type Props = {
    user?: UserDataType

}

const UserProfileHeader = ({ user, }: Props) => {
    const theme = useTheme()
    const navigate = useNavigate();
    const [profileImage, setProfileImage] = useState<File>();
    const [avatarDialog, setAvatarDialog] = useState(false)
    const [avatarDeleteDialog, setAvatarDeleteDialog] = useState(false)
    const [previewAvatar, setPreviewAvatar] = useState<string | null>(null)
    const [hash, setHash] = useState<string>("");
    const { mutate: generateS3UploadUrl, data: s3ProfileUploadUrl, isPending: generateS3UrlLoader } = useGenerateProfileS3UploadUrl();
    const { mutate: updateProfileUrl, isPending: loaderProfile } = useUpdateUserDetails(() => {
        setAvatarDialog(false)
        setAvatarDeleteDialog(false)
        setPreviewAvatar(null)

    })

    const { data: levelData } = useUserCurrentLevel({
        id: user?.id,
        enabled: !!user?.id,
    })

    const { mutate: uploadProfileImage, isPending: loading } = useUploadProfile(() => {
        if (!!user?.id && !!s3ProfileUploadUrl?.data?.uploadUserProfileImage?.signedUrl)
            updateProfileUrl({ username: user?.username, id: user?.id, profile_url: s3ProfileUploadUrl?.data?.uploadUserProfileImage?.file_path })
    });

    const onBack = () => {
        navigate("/users");
    }

    const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        console.log(event.target.files, 'event.target.files')
        setProfileImage(file);
        if (file) {
            hashFileMD5(file).then(hash => {
                setHash(hash);
                generateS3UploadUrl({ file_type: extension || "", username: user?.id || "", hash })
            })
            if (file.size > 5 * 1024 * 1024) {
                // 5MB limit
                toast.error("File size must be less than 5MB")
                return
            }

            const reader = new FileReader()
            reader.onload = (e) => {
                const result = e.target?.result as string
                setPreviewAvatar(result)
                setAvatarDialog(true)
            }
            reader.readAsDataURL(file)
        }
        const mimeType = file?.type
        const extension = mimeType?.split("/")[1]
    }


    const handleSaveAvatar = async () => {
        if (!previewAvatar || !profileImage || !s3ProfileUploadUrl?.data.uploadUserProfileImage.signedUrl) {
            console.log("previewAvatar", previewAvatar)
            return
        }
        uploadProfileImage({
            uploadUrl: s3ProfileUploadUrl?.data.uploadUserProfileImage.signedUrl || "",
            file: profileImage,
            hash
        })
    }

    const handleRemoveAvatar = () => {
        updateProfileUrl({ id: user?.id, username: user?.username, profile_url: "" })
    }
    return (
        <>
            <Box sx={{ px: 3, py: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                    <IconButton onClick={onBack}>
                        <ArrowBack />
                    </IconButton>
                    <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>
                        User Profile
                    </Typography>
                </Box>

                {/* User Summary */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 3, position: 'relative' }}>
                    <Badge
                        overlap="circular"
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    >
                        <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                            <CircularProgress
                                variant="determinate"
                                value={100}
                                size={86}
                                thickness={3}
                                sx={{
                                    color: theme.palette.grey[300],
                                    position: 'absolute',
                                    left: -3,
                                    top: -3,
                                    zIndex: -1,
                                }}
                            />
                            <CircularProgress
                                variant="determinate"
                                value={levelData?.data?.progress || 0}
                                size={86}
                                thickness={3}
                                sx={{
                                    color: theme.palette.secondary.main,
                                    position: 'absolute',
                                    left: -3,
                                    top: -3,
                                    zIndex: -1,
                                }}
                            />
                            <Avatar
                                src={user?.profile_url || undefined}
                                sx={{
                                    width: 80,
                                    height: 80,
                                    fontSize: "1.5rem",
                                    fontWeight: 600,
                                    backgroundColor: theme.palette.primary.main,
                                    border: `3px solid ${theme.palette.background.paper}`,
                                    boxShadow: theme.shadows[6],
                                }}
                            >
                                {loading ? <CircularProgress size={30} /> : getAvatarInitials(`${user?.first_name || ""} ${user?.last_name || ""}`)}
                            </Avatar>
                            {levelData?.data?.current_level && (
                                <Chip
                                    icon={<MilitaryTech sx={{ fill: "white", width: 16, height: 16 }} />}
                                    label={levelData.data.current_level}
                                    size="small"
                                    sx={{
                                        position: "absolute",
                                        top: 0,
                                        left: "50%",
                                        transform: "translate(-50%, -50%)",
                                        background: `linear-gradient(45deg, ${theme.palette.warning.light}, ${theme.palette.warning.main})`,
                                        color: theme.palette.warning.contrastText,
                                        fontWeight: 500,
                                        boxShadow: `0 4px 12px ${alpha(theme.palette.warning.main, 0.6)}`,
                                        border: `1px solid ${alpha(theme.palette.common.white, 0.5)}`,
                                    }}
                                />
                            )}
                        </Box>
                    </Badge>

                    <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                            <Typography variant="h5" sx={{ fontWeight: 700 }}>
                                {user?.first_name} {user?.last_name}
                            </Typography>
                            <Chip
                                label={titleCase(user?.status || "")}
                                size="small"
                                sx={{
                                    backgroundColor: alpha(getStatusColor(user?.status).backgroundColor, 1),
                                    color: getStatusColor(user?.status).color,
                                    fontWeight: 500,
                                }}
                            />
                            {user?.role?.display_name && <Chip
                                label={user?.role?.display_name}
                                size="small"
                                sx={{
                                    backgroundColor: alpha(getRoleColor(user?.role?.display_name), 0.1),
                                    color: getRoleColor(user?.group),
                                    fontWeight: 500,
                                }}
                            />}
                        </Box>
                        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                            @{user?.display_name || "-"} • {user?.email}
                        </Typography>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <Shield sx={{ fontSize: "1rem", color: user?.enable_mfa ? "#10b981" : "#6b7280" }} />
                                <Typography variant="caption" color="text.secondary">
                                    MFA {user?.enable_mfa ? "Enabled" : "Disabled"}
                                </Typography>
                            </Box>
                            {user?.title && (
                                <Chip
                                    icon={<EmojiEvents sx={{ fill: theme.palette.secondary.main }} />}
                                    label={user.title}
                                    size="small"
                                    variant="outlined"
                                    sx={{
                                        borderColor: alpha(theme.palette.secondary.main, 0.5),
                                        color: 'text.primary',
                                        fontWeight: 500,
                                    }}
                                />
                            )}
                            {user?.gamification_sub_title?.title && (
                                <Chip
                                    icon={<Stars sx={{ fill: theme.palette.primary.main }} />}
                                    label={user.gamification_sub_title.title}
                                    size="small"
                                    variant="outlined"
                                    sx={{
                                        borderColor: alpha(theme.palette.primary.main, 0.5),
                                        color: 'text.primary',
                                        fontWeight: 500,
                                    }}
                                />
                            )}
                        </Box>
                    </Box>
                    <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
                        <Button
                            component="label"
                            variant="outlined"
                            size="small"
                            startIcon={<PhotoCamera />}
                        >
                            Change Photo
                            <input type="file" hidden accept="image/*" onChange={handleAvatarUpload} />
                        </Button>
                        {user?.profile_url && (
                            <IconButton
                                size="small"
                                onClick={() => setAvatarDeleteDialog(true)}
                                sx={{
                                    ml: 1,
                                    color: 'text.secondary',
                                    '&:hover': {
                                        color: 'error.main',
                                        backgroundColor: alpha(theme.palette.error.main, 0.1)
                                    }
                                }}
                            >
                                <Cancel fontSize="small" />
                            </IconButton>
                        )}
                    </Box>
                </Box>
            </Box>
            <Dialog open={avatarDialog} onClose={() => setAvatarDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Update Profile Picture</DialogTitle>
                <DialogContent>
                    <Box sx={{ textAlign: "center", py: 2 }}>
                        {previewAvatar && (
                            <Avatar
                                src={(!generateS3UrlLoader ? previewAvatar : "")}
                                sx={{
                                    width: 150,
                                    height: 150,
                                    mx: "auto",
                                    mb: 2,
                                    border: `4px solid ${theme.palette.primary.main}`,
                                }}
                            >
                                {generateS3UrlLoader && <CircularProgress size={30} />}

                            </Avatar>
                        )}
                        <Typography variant="body2" color="text.secondary">
                            Preview of your new profile picture
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAvatarDialog(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleSaveAvatar}
                        disabled={loading || loaderProfile || generateS3UrlLoader}
                        startIcon={(loading || loaderProfile) ? <CircularProgress size={16} color='info' /> : <CloudUpload />}
                    >
                        {(loading || loaderProfile) ? "Uploading..." : "Save Picture"}
                    </Button>
                </DialogActions>
            </Dialog>
            <Dialog open={avatarDeleteDialog} onClose={() => setAvatarDeleteDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Delete Profile Picture</DialogTitle>
                <DialogContent>
                    <Box sx={{ textAlign: "center", py: 2 }}>
                        {user?.profile_url && (
                            <Avatar
                                src={user?.profile_url || undefined}
                                sx={{
                                    width: 150,
                                    height: 150,
                                    mx: "auto",
                                    mb: 2,
                                    border: `4px solid ${theme.palette.primary.main}`,
                                }}
                            />
                        )}
                        <Typography variant="body2" color="text.secondary">
                            Are you sure want to remove profile image
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAvatarDeleteDialog(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleRemoveAvatar}
                        disabled={loading || loaderProfile || generateS3UrlLoader}
                        startIcon={(loading || loaderProfile) ? <CircularProgress size={16} color='info' /> : <Delete />}
                    >
                        {(loading || loaderProfile) ? "Deleting..." : "Delete Profile image"}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

export default UserProfileHeader
