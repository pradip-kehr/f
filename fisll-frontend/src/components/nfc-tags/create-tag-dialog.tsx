import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    Switch,
    TextField,
    MenuItem,
    Typography,
    Tooltip,
    Divider,
} from "@mui/material"
import { NfcTag, TagType, TARGET_TYPE } from "./types"
import CourseSelector from "../courses/CourseSelector"
import ReelSelector from "../reel/ReelSelector"
import ChallengeSelector from "../challenges/ChallengeSelector"
import { ChallengeType } from "@/services/challenges/type"
import { CourseDataType } from "@/services/course/types"

import ContentCopyIcon from "@mui/icons-material/ContentCopy"
import UserSelector from "../user/UserSelector"
import { UserDataType } from "@/services/user/types"
import BadgeSelector from "../badges/BadgeSelector"
import { SystemSettingDataType } from "@/services/system-settings/type"
import XpSelector from "../xp/XpSelector"
import SubtitleSelector from "../sub-title/SubtitleSelector"

const schema: yup.AnyObjectSchema = yup.object().shape({
    token: yup.string().required("Token is required"),
    type: yup.string().oneOf([TARGET_TYPE.REEL, TARGET_TYPE.GAME, TARGET_TYPE.CHALLENGE, TARGET_TYPE.PROFILE, TARGET_TYPE.BADGE, TARGET_TYPE.XP, TARGET_TYPE.SUBTITLE]).required(),
    targetId: yup.string().required("Target is required"),
    targetName: yup.string().required("Target Name is required"),
    isActive: yup.boolean().required(),
})

interface FormValues extends yup.InferType<typeof schema> {
    token?: string | undefined;
    targetId: string;
    targetName?: string | undefined;
    isActive?: boolean;
    type: TagType;
}

export default function TagDialog({
    open,
    onClose,
    onSave,
    initial,
}: {
    open: boolean
    onClose: () => void
    onSave: (payload: Partial<NfcTag>) => Promise<void>
    initial: NfcTag | null
}) {
    const {
        control,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: yupResolver(schema),
        defaultValues: {
            token: "",
            type: "reel",
            targetId: "",
            targetName: "",
            isActive: true,
        },
    })

    const type = watch("type")
    const token = watch("token")

    useEffect(() => {
        if (initial) {
            let target_name;
            if (initial.target_type === TARGET_TYPE.REEL) {
                target_name = initial?.reel?.name;
            }

            if (initial.target_type === TARGET_TYPE.GAME) {
                target_name = initial?.course?.title;
            }

            if (initial.target_type === TARGET_TYPE.CHALLENGE) {
                target_name = initial?.challenge?.title;
            }

            if (initial.target_type === TARGET_TYPE.PROFILE) {
                target_name = initial.profile ? `${initial.profile.first_name} ${initial.profile.last_name}` : "";
            }

            if (initial.target_type === TARGET_TYPE.BADGE) {
                target_name = initial?.badge?.title;
            }

            if (initial.target_type === TARGET_TYPE.XP) {
                target_name = initial?.xp?.name;
            }

            if (initial.target_type === TARGET_TYPE.SUBTITLE) {
                target_name = initial?.subtitle?.title;
            }

            reset({
                token: initial.token ?? "",
                type: initial.target_type,
                targetId: initial.target_id,
                targetName: target_name,
                isActive: initial.is_active || true,
            })
        } else {
            reset({
                token: "",
                type: "reel",
                targetId: "",
                targetName: "",
                isActive: true,
            })
        }
    }, [initial, open])

    const handleSave = async (data: FormValues) => {
        console.log(data, "DATA in handleSave");
        await onSave({
            token: data.token || undefined,
            type: data.type as TagType,
            target_id: data.targetId,
            target_name: data.targetName,
            is_active: data.isActive,
        })
    }

    const handleClose = () => {
        reset();
        onClose?.();
    }

    const previewUrl = `${window.location.origin}/nfc_tags?token=${token || "GENERATE_TOKEN"}`

    return (
        <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm" aria-labelledby="tag-dialog-title">
            <DialogTitle id="tag-dialog-title">{initial ? "Edit Smart Link" : "Create Smart Link"}</DialogTitle>
            <DialogContent>
                <Stack id="tag-form" component="form" onSubmit={handleSubmit(handleSave)} spacing={2} mt={1}>
                    <Controller
                        name="token"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Token (slug) *"
                                error={!!errors.token}
                                helperText={errors.token?.message}
                                disabled={!!initial}
                                required={!initial}
                            />
                        )}
                    />
                    <Controller
                        name="type"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                select
                                label="Target Type"
                                onChange={(e) => {
                                    field.onChange(e.target.value as TagType)
                                    setValue("targetId", "")
                                    setValue("targetName", "")
                                }}
                            >
                                {
                                    Object.entries(TARGET_TYPE).map(([key, value]) => (
                                        <MenuItem key={key} value={value}>
                                            {value}
                                        </MenuItem>
                                    ))
                                }
                            </TextField>
                        )}
                    />
                    {(() => {
                        const selectorMapping: { [key in TagType]?: React.ReactNode } = {
                            [TARGET_TYPE.REEL]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => {
                                        return (
                                            <ReelSelector
                                                value={field.value ? { id: field.value, name: watch("targetName") || "" } : null}
                                                onChange={(newValue) => {
                                                    setValue("targetId", newValue?.id ?? "", { shouldValidate: true })
                                                    setValue("targetName", newValue?.name ?? "")
                                                }}
                                            />
                                        )
                                    }}
                                />
                            ),
                            [TARGET_TYPE.GAME]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <CourseSelector
                                            defaultCourse={field.value ? { id: field.value, title: watch("targetName") || "" } as CourseDataType : undefined}
                                            onChange={(id, game) => {
                                                setValue("targetId", id, { shouldValidate: true })
                                                setValue("targetName", game?.title ?? "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                            [TARGET_TYPE.CHALLENGE]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <ChallengeSelector
                                            defaultChallenge={field.value ? { id: field.value, title: watch("targetName") || "" } as ChallengeType : undefined}
                                            onChange={(id, challenge) => {
                                                setValue("targetId", id, { shouldValidate: true })
                                                setValue("targetName", challenge?.title ?? "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                            [TARGET_TYPE.PROFILE]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <UserSelector
                                            defaultUser={field.value ? { id: field.value, profile_url: initial?.profile?.profile_url, first_name: watch("targetName")?.split(' ')[0] || '', last_name: watch("targetName")?.split(' ').slice(1).join(' ') || '' } as UserDataType : undefined}
                                            onChange={(id, user) => {
                                                setValue("targetId", id, { shouldValidate: true })
                                                setValue("targetName", user ? `${user?.first_name} ${user?.last_name}` : "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                            [TARGET_TYPE.BADGE]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <BadgeSelector
                                            defaultBadge={field.value ? { id: field.value, title: watch("targetName") || "" } as SystemSettingDataType : undefined}
                                            onChange={(value, badge) => {
                                                setValue("targetId", value, { shouldValidate: true })
                                                setValue("targetName", badge?.title ?? "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                            [TARGET_TYPE.XP]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <XpSelector
                                            defaultXp={field.value ? { id: field.value, name: watch("targetName") || "" } as SystemSettingDataType : undefined}
                                            onChange={(value, xp) => {
                                                setValue("targetId", value, { shouldValidate: true })
                                                setValue("targetName", xp?.name ?? "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                            [TARGET_TYPE.SUBTITLE]: (
                                <Controller
                                    name="targetId"
                                    control={control}
                                    render={({ field }) => (
                                        <SubtitleSelector
                                            defaultSubtitle={field.value ? { id: field.value, title: watch("targetName") || "" } as SystemSettingDataType : undefined}
                                            onChange={(value, subTitle) => {
                                                setValue("targetId", value, { shouldValidate: true })
                                                setValue("targetName", subTitle?.title ?? "")
                                            }}
                                        />
                                    )}
                                />
                            ),
                        }

                        return selectorMapping[type] ?? (
                            <Controller
                                name="targetId"
                                control={control}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        label="Target ID"
                                        required
                                        error={!!errors.targetId}
                                        helperText={errors.targetId?.message ?? "ID of the target (e.g. challenge id or profile id)."}
                                    />
                                )}
                            />
                        )
                    })()}
                    <Controller
                        name="targetName"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Target Name"
                                error={!!errors.targetName}
                                helperText={errors.targetName?.message ?? "Friendly name to show in UI."}
                            />
                        )}
                    />
                    <Stack direction="row" spacing={2} alignItems="center">
                        <Typography>Active</Typography>
                        <Controller
                            name="isActive"
                            control={control}
                            render={({ field }) => <Switch {...field} checked={field.value} />}
                        />
                        <Box flexGrow={1} />
                        <Tooltip title="Preview URL">
                            <Typography variant="body2">{previewUrl}</Typography>
                        </Tooltip>
                        <Tooltip title="Copy URL">
                            <IconButton onClick={() => navigator.clipboard.writeText(previewUrl)} aria-label="copy-url">
                                <ContentCopyIcon />
                            </IconButton>
                        </Tooltip>
                    </Stack>

                    <Divider />
                    <Typography variant="caption" color="text.secondary">
                        Programming instructions: write the above HTTPS URL to the NFC tag as an NDEF URI record (e.g.
                        using an NFC app).
                    </Typography>
                </Stack>
            </DialogContent>

            <DialogActions>
                <Button onClick={handleClose}>Cancel</Button>
                <Button variant="contained" type="submit" form="tag-form">
                    {initial ? "Update" : "Create"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
