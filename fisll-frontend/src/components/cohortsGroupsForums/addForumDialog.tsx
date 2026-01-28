import { Box, Button, Card, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, Grid, IconButton, InputLabel, MenuItem, Select, TextField, Typography, useTheme } from "@mui/material"
import { useEffect, useState } from "react"
import { useCreateGroupForum, useGenerateForumImageUploadUrl, useUpdateGroupForum, useUploadCohortAvatarImage } from "@/services/cohortsGroup"
import { getFileExtension } from "@thirteen-13/string-utility"
import { Close, CloudUpload } from "@mui/icons-material"
import { createImageBlob, hashFileMD5 } from "@/util"
import { useAppSelector } from "@/hooks/reduxHooks"

export default function AddForumDialog({ open, groupId, onClose, initial }: {
    open: boolean
    groupId: string
    onClose: () => void
    initial?: any
}) {
    const theme = useTheme();
    const [forumUpload, setForumUpload] = useState<File>()
    const userId = useAppSelector((store) => store?.user?.details?.id);
    const [forumUploadPreview, setForumUploadPreview] = useState<string>("")
    const [forumError, setForumError] = useState({
        title: "",
        postDescription: "",
    })
    const [forumCreatedata, setForumCreatedata] = useState<any>({
        title: initial.title || "",
        postDescription: initial.post_description || "",
        userId: userId,
        courseId: "",
        groupId: groupId,
        source: initial.source || "",
        category: initial.category || "",
        forumId: initial.id || ""
    })
    const [hash, setHash] = useState<string>("");
    const { mutate: generatethumnailUploadLink, data: s3ThumbnailUploadUrl, isPending: docUploadUrlLoader } = useGenerateForumImageUploadUrl()
    const { mutate: createForum, isPending: isCreateForumLoading } = useCreateGroupForum({
        onSuccess: () => {
            console.log("Group Forum Create successfully.")
            onClose()
        }
    });
    const { mutate: updateForum, isPending: updateLoading } = useUpdateGroupForum({
        onSuccess: () => {
            console.log("Group Forum updated successfully.")
            onClose()
        }
    });
    const { mutateAsync: uploadThumbnail, isPending: imageUploadLoading } = useUploadCohortAvatarImage(() => {
        console.log("UploadThumbnail successfully.")
    });
    useEffect(() => {
        if (s3ThumbnailUploadUrl?.signedUrl && forumUpload) {
            createImageBlob(forumUpload).then((result) => {
                setForumUploadPreview(result as string)
            })
            setForumCreatedata({ ...forumCreatedata, source: s3ThumbnailUploadUrl?.file_path })
        }
    }, [s3ThumbnailUploadUrl])

    const handleThumbnailUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setForumUpload(file);
            hashFileMD5(file).then((hash) => {
                setHash(hash);
                generatethumnailUploadLink({
                    file_type: getFileExtension(file.name),
                    user_id: userId || "",
                    hash,
                });
            });
        }
    }
    const CreateForumSubmit = () => {
        const error = forumValidation(forumCreatedata)
        if (error) {
            const save = () => {
                if (!!forumCreatedata.forumId) {
                    if (forumUploadPreview) {
                        updateForum(forumCreatedata)
                    } else {
                        const { source, ...params } = forumCreatedata;
                        updateForum(params)
                    }
                } else {
                    const { forumId, ...params } = forumCreatedata;
                    createForum(params)
                }
            }
            if (forumUpload && forumUploadPreview) {
                uploadThumbnail({ uploadUrl: s3ThumbnailUploadUrl?.signedUrl || "", file: forumUpload, hash }).then(() => {
                    save();
                })
            } else {
                save();
            }
        }
    }
    const forumValidation = (data: any) => {
        setForumError({
            title: "",
            postDescription: "",
        })
        let error = true;
        if (!data.title) {
            setForumError({ ...forumError, title: "Title is required" })
            error = false
        }
        if (!data.postDescription) {
            setForumError({ ...forumError, postDescription: "Description is required" })
            error = false
        }
        return error
    }
    return (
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
                        {forumCreatedata.forumId ? "Update Forum" : "Create Forum"}
                    </Typography>
                </Box>
                <IconButton onClick={onClose} sx={{}}>
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <TextField
                    label="Title"
                    value={forumCreatedata.title}
                    onChange={(e) => setForumCreatedata({ ...forumCreatedata, title: e.target.value })}
                    name='name'
                    variant="outlined"
                    fullWidth
                    margin="normal"
                    required
                    error={!!forumError.title}
                    helperText={forumError.title}
                />
                <TextField
                    multiline
                    rows={4}
                    label="Description"
                    value={forumCreatedata.postDescription}
                    onChange={(e) => setForumCreatedata({ ...forumCreatedata, postDescription: e.target.value })}
                    name='description'
                    variant="outlined"
                    fullWidth
                    margin="normal"
                />
                <FormControl fullWidth margin="normal">
                    <InputLabel>Category</InputLabel>
                    <Select
                        value={forumCreatedata.category}
                        label="Category"
                        onChange={(e) => setForumCreatedata({ ...forumCreatedata, category: e.target.value })}
                    >
                        <MenuItem value="General">General</MenuItem>
                        <MenuItem value="Discussion">Discussion</MenuItem>
                        <MenuItem value="Announcement">Announcement</MenuItem>
                        <MenuItem value="FAQ">FAQ</MenuItem>
                    </Select>
                </FormControl>
                <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ ml: 2 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                            Upload
                        </Typography>
                        <Card
                            sx={{
                                height: 280,
                                width: 280,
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
                            {(forumUploadPreview || initial?.source) ? (
                                <img
                                    src={forumUploadPreview || initial?.source || ""}
                                    alt="Forum thumbnail preview"
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        // objectFit: "cover",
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
                                        Click to upload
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

            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancel</Button>
                <Button
                    disabled={isCreateForumLoading || updateLoading}
                    variant="outlined"
                    onClick={() => CreateForumSubmit()}
                >
                    {(isCreateForumLoading || updateLoading || imageUploadLoading) && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                    {forumCreatedata.forumId ? "Update" : "Create"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
