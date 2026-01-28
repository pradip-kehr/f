import Conditions from "@/components/levels/add-edit/Conditions";
import { useCreateSystemSetting, useUpdateSystemSetting, } from "@/services/system-settings";
import { Condition, Frequency, SystemSettingDataType, } from "@/services/system-settings/type";
import { alpha, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, Stack, Switch, Tab, Tabs, TextField, Typography, useTheme } from "@mui/material";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useParams } from "react-router";

import Save from "@mui/icons-material/Save";
import Close from "@mui/icons-material/Close";
import Cancel from "@mui/icons-material/Cancel";

type FormData = {
    id?: string
    name: string
    description: string
    is_active: boolean
    logic_type: string
    xp_points: number | ""
    frequency: Frequency;
}
const DEFAULT_FORM_DATA: FormData = {
    name: "",
    description: "",
    is_active: true,
    logic_type: "ALL",
    xp_points: "",
    frequency: Frequency.ONCE,
}
type Props = {
    open: boolean
    mode: "create" | "edit"
    selectedxp?: SystemSettingDataType;
    setSelectedxp: React.Dispatch<React.SetStateAction<SystemSettingDataType | undefined>>
    onClose: () => void
}
const AddEdit = ({
    open,
    mode,
    selectedxp: selectedxp,
    onClose,
}: Props) => {
    const theme = useTheme()
    const [tab, setTab] = useState(0)
    const [conditions, setConditions] = useState<Condition[]>([]);
    const [conditionError, setConditionError] = useState<string>("");
    const [detailError, setDetailError] = useState<string>("");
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
    useEffect(() => {
        if (selectedxp) {
            setConditions(selectedxp?.conditions || []);
            setValue("name", selectedxp?.name || "")
            setValue("description", selectedxp?.description || "")
            setValue("is_active", !!selectedxp.is_active)
            setValue("logic_type", selectedxp.logic_type || "ALL")
            setValue("xp_points", selectedxp.xp_points || 0);
            setValue("frequency", selectedxp.frequency || Frequency.EVERY_TIME)
        }
    }, [selectedxp])
    const submitData = (data: FormData) => {
        let is_error = false
        if (data?.name === "") {
            setError("name", { type: "required", message: "Xp is required" });
            setDetailError("Xp is required");
            is_error = true
        } else {
            setDetailError("");
        }
        if (data.xp_points === "" || data.xp_points === null) {
            setError("xp_points", { type: "required", message: "XP points are required" });
            setDetailError((prev) => prev ? `${prev}, and XP points are required` : "XP points are required");
            is_error = true;
        }
        if (conditions.length === 0) {
            is_error = true
            setConditionError("Please add at least one conditions")
        }
        let tmp_condition: Condition[] = [];

        tmp_condition = conditions.map((c) => {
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
        hadleSaveXpInfo(data, tmp_condition);
    }
    const hadleSaveXpInfo = (data: FormData, tmp_condition: Condition[]) => {

        if (selectedxp?.id) {
            updateLevel({
                ...data,
                xp_points: Number(data.xp_points),
                frequency: data.frequency,
                conditions: tmp_condition,
                prev_display_order: null,
                next_display_order: null,
                type: type || "",
                id: selectedxp?.id
            })
        } else {
            createLevel({
                ...data,
                xp_points: Number(data.xp_points),
                frequency: data.frequency,
                conditions: tmp_condition,
                prev_display_order: null,
                next_display_order: null,
                type: type || ""
            })
        }

    };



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
                        {mode === "create" ? "Create Xp" : "Edit Xp"}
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
                            <Grid size={{ xs: 12 }}>
                                <Controller
                                    name="name"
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
                                            label="Xp Name"
                                            placeholder="Enter Xp title..."
                                            error={!!errors.name}
                                            helperText={errors.name?.message}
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
                                <Grid container spacing={2} sx={{ mb: 2 }}>
                                    <Grid size={{ xs: 12 }}>
                                        <Controller
                                            name="xp_points"
                                            control={control}
                                            rules={{
                                                required: "XP points are required",
                                                min: {
                                                    value: 0,
                                                    message: "XP points cannot be negative"
                                                }
                                            }}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        if (value === '' || value === null) {
                                                            field.onChange('');
                                                        } else {
                                                            field.onChange(Math.abs(parseFloat(value)));
                                                        }
                                                    }}
                                                    fullWidth
                                                    label="XP Points"
                                                    type="number"
                                                    placeholder="Enter XP points..."
                                                    error={!!errors.xp_points}
                                                    inputProps={{ min: 0 }}
                                                    helperText={errors.xp_points?.message}
                                                />
                                            )}
                                        />
                                    </Grid>
                                    {/* <Grid size={{ xs: 6 }}> */}
                                    {/*     <Controller */}
                                    {/*         name="frequency" */}
                                    {/*         control={control} */}
                                    {/*         render={({ field }) => ( */}
                                    {/*             <FormControl> */}
                                    {/*                 <FormLabel>Frequency</FormLabel> */}
                                    {/*                 <RadioGroup row {...field}> */}
                                    {/*                     <FormControlLabel value={Frequency.EVERY_TIME} control={<Radio />} label="Everytime" /> */}
                                    {/*                     <FormControlLabel value={Frequency.ONCE} control={<Radio />} label="Once" /> */}
                                    {/*                 </RadioGroup> */}
                                    {/*             </FormControl> */}
                                    {/*         )} */}
                                    {/*     /> */}
                                    {/* </Grid> */}
                                </Grid>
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
                        </Stack>
                    </Stack>
                )}
                {tab === 1 && (
                    <>
                        {!!conditionError && conditions?.length === 0 && <Typography color="error" sx={{ mt: 1, textAlign: "center", display: "flex", alignItems: "center" }}>{conditionError}</Typography>}
                        <Conditions generalDetails={selectedxp} conditions={conditions} setConditions={setConditions} />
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
                    disabled={isPending || isPendingUpdate}
                    variant="text"
                    sx={{ textTransform: "none", fontWeight: 800, opacity: 0.85 }}
                    startIcon={<Cancel />}
                >
                    Cancel
                </Button>
                <Button
                    type='submit'
                    disabled={isPending || isPendingUpdate}
                    variant="contained"
                    startIcon={isPending || isPendingUpdate ? <CircularProgress color="inherit" size={20} /> : <Save />}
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
export default AddEdit;
