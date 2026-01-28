import { useParams } from "react-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { getFileExtension } from "@thirteen-13/string-utility";
import { alpha, Box, Button, Card, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, Stack, Switch, Tab, Tabs, TextField, Typography, useTheme } from "@mui/material";

import Conditions from "@/components/levels/add-edit/Conditions";
import { Condition, SystemSettingDataType } from "@/services/system-settings/type";
import { useCreateSystemSetting, useGenerateBadgeUploadUrl, useUpdateSystemSetting, useUploadBadgeImage } from "@/services/system-settings";

import CancelIcon from '@mui/icons-material/Cancel';
import Close from '@mui/icons-material/Close';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import SaveIcon from '@mui/icons-material/Save';
import { hashFileMD5 } from "@/util";

type FormData = {
    id?: string
    title: string
    description: string
    is_active: boolean
    logic_type: string
    color: string
}
const DEFAULT_FORM_DATA: FormData = {
    title: "",
    description: "",
    is_active: true,
    logic_type: "ALL",
    color: "#667eea",
}
type Props = {
    open: boolean
    mode: "create" | "edit"
    selectedBadge?: SystemSettingDataType;
    setSelectedBadge: React.Dispatch<React.SetStateAction<SystemSettingDataType | undefined>>
    onClose: () => void
}
const AddEditBadgeDialog = ({
    open,
    mode,
    selectedBadge,
    onClose,
}: Props) => {
    const theme = useTheme()
    const [tab, setTab] = useState(0)
    const [imageFile, setImageFile] = useState<File>();
    const [detailError, setDetailError] = useState<string>("")
    const [conditions, setConditions] = useState<Condition[]>([])
    const [conditionError, setConditionError] = useState<string>("")
    const [imagePreview, setThumbnailPreview] = useState<string>("")
    const [hash, setHash] = useState<string>("");
    const { mutate: generateImageUploadLink, data: s3ImageUploadUrl, isPending: imageProcessLoading } = useGenerateBadgeUploadUrl()
    const { mutateAsync: uploadBadgeImage, isPending: imageUploadLoading } = useUploadBadgeImage(() => {
    });
    const { type } = useParams();
    const {
        control,
        handleSubmit,
        reset,
        setError,
        setValue,
        formState: { errors },
        watch
    } = useForm<FormData>({
        defaultValues: DEFAULT_FORM_DATA,
    });

    const { mutate: createLevel, isPending } = useCreateSystemSetting(() => {
        onClose();
        setConditions([]);
        reset(DEFAULT_FORM_DATA);
    });

    const { mutate: updateLevel, isPending: isPendingUpdate } = useUpdateSystemSetting(() => {
        onClose();
        setConditions([]);
        reset(DEFAULT_FORM_DATA);
    });

    const handleThumbnailUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            hashFileMD5(file).then((hash) => {
                setHash(hash);
                setImageFile(file);
                generateImageUploadLink({
                    content_type: getFileExtension(file.name),
                    hash,
                });
            });
        }
    }

    const submitData = (data: FormData) => {
        let is_error = false
        if (data?.title === "") {
            setError("title", { type: "required", message: "Badge Name is required" });
            setDetailError("Badge Name is required");
            is_error = true
        } else {
            setDetailError("");
        }
        if (conditions.length === 0) {
            is_error = true
            setConditionError("Please add at least one conditions")
        }
        const tmp_condition = conditions.map((c) => {
            if (c?.value === "") {
                is_error = true
                return {
                    ...c,
                    error: "Please select valid value"
                }
            }
            return {
                ...(c?.id?.includes("_pk") ? {} : { id: c.id }),
                metric: c.metric,
                module: c.module,
                operator: c.operator,
                value: c.value
            }
        })
        if (is_error) {
            setConditions(tmp_condition);
            return;
        }
        setConditionError("");
        if (s3ImageUploadUrl?.signedUrl && imageFile) {
            uploadBadgeImage({ uploadUrl: s3ImageUploadUrl!.signedUrl, file: imageFile!, hash, }).then(() => {
                hadleSaveBadgeInfo(data, tmp_condition);
            })
        } else {
            hadleSaveBadgeInfo(data, tmp_condition);

        }
    }

    const hadleSaveBadgeInfo = (data: FormData, tmp_condition: Condition[]) => {
        if (selectedBadge?.id) {
            updateLevel({
                ...data,
                conditions: tmp_condition,
                prev_display_order: null,
                next_display_order: null,
                ...(s3ImageUploadUrl?.file_path ? { image: s3ImageUploadUrl?.file_path } : {}),
                type: type || "",
                id: selectedBadge?.id
            })
        } else {
            createLevel({
                ...data,
                conditions: tmp_condition,
                ...(s3ImageUploadUrl?.file_path ? { image: s3ImageUploadUrl?.file_path } : {}),
                prev_display_order: null,
                next_display_order: null,
                type: type || ""
            })
        }

    };

    useEffect(() => {
        if (selectedBadge && mode === "edit") {
            setConditions(selectedBadge?.conditions || []);
            setValue("title", selectedBadge?.title || "")
            setValue("description", selectedBadge?.description || "")
            setValue("color", selectedBadge.color)
            setValue("is_active", !!selectedBadge.is_active)
            setValue("logic_type", selectedBadge.logic_type || "ALL")
        }
    }, [selectedBadge, mode])

    useEffect(() => {
        if (s3ImageUploadUrl?.signedUrl && imageFile) {
            const reader = new FileReader()
            reader.onload = (e) => {
                const result = e.target?.result as string
                setThumbnailPreview(result)
            }
            reader.readAsDataURL(imageFile);
        }
        // put singn url insted of image file in dependency array
    }, [imageFile, s3ImageUploadUrl]);
    console.log(imagePreview);
    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: 3,
                        overflow: "hidden",
                        boxShadow: "0 18px 48px rgba(0,0,0,0.28)",
                    },
                }
            }}
            component={"form"}
            onSubmit={handleSubmit(submitData)}
        >
            <DialogTitle
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.25,
                    borderBottom: `1px solid ${alpha(theme.palette.divider, 0.8)}`,
                    background:
                        theme.palette.mode === "dark"
                            ? "linear-gradient(135deg, rgba(30,58,138,.35) 0%, rgba(6,182,212,.18) 100%)"
                            : "linear-gradient(135deg, rgba(37,99,235,.10) 0%, rgba(6,182,212,.08) 100%)",
                }}
                component={"div"}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 900 }}>
                        {mode === "create" ? "Create Badge" : "Edit Badge"}
                    </Typography>
                    <Chip
                        size="small"
                        label={mode === "create" ? "New" : "Existing"}
                        color={mode === "create" ? "primary" : "secondary"}
                        sx={{ ml: 1, fontWeight: 800 }}
                    />
                </Box>
                <IconButton onClick={onClose} sx={{}}>
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2 }}>
                <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{
                    mb: 2,
                    display: "inline",
                    borderRadius: "12px 12px 0 0",
                    "& .MuiTabs-flexContainer": {
                        gap: 1,
                        p: 1,
                    },
                    "& .MuiTab-root": {
                        minHeight: 48,
                        textTransform: "none",
                        fontWeight: 500,
                        borderRadius: 2,
                        color: theme.palette.text.secondary,
                        transition: "all 0.2s ease-in-out",
                        "&:hover": {
                            backgroundColor:
                                theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                            color: theme.palette.text.primary,
                        },
                        "&.Mui-selected": {
                            backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                            color: theme.palette.primary.main,
                            fontWeight: 600,
                            boxShadow:
                                theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                            border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                        },
                    },
                    "& .MuiTabs-indicator": {
                        display: "none", // Hide the default indicator since we're using contained style
                    },
                }}>
                    <Tab label="Details" sx={{
                        color: detailError ? "#ff0000 !important" : ""
                    }} />
                    <Tab label="Conditions" sx={{
                        color: !!conditionError && conditions?.length === 0 ? "#ff0000 !important" : ""
                    }} />
                </Tabs>

                {tab === 0 && (
                    <Stack spacing={2}>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, sm: 9 }}>
                                <Controller
                                    name="title"
                                    control={control}
                                    rules={{
                                        required: "Level name is required",
                                        maxLength: {
                                            value: 200,
                                            message: "Name must be less than 200 characters",
                                        },
                                    }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            fullWidth
                                            label="Badge Name"
                                            placeholder="Enter badge title..."
                                            error={!!errors.title}
                                            helperText={errors.title?.message}
                                            // disabled={createCourseLoader}
                                            sx={{ mb: 3 }}
                                        />
                                    )}
                                />
                                <Controller
                                    name="description"
                                    control={control}
                                    rules={{
                                        maxLength: {
                                            value: 2000,
                                            message: "Description must be less than 2000 characters",
                                        },
                                    }}
                                    render={({ field }) => (
                                        <TextField
                                            {...field}
                                            fullWidth
                                            label="Description"
                                            error={!!errors.description}
                                            multiline
                                            minRows={2}
                                            helperText={errors.description?.message}
                                            // disabled={createCourseLoader}
                                            sx={{ mb: 2 }}
                                        />
                                    )}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 3 }}>
                                <Card
                                    sx={{
                                        display: "flex",
                                        height: 140,
                                        width: 140,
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
                                    onClick={() => document.getElementById("thumbnail-upload")?.click()}
                                >
                                    {(imagePreview || selectedBadge?.image) && !imageProcessLoading ? (
                                        <img
                                            src={imagePreview || selectedBadge?.image || ""}
                                            alt="Thumbnail preview"
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                borderRadius: 8,
                                            }}
                                        />
                                    ) : (
                                        <Box sx={{ textAlign: "center", p: 2 }}>
                                            {imageProcessLoading ?
                                                <CircularProgress size={40} color='inherit' sx={{ mr: 1 }} /> :
                                                <CloudUploadIcon sx={{ fontSize: 48, color: "text.secondary", mb: 1 }} />
                                            }
                                            <Typography variant="body2" color="text.secondary">
                                                Click to upload badge image
                                            </Typography>
                                        </Box>
                                    )}
                                </Card>
                                <input
                                    id="thumbnail-upload"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleThumbnailUpload}
                                    style={{ display: "none" }}
                                />
                            </Grid>
                        </Grid>
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexWrap: "wrap" }}>
                            <Typography sx={{ fontWeight: 900 }}>Logic:</Typography>
                            <Chip
                                label="Require ALL"
                                color={watch("logic_type") === "ALL" ? "primary" : "default"}
                                variant={watch("logic_type") === "ALL" ? "filled" : "outlined"}
                                onClick={() => {
                                    setValue("logic_type", "ALL")
                                }}
                                sx={{ fontWeight: 900, cursor: "pointer" }}
                            />
                            <Chip
                                label="Require ANY"
                                color={watch("logic_type") === "ANY" ? "primary" : "default"}
                                variant={watch("logic_type") === "ANY" ? "filled" : "outlined"}
                                onClick={() => {
                                    setValue("logic_type", "ANY")
                                }}
                                sx={{ fontWeight: 900, cursor: "pointer" }}
                            />
                            <FormControlLabel
                                control={<Switch
                                    checked={!!watch("is_active")}
                                    onChange={(e) => {
                                        setValue("is_active", e.target.checked);
                                    }} />
                                }
                                label="Active"
                                sx={{ ml: "auto" }}
                            />
                            <Controller
                                name="color"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="Accent Color"
                                        type="color"
                                        fullWidth
                                        error={!!errors.color}
                                        sx={{ maxWidth: 110, mb: 2 }}
                                    />
                                )}
                            />
                        </Stack>
                    </Stack>
                )}
                {tab === 1 && (
                    <>
                        {!!conditionError && conditions?.length === 0 && <Typography color="error" sx={{ mt: 1, textAlign: "center", display: "flex", alignItems: "center" }}>{conditionError}</Typography>}
                        <Conditions generalDetails={selectedBadge} conditions={conditions} setConditions={setConditions} />
                    </>
                )}
            </DialogContent>

            <DialogActions
                sx={{
                    p: 2,
                    borderTop: `1px solid ${alpha(theme.palette.divider, 0.8)}`,
                    display: "flex",
                    justifyContent: "end",
                }}
            >
                <Button
                    onClick={onClose}
                    disabled={isPending || isPendingUpdate || imageUploadLoading}
                    variant="text"
                    sx={{ textTransform: "none", fontWeight: 800, opacity: 0.85 }}
                    startIcon={<CancelIcon />}
                >
                    Cancel
                </Button>
                <Button
                    type='submit'
                    disabled={isPending || isPendingUpdate || imageUploadLoading}
                    variant="contained"
                    startIcon={isPending || isPendingUpdate || imageUploadLoading ? <CircularProgress color="inherit" size={20} /> : <SaveIcon />}
                    sx={{
                        borderRadius: 2,
                        textTransform: "none",
                        fontWeight: 900,
                        "&:hover": {
                            boxShadow: "0 14px 28px rgba(16,185,129,0.45)",
                            filter: "brightness(1.03)",
                        },
                    }}
                >
                    Save
                </Button>
            </DialogActions>
        </Dialog>
    )
}
export default AddEditBadgeDialog;
