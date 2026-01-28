"use client"
import ChallengeSelector from "@/components/challenges/ChallengeSelector";
import SimpleTagInput from "@/components/common/SimpleTagInput";
import CourseSelector from "@/components/courses/CourseSelector";
import { ChallengeType, } from "@/services/challenges/type";
import { CourseDataType } from "@/services/course/types";
import { Condition, SystemSettingDataType } from "@/services/system-settings/type";
import { MODULE_METRICS, OPERATORS } from "@/util/constant";
import { AddCircleOutline, Delete } from "@mui/icons-material";
import { alpha, Button, Chip, FormControl, Grid, IconButton, InputLabel, MenuItem, Paper, Select, Stack, TextField, Tooltip, Typography, useTheme } from "@mui/material"
import LevelSelector from "../LevelSelector";
import BadgeSelector from "@/components/badges/BadgeSelector";
import SubtitleSelector from "@/components/sub-title/SubtitleSelector";
import { toast } from "react-toastify";

import { useEffect, useState } from "react";

type Props = {
    generalDetails?: { color: string, id: string };
    conditions?: Condition[];
    setConditions?: React.Dispatch<React.SetStateAction<Condition[]>>;
}

const ValueInput = ({ condition, upsertCondition }: { condition: Condition, upsertCondition: (cid: string | undefined, partial: Partial<Condition>) => void }) => {
    const [localValue, setLocalValue] = useState(condition.value?.toString() ?? '');

    useEffect(() => {
        setLocalValue(condition.value?.toString() ?? '');
    }, [condition.value]);

    const handleBlur = () => {
        let numValue = parseFloat(localValue);
        if (localValue === '' || isNaN(numValue)) {
            numValue = 1;
        }
        const finalValue = Math.max(1, Math.min(9999, numValue));
        upsertCondition(condition.id, { value: finalValue });
        setLocalValue(finalValue.toString());
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setLocalValue(e.target.value);
    };

    return (
        <TextField
            label="Value"
            type="number"
            value={localValue}
            onChange={handleChange}
            onBlur={handleBlur}
            inputProps={{ min: 1, max: 9999 }}
            fullWidth
        />
    );
}

const Conditions = ({ generalDetails, conditions, setConditions }: Props) => {



    const theme = useTheme();
    const upsertCondition = (cid: string | undefined, partial: Partial<Condition>) => {
        setConditions?.((prev) =>
            prev?.map((c) => (c.id === cid ? { ...c, ...partial } : c)),
        )
    }
    const usedCombinations = new Set(
        conditions?.map(c => (c.operator ? `${c.module}-${c.metric}-${c.operator}` : null)).filter(Boolean)
    );
    const usedModuleMetricCombinations = new Set(
        conditions?.map(c => `${c.module}-${c.metric}`)
    );

    const isAllConditionsUsed = () => {
        const totalPossibleMetrics = Object.values(MODULE_METRICS)?.reduce(
            (acc, module) => acc + module?.metrics?.length,
            0
        );
        return usedModuleMetricCombinations.size >= totalPossibleMetrics;
    };

    const fullyUsedModules = Object.keys(MODULE_METRICS)?.filter(moduleKey => {
        const module = MODULE_METRICS[moduleKey];
        if (!module?.metrics || module?.metrics?.length === 0) {
            return true; // No metrics, so it's "fully used"
        }
        return module?.metrics?.every(metric => usedModuleMetricCombinations?.has(`${moduleKey}-${metric?.key}`));
    });


    console.log(conditions?.[0]?.module, 'conditions?.module')

    const addCondition = () => {
        if (conditions && conditions.length > 0) {
            const firstCondition = conditions[0];
            if (!firstCondition.module) {
                toast.error("Please select a module for the current condition first.");
                return;
            }
            if (!firstCondition.metric) {
                toast.error("Please select a metric for the current condition first.");
                return;
            }

            const metricInfo = MODULE_METRICS[firstCondition.module]?.metrics.find(m => m.key === firstCondition.metric);
            if (metricInfo) {
                if (metricInfo.operation_type === 'count' && !firstCondition.operator) {
                    toast.error("Please select an operator for the current condition first.");
                    return;
                }
                if (firstCondition.value === '' || firstCondition.value === null || firstCondition.value === undefined) {
                    toast.error("Please provide a value for the current condition first.");
                    return;
                }
            }
        }

        if (isAllConditionsUsed()) {
            toast.error("All possible conditions are already in use.");
        } else {
            const newCond: Partial<Condition> = {
                module: '',
                metric: '',
                operator: '',
                value: ''
            };
            setConditions?.((prev) => (prev ? [{ ...newCond, id: `${Date.now()}_pk`, operation_type: 'count' } as Condition, ...prev] : prev));
        }
    }

    const deleteCondition = (cid?: string) =>
        setConditions?.((prev) => (prev ? prev.filter((c) => c.id !== cid) : prev));

    return (
        <Stack spacing={1.25}>
            {conditions?.[0]?.module !== "xp_nfc_tap" &&
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
                        Conditions
                    </Typography>
                    <Button
                        variant="outlined"
                        onClick={addCondition}
                        startIcon={<AddCircleOutline />}
                        disabled={isAllConditionsUsed()}
                        sx={{ borderRadius: 2, textTransform: "none", fontWeight: 900 }}
                    >
                        Add Condition
                    </Button>
                </Stack>
            }

            {!conditions?.length && (
                <Paper
                    sx={{
                        p: 2.5,
                        borderRadius: 2,
                        textAlign: "center",
                        color: theme.palette.text.secondary,
                        border: `1px dashed ${alpha(theme.palette.text.secondary, 0.35)}`,
                    }}
                >
                    No conditions yet. Click “Add Condition” to define when this is achieved.
                </Paper>
            )}

            {conditions?.map((c, index) => {
                const metricOptions = MODULE_METRICS[c.module]?.metrics ?? [];
                const selectedMetric = metricOptions?.find((m) => m.key === c.metric);
                const isNewUnconfiguredCondition = index === 0 && !c.module;

                return (
                    <Paper
                        key={c.id}
                        sx={{
                            position: "relative",
                            p: 1.5,
                            borderRadius: 2,
                            border: `${isNewUnconfiguredCondition ? `1.5px solid ${theme.palette.primary.main}` : `1px solid ${alpha(generalDetails?.color || "#667eea", 0.35)}`
                                }`,
                            transition: 'border-color 0.3s ease-in-out',
                            background: theme.palette.mode === "dark" ? alpha(generalDetails?.color || "#667eea", 0.1) : alpha(generalDetails?.color || "#667eea", 0.06),
                        }}
                    >
                        {isNewUnconfiguredCondition && (
                            <Chip
                                label="New"
                                color="primary"
                                size="small"
                                sx={{
                                    position: "absolute",
                                    top: -10,
                                    left: 12,
                                    fontWeight: 700,
                                }}
                            />
                        )}
                        <Grid container spacing={1.5} alignItems="center">
                            <Grid size={{ xs: 12, md: 3 }}>
                                <FormControl fullWidth>
                                    <InputLabel>Module</InputLabel>
                                    <Select
                                        label="Module"
                                        value={c.module}
                                        onChange={(e) => {
                                            const mod = e.target.value;
                                            // When module changes, reset metric and other dependent fields
                                            const resetFields: Partial<Condition> = { module: mod, metric: '', operator: '', value: '' };
                                            upsertCondition(c.id, resetFields);
                                        }}

                                    // onChange={(e) => {
                                    //     const selectedMetricKey = e.target.value;
                                    //     const metricInfo = MODULE_METRICS[c.module]?.metrics.find(
                                    //         m => m.key === selectedMetricKey
                                    //     );

                                    //     let resetFields: Partial<Condition> = {
                                    //         module: selectedMetricKey,
                                    //         metric: selectedMetricKey,
                                    //         operator: '',
                                    //         value: ''
                                    //     };

                                    //     // ✅ AUTO SET for tap
                                    //     if (metricInfo?.operation_type === "tap") {
                                    //         resetFields = {
                                    //             metric: selectedMetricKey,
                                    //             operator: "tap",
                                    //             value: 1
                                    //         };
                                    //     }

                                    //     upsertCondition(c.id, resetFields);
                                    // }}

                                    >
                                        {Object.keys(MODULE_METRICS).map((key) => {
                                            const isUsed = fullyUsedModules.includes(key) && c.module !== key;
                                            return (
                                                <MenuItem key={key} value={key} disabled={isUsed}>
                                                    {MODULE_METRICS[key]?.label}
                                                </MenuItem>
                                            );
                                        })}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, md: 3.5 }}>
                                <FormControl fullWidth>
                                    <InputLabel>Metric</InputLabel>
                                    <Select
                                        label="Metric"
                                        value={c.metric}
                                        disabled={!c.module}
                                        // onChange={(e) => {
                                        //     const resetFields: Partial<Condition> = { metric: e.target.value, operator: '', value: '' };
                                        //     upsertCondition(c.id, resetFields);
                                        // }}
                                        onChange={(e) => {
                                            const selectedMetricKey = e.target.value;
                                            const metricInfo = MODULE_METRICS[c.module]?.metrics.find(
                                                m => m.key === selectedMetricKey
                                            );

                                            let resetFields: Partial<Condition> = {
                                                // module: selectedMetricKey,
                                                metric: selectedMetricKey,
                                                operator: '',
                                                value: ''
                                            };

                                            // ✅ AUTO SET for tap
                                            if (metricInfo?.operation_type === "tap") {
                                                resetFields = {
                                                    metric: selectedMetricKey,
                                                    operator: "tap",
                                                    value: 1
                                                };
                                            }

                                            upsertCondition(c.id, resetFields);
                                        }}
                                    >
                                        {metricOptions.map((m) => {
                                            const isMetricUsed = usedModuleMetricCombinations.has(`${c.module}-${m.key}`) && c.metric !== m.key;
                                            return (<MenuItem key={m.key} value={m.key} disabled={isMetricUsed}>
                                                {m.label}
                                            </MenuItem>);
                                        })}
                                    </Select>
                                </FormControl>
                            </Grid>
                            {(!selectedMetric || selectedMetric.operation_type === "count") && (
                                <>
                                    <Grid size={{ xs: 12, md: 2.5 }}>
                                        <FormControl fullWidth>
                                            <InputLabel>Operator</InputLabel>
                                            <Select
                                                label="Operator"
                                                value={c.operator || ""}
                                                onChange={(e) => upsertCondition(c.id, { operator: e.target.value })}
                                            >
                                                {OPERATORS.map((op) => {
                                                    const combinationKey = `${c.module}-${c.metric}-${op.key}`;
                                                    const isUsed = usedCombinations.has(combinationKey) && c.operator !== op.key;
                                                    return (
                                                        <MenuItem key={op.key} value={op.key} disabled={isUsed}>
                                                            {op?.label}
                                                        </MenuItem>
                                                    );
                                                })}
                                            </Select>
                                        </FormControl>
                                    </Grid>

                                    <Grid size={{ xs: 12, md: 2 }}>
                                        <ValueInput condition={c} upsertCondition={upsertCondition} />
                                    </Grid>
                                </>
                            )}

                            {selectedMetric?.operation_type === "challenge" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <ChallengeSelector onChange={(value) => {
                                        upsertCondition(c.id, { value: value || "" });
                                    }} defaultChallenge={c?.challenge as ChallengeType} excludeId={generalDetails?.id} />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "course" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <CourseSelector onChange={(value) => upsertCondition(c.id, { value: value || "" })} defaultCourse={c?.course as CourseDataType} excludeId={generalDetails?.id} />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "level" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <LevelSelector onChange={(value) => upsertCondition(c.id, { value: value || "" })} defaultLevel={c?.level as SystemSettingDataType} excludeId={generalDetails?.id} />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "hash_tag" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <SimpleTagInput
                                        label="Hash Tags"
                                        value={`${c?.value || ""}`?.trim().split(",")?.filter((v) => !!v) ?? []}
                                        onChange={(newTags) => {
                                            upsertCondition(c.id, { value: newTags.join(",") })
                                        }}
                                        helperText="Add hash tags"
                                        placeholder="Type and press Enter"
                                    />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "badge" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <BadgeSelector onChange={(value) => upsertCondition(c.id, { value: value || "" })} defaultBadge={c?.badge as SystemSettingDataType} excludeId={generalDetails?.id} />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "sub_title" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <SubtitleSelector onChange={(value) => upsertCondition(c.id, { value: value || "" })} defaultSubtitle={c?.sub_title as SystemSettingDataType} excludeId={generalDetails?.id} />
                                </Grid>
                            }
                            {selectedMetric?.operation_type === "tap" && (
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <TextField
                                        label="Tap xp"
                                        value={"1"}
                                        disabled
                                        fullWidth
                                    />
                                </Grid>
                            )}
                            {/* {selectedMetric?.operation_type === "tap" &&
                                <Grid size={{ xs: 12, md: 4.5 }}>
                                    <FormControl fullWidth>
                                        <InputLabel>Operator</InputLabel>
                                        <Select
                                            label="Operator"
                                            value={"tap"}
                                            onChange={(e) => upsertCondition(c.id, { operator: e.target.value })}
                                        >
                                            <MenuItem value={"tap"} >
                                                Tap
                                            </MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                            } */}
                            {/* <XpSelector onChange={(value) => upsertCondition(c.id, { value: value || "" })} defaultXp={c?.xp_nfc_tap as SystemSettingDataType} /> */}
                            <Grid size={{ xs: 12, md: 1 }}>
                                <Stack direction="row" justifyContent="flex-end">
                                    <Tooltip title="Delete condition">
                                        <IconButton color="error" onClick={() => deleteCondition(c.id)}>
                                            <Delete color="error" />
                                        </IconButton>
                                    </Tooltip>
                                </Stack>
                            </Grid>
                        </Grid>
                        {c.error && (
                            <Grid size={{ xs: 12, md: 1 }} sx={{ mt: 1 }}>
                                <Typography variant="body1" color="error">
                                    {c.error}
                                </Typography>
                            </Grid>
                        )}
                    </Paper>
                );
            })}

        </Stack>
    )
}

export default Conditions;
