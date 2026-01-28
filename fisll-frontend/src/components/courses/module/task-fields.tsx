import { TASK_TYPES } from "@/services/course/types";
import { SectionData } from "@/services/quiz/type";
import { Alert, Box, Card, CardContent, Chip, Divider, Grid, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Control, Controller, FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";

import Info from "@mui/icons-material/Info";
import Share from "@mui/icons-material/Share";
import Timer from "@mui/icons-material/Timer";
import People from "@mui/icons-material/People";
import Repeat from "@mui/icons-material/Repeat";
import Schedule from "@mui/icons-material/Schedule";
import CalendarToday from "@mui/icons-material/CalendarToday";

type Props = {
    errors: FieldErrors<SectionData>;
    watch: UseFormWatch<SectionData>;
    control: Control<SectionData, any, SectionData>;
    setValue: UseFormSetValue<SectionData>;
}

const TaskFields = ({ watch, control, errors, setValue }: Props) => {
    return (
        <>
            <Grid size={{ xs: 12 }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                    Task Type
                </Typography>

                <Grid container spacing={2}>
                    {[
                        { type: TASK_TYPES.single_time.value, label: TASK_TYPES.single_time.label, ...getTaskTypeInfo(TASK_TYPES.single_time.value) },
                        { type: TASK_TYPES.multi_day.value, label: TASK_TYPES.multi_day.label, ...getTaskTypeInfo(TASK_TYPES.multi_day.value) },
                        { type: TASK_TYPES.referral.value, label: TASK_TYPES.referral.label, ...getTaskTypeInfo(TASK_TYPES.referral.value) },
                    ].map((option) => {
                        return (
                            <Box sx={{ display: "flex", gap: 2 }} key={option.type}>
                                <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
                                    <ToggleButtonGroup
                                        value={watch("task_type")}
                                        exclusive
                                        onChange={(_, value) => value && setValue("task_type", value)}
                                        sx={{
                                            "& .MuiToggleButton-root": {
                                                mx: 0.5,
                                                px: 3,
                                                py: 1.5,
                                                minWidth: "140px",
                                                transition: "all 0.3s ease",
                                                "&:hover": {
                                                    transform: "translateY(-2px)",
                                                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                                                },
                                            },
                                        }}
                                    >
                                        <ToggleButton
                                            value={option.type}
                                            sx={{
                                                borderColor: `${watch("task_type") === option.type ? option.color : "divider"} !important`,
                                                backgroundColor: `${watch("task_type") === option.type ? `${option.color}10` : "transparent"} !important`,
                                                color: `${watch("task_type") === option.type ? option.color : "text.primary"} !important`,
                                                "&:hover": {
                                                    borderColor: option.color,
                                                    backgroundColor: `${option.color}05`,
                                                    transform: "translateY(-2px)",
                                                },
                                            }}
                                        >
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                {option.icon}
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                                                        {option.label}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ opacity: 0.8 }}>
                                                        {option.description}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </ToggleButton>

                                    </ToggleButtonGroup>
                                </Box>
                            </Box>
                        )
                    })}
                </Grid>
            </Grid>

            {/* Multi-Day Configuration */}
            {watch("task_type") === TASK_TYPES.multi_day.value && (
                <Grid size={{ xs: 12 }}>
                    <Alert severity="info" icon={<Info />} sx={{ my: 3 }}>
                        Configure the multi-day task settings. Users will need to complete uploads on scheduled intervals.
                    </Alert>

                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="task_interval"
                                control={control}
                                rules={{
                                    required: "Interval is required",
                                    validate: value => !isNaN(parseFloat(`${value}`)) || 'Must be a valid interval',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        disabled={true}
                                        type="text"
                                        label="Day Interval"
                                        placeholder="Please enter interval..."
                                        error={!!errors.task_interval}
                                        helperText={errors.task_interval?.message || "Number of days between each upload."}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <Box sx={{ mr: 1, color: "#10b981" }}>
                                                        <Schedule />
                                                    </Box>
                                                ),
                                            }
                                        }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="task_count"
                                control={control}
                                rules={{
                                    required: "Upload Count is required",
                                    validate: value => !isNaN(parseFloat(`${value}`)) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        // label="Upload Count"
                                        label="Duration"
                                        type="text"
                                        error={!!errors.task_count}
                                        helperText={errors.task_count?.message || "Total number of uploads required."}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <Box sx={{ mr: 1, color: "#3b82f6" }}>
                                                        <Repeat />
                                                    </Box>
                                                ),
                                            }
                                        }}
                                    />
                                )}
                            />
                        </Grid>
                    </Grid>

                    <Alert
                        severity="success"
                        sx={{
                            mt: 3,
                            background: "linear-gradient(135deg, #10b98110 0%, #10b98120 100%)",
                            border: "1px solid #10b981",
                            borderRadius: 2,
                        }}
                    >
                        <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>
                            📅 Task Duration Summary
                        </Typography>
                        <Typography variant="body2">
                            Users will complete <strong>{watch("task_count")}</strong>
                            {watch("task_count") === 1 ? " upload" : " uploads"} with <strong>{watch("task_interval")}</strong>{" "}
                            day intervals, spanning approximately{" "}
                            <strong>{(watch("task_count") || 0) * (watch("task_interval") || 0)}</strong> total days.
                        </Typography>
                    </Alert>
                </Grid>
            )}
            {[TASK_TYPES.single_time.value, TASK_TYPES.multi_day.value].includes(`${watch("task_type")}`) && (
                <Grid size={{ xs: 12 }}>
                    <Divider sx={{ my: 2 }}>
                        <Chip
                            onClick={()=>{}}
                            label="Approval Settings"
                            sx={{
                                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                                color: "white",
                                fontWeight: 600,
                            }}
                        />
                    </Divider>

                    <Card
                        sx={{
                            border: "2px solid",
                            borderColor: watch("auto_approve_task") ? "#10b981" : "#f59e0b",
                            backgroundColor: watch("auto_approve_task") ? "#10b98110" : "#f59e0b10",
                            transition: "all 0.3s ease",
                            cursor: "pointer",
                            "&:hover": {
                                transform: "translateY(-2px)",
                                boxShadow: "0 8px 25px rgba(0,0,0,0.15)",
                            },
                        }}
                        onClick={() => setValue("auto_approve_task", !watch("auto_approve_task"))}
                    >
                        <CardContent sx={{ p: 3 }}>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                    <Box
                                        sx={{
                                            width: 48,
                                            height: 48,
                                            borderRadius: "50%",
                                            background: watch("auto_approve_task")
                                                ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                                                : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            color: "white",
                                            fontSize: 24,
                                            transition: "all 0.3s ease",
                                        }}
                                    >
                                        {watch("auto_approve_task") ? "✓" : "⏳"}
                                    </Box>
                                    <Box>
                                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                                            {watch("auto_approve_task") ? "Auto-Approve Enabled" : "Manual Review Required"}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {watch("auto_approve_task")
                                                ? "Task submissions will be automatically approved"
                                                : "Task submissions require manual review and approval"}
                                        </Typography>
                                    </Box>
                                </Box>

                                <Box
                                    sx={{
                                        width: 60,
                                        height: 32,
                                        borderRadius: 16,
                                        backgroundColor: watch("auto_approve_task") ? "#10b981" : "#e5e7eb",
                                        position: "relative",
                                        transition: "all 0.3s ease",
                                        cursor: "pointer",
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: "50%",
                                            backgroundColor: "white",
                                            position: "absolute",
                                            top: 2,

                                            left: watch('auto_approve_task') ? 30 : 2,
                                            transition: "all 0.3s ease",
                                            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                        }}
                                    />
                                </Box>
                            </Box>

                            <Alert
                                severity={watch('auto_approve_task') ? "success" : "warning"}
                                sx={{
                                    background: watch('auto_approve_task')
                                        ? "linear-gradient(135deg, #10b98115 0%, #10b98125 100%)"
                                        : "linear-gradient(135deg, #f59e0b15 0%, #f59e0b25 100%)",
                                    border: `1px solid ${watch('auto_approve_task') ? "#10b981" : "#f59e0b"}`,
                                    borderRadius: 2,
                                    "& .MuiAlert-icon": {
                                        color: watch('auto_approve_task') ? "#10b981" : "#f59e0b",
                                    },
                                }}
                            >
                                <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                                    {watch('auto_approve_task') ? "🚀 Instant Approval" : "👀 Quality Control"}
                                </Typography>
                                <Typography variant="body2">
                                    {watch('auto_approve_task')
                                        ? "User submissions will be instantly approved upon upload, allowing immediate task completion and reward distribution."
                                        : "All user submissions will be queued for manual review. Admins must approve each submission before users can complete the task."}
                                </Typography>
                            </Alert>

                            <Box sx={{ mt: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
                                <Chip
                                    label={watch('auto_approve_task') ? "Fast Processing" : "Quality Assurance"}
                                    size="small"
                                    sx={{
                                        backgroundColor: watch('auto_approve_task') ? "#10b98120" : "#f59e0b20",
                                        color: watch('auto_approve_task') ? "#10b981" : "#f59e0b",
                                        fontWeight: 600,
                                    }}
                                />
                                <Chip
                                    label={watch('auto_approve_task') ? "No Admin Work" : "Admin Control"}
                                    size="small"
                                    sx={{
                                        backgroundColor: watch('auto_approve_task') ? "#10b98120" : "#f59e0b20",
                                        color: watch('auto_approve_task') ? "#10b981" : "#f59e0b",
                                        fontWeight: 600,
                                    }}
                                />
                                <Chip
                                    label={watch('auto_approve_task') ? "Higher Risk" : "Lower Risk"}
                                    size="small"
                                    sx={{
                                        backgroundColor: watch('auto_approve_task') ? "#ef444420" : "#10b98120",
                                        color: watch('auto_approve_task') ? "#ef4444" : "#10b981",
                                        fontWeight: 600,
                                    }}
                                />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

            )}
            {/* Referral Configuration */}
            {watch("task_type") === TASK_TYPES.referral.value && (
                <Grid size={{ xs: 12 }}>
                    <Alert severity="info" icon={<Info />} sx={{ mb: 3 }}>
                        Configure how many referrals users need to complete this task.
                    </Alert>

                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <Controller
                                name="referral_count"
                                control={control}
                                rules={{
                                    required: "Referral count is required",
                                    validate: value => !isNaN(parseFloat(`${value}`)) || 'Must be a valid number',
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type="text"
                                        label="Required Referrals"
                                        error={!!errors.referral_count}
                                        helperText={errors.referral_count?.message || "Number of people user needs to refer."}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <Box sx={{ mr: 1, color: "#8b5cf6" }}>
                                                        <People />
                                                    </Box>
                                                ),
                                            }
                                        }}
                                    />
                                )}
                            />
                        </Grid>
                    </Grid>

                    <Alert
                        severity="success"
                        icon={<Share />}
                        sx={{
                            mt: 3,
                            background: "linear-gradient(135deg, #8b5cf610 0%, #8b5cf620 100%)",
                            border: "1px solid #8b5cf6",
                            borderRadius: 2,
                        }}
                    >
                        <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>
                            🎯 Referral Task Summary
                        </Typography>
                        <Typography variant="body2">
                            Users need to successfully refer <strong>{watch("referral_count")}</strong> unique {watch("referral_count") === 1 ? " user" : " users"} to complete this task. The referral will be counted automatically when a new user joins through their referral link.
                        </Typography>
                    </Alert>
                </Grid>
            )}
        </>
    )
}
export default TaskFields;
const getTaskTypeInfo = (taskType: string) => {
    switch (taskType) {
        case "multi-day":
            return {
                icon: <CalendarToday />,
                color: "#10b981",
                description: "Multiple days",
            }
        case "single-time":
            return {
                icon: <Timer />,
                color: "#f59e0b",
                description: "One time only",
            }
        case "referral":
            return {
                icon: <Share />,
                color: "#8b5cf6",
                description: "Refer other",
            }
        default:
            return {
                icon: <Timer />,
                color: "#f59e0b",
                description: "One-time task completion",
            }
    }
}
