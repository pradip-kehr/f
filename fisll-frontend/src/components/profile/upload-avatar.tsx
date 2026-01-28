import { Avatar, Badge, Box, Button, Card, CardContent, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography, useTheme } from '@mui/material'
import React, { useState } from 'react'
import { useGenerateProfileS3UploadUrl, useUpdateProfile, useUploadProfile } from '@/services/authentication'
import { useAppSelector } from '@/hooks/reduxHooks'
import { getAvatarInitials, hashFileMD5 } from '@/util'
import { toast } from 'react-toastify'

import Delete from '@mui/icons-material/Delete'
import CloudUpload from '@mui/icons-material/CloudUpload'
import PhotoCamera from '@mui/icons-material/PhotoCamera'

const UploadAvatar = () => {
    const theme = useTheme();
    const profile = useAppSelector(store => store?.user?.details);
    const [avatarDialog, setAvatarDialog] = useState(false)
    const [previewAvatar, setPreviewAvatar] = useState<string | null>(null)
    const [profileImage, setProfileImage] = useState<File>();
    const { mutate: generateS3UploadUrl, data: s3ProfileUploadUrl, isPending: generateS3UrlLoader } = useGenerateProfileS3UploadUrl();
    const { mutate: updateProfileUrl, isPending: loaderProfile } = useUpdateProfile(() => {
        setAvatarDialog(false)
        setPreviewAvatar(null)

    });
    const [hash, setHash] = useState<string>("");
    const { mutate: uploadProfileImage, isPending: loading } = useUploadProfile(() => {
        if (!!profile?.id && !!s3ProfileUploadUrl?.data?.uploadUserProfileImage?.signedUrl)
            updateProfileUrl({ username: profile?.username, id: profile?.id, profile_url: s3ProfileUploadUrl?.data?.uploadUserProfileImage?.file_path })
    });

    const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        console.log(event.target.files, 'event.target.files')
        if (!file) return;
        setProfileImage(file);
        if (file) {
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
        hashFileMD5(file).then((hash) => {
            setHash(hash);
            generateS3UploadUrl({ file_type: extension || "", username: profile?.id || "", hash: hash })
        });
    }

    const handleSaveAvatar = async () => {
        if (!previewAvatar || !profileImage || !s3ProfileUploadUrl?.data.uploadUserProfileImage.signedUrl) {
            console.log("previewAvatar", previewAvatar)
            return
        }
        console.log("previewAvatar", previewAvatar)
        uploadProfileImage({
            uploadUrl: s3ProfileUploadUrl?.data.uploadUserProfileImage.signedUrl || "",
            file: profileImage,
            hash
        })
    }

    const handleRemoveAvatar = async () => {
        updateProfileUrl({ id: profile?.id, profile_url: "", username: profile?.username })
    }

    return (
        <>
            <Card sx={{ borderRadius: 3, textAlign: "center" }}>
                <CardContent sx={{ p: 3 }}>
                    <Box sx={{ position: "relative", display: "inline-block", mb: 3 }}>
                        <Badge
                            overlap="circular"
                            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                            badgeContent={
                                <IconButton
                                    component="label"
                                    size="small"
                                    sx={{
                                        backgroundColor: theme.palette.primary.main,
                                        color: "#ffffff",
                                        "&:hover": {
                                            backgroundColor: theme.palette.primary.dark,
                                        },
                                    }}
                                >
                                    <PhotoCamera fontSize="small" />
                                    <input type="file" hidden accept="image/*" onChange={handleAvatarUpload} />
                                </IconButton>
                            }
                        >
                            <Avatar
                                src={profile?.profile_url || undefined}
                                sx={{
                                    width: 120,
                                    height: 120,
                                    fontSize: "2rem",
                                    fontWeight: 600,
                                    backgroundColor: theme.palette.primary.main,
                                    border: `4px solid ${theme.palette.background.paper}`,
                                    boxShadow: "0 8px 30px rgba(0, 0, 0, 0.12)",
                                }}
                            >
                                {getAvatarInitials(`${profile?.first_name || ""} ${profile?.last_name || ""}`)}
                            </Avatar>
                        </Badge>
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                        {profile?.first_name || ""} {profile?.last_name || ""}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {profile?.role?.display_name || ""}
                    </Typography>

                    {profile?.profile_url && (
                        <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            startIcon={loaderProfile ? <CircularProgress size={16} /> : <Delete />}
                            onClick={handleRemoveAvatar}
                            disabled={loaderProfile}
                            sx={{ mt: 1 }}
                        >
                            {loaderProfile ? "Removing..." : "Remove Photo"}
                        </Button>
                    )}
                </CardContent>
            </Card>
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
        </>
    )
}

export default UploadAvatar
