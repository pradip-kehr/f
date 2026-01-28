import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    IconButton,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Grid,
    Box,    
} from "@mui/material"
import { useEffect} from "react"
import { Controller, useForm } from "react-hook-form"
import { useAddNotificationRules } from "@/services/notifications";
import { notificationTypes, operatorValue, notificationFrequency, notificationConditionsOperator } from "./NotificationsExports";
import Close from "@mui/icons-material/Close"

type FormData = {
    pk?: string
    sk?: string
    name: string
    type: string
    title: string
    message: string
    active: boolean
    frequency: string
    conditions: { operator: string, value: string }
}
const DEFAULT_FORM_DATA: FormData = {
    name: "",
    type: "general",
    title: "",
    message: "",
    active: true,
    frequency: "daily",
    conditions: { operator: "", value: "" },
}

interface DeleteConfirmationModalProps {
    open: boolean
    onClose: () => void
    rule?: any
}

const EditNotificationRuleModal = ({
    open,
    onClose,
    rule,
}: DeleteConfirmationModalProps) => {
    const { mutate: createCourse, isPending: createCourseLoader } = useAddNotificationRules({
        onSuccess: () => {
            onClose();
            reset(DEFAULT_FORM_DATA);
        }
    });
    const {
        reset,
        control,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, },
    } = useForm<FormData>({
        defaultValues: DEFAULT_FORM_DATA,
    });

    console.log(rule, "RULE ==>");

    useEffect(() => {
        if (rule) {
            console.log(rule, "RULE in USE EFFECT");
            setValue("pk", rule?.pk)
            setValue("sk", rule?.sk)
            setValue("name", rule?.name)
            setValue("type", rule?.type)
            setValue("title", rule?.title)
            setValue("message", rule?.message)
            setValue("active", rule?.active)
            setValue("frequency", rule?.frequency)
            setValue("conditions", rule?.conditions)            
        }
    }, [JSON.stringify(rule)])

    const submitData = (data: FormData) => {                           
        createCourse(data)
    }
    return (
        <Dialog
            open={open}
            maxWidth="md"
            fullWidth
        >
            <form onSubmit={handleSubmit(submitData)}>
                <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        Add Notification Rule
                    </Typography>
                    <IconButton onClick={onClose} size="small">
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Grid container spacing={3} sx={{ my: 2 }}>
                        <Grid size={{ xs: 12, md: ['general', 'not_course_started'].includes(watch('type')) ? 12 : 6 }}>
                            <Controller
                                name="type"
                                control={control}
                                rules={{
                                    required: "Type is required",
                                }}
                                render={({ field }) => (
                                    <FormControl fullWidth>
                                        <InputLabel>Type</InputLabel>
                                        <Select
                                            {...field}
                                            label="Type"
                                            error={!!errors.type}
                                        >
                                            {
                                                notificationTypes.map((type, index) => (
                                                    <MenuItem key={index} value={type?.value}>
                                                        {type?.label || ""}
                                                    </MenuItem>
                                                ))}
                                        </Select>
                                        <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.type?.message}</Typography>
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        {!['general','not_course_started'].includes(watch('type')) && <Grid size={{ xs: 12, md: 6 }}>
                            <Grid container spacing={3}>
                                <Grid size={{ xs: 12, md: 6 }}>
                                    <Controller
                                        name="conditions.operator"
                                        control={control}
                                        rules={{
                                            required: "Operator is required",
                                        }}
                                        render={({ field }) => (
                                            <FormControl fullWidth>
                                                <InputLabel>Operator</InputLabel>
                                                <Select
                                                    fullWidth
                                                    label="Operator"
                                                    error={!!errors.conditions?.operator}
                                                    {...field}
                                                >
                                                    {
                                                        notificationConditionsOperator.map((operater, index) => (
                                                            <MenuItem key={index} value={operater?.value}>
                                                                {operater?.label || ""}
                                                            </MenuItem>
                                                        ))
                                                    }
                                                </Select>
                                            </FormControl>
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, md: 6 }}>                                
                                    <Controller
                                        name="conditions.value"
                                        control={control}
                                        rules={{
                                            required: "Value is required",
                                        }}
                                        render={({ field }) => (
                                            <>
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    label={operatorValue[watch('type')]}
                                                    error={!!errors.conditions?.value}
                                                    helperText={errors.conditions?.value?.message}
                                                />
                                            </>
                                        )}
                                    />                                    
                                </Grid> 
                               
                            </Grid>
                        </Grid>
                        }
                        <Grid size={{ xs: 12 }}>
                            <Controller
                                name="name"
                                control={control}
                                rules={{
                                    required: "Name is required",
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        label="Name"
                                        error={!!errors.name}
                                        helperText={errors.name?.message}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 12 }}>
                            <Controller
                                name="title"
                                control={control}
                                rules={{
                                    required: "Title is required",
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth                                    
                                        label="Notification Title"
                                        error={!!errors.title}
                                        helperText={errors.title?.message}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 12 }}>
                            <Controller
                                name="message"
                                control={control}
                                rules={{
                                    required: "Message is required",
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        multiline
                                        rows={4}
                                        label="Notification Message"
                                        error={!!errors.message}
                                        helperText={errors.message?.message}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 6 }}>
                            <Controller
                                name="frequency"
                                control={control}
                                rules={{
                                    required: "Frequency is required",
                                }}
                                render={({ field }) => (
                                    <FormControl fullWidth>
                                        <InputLabel>Frequency</InputLabel>
                                        <Select
                                            {...field}
                                            label="Frequency"
                                            error={!!errors.frequency}
                                        >
                                            {
                                                notificationFrequency.map((type, index) => (
                                                    <MenuItem key={index} value={type?.value}>
                                                        {type?.label || ""}
                                                    </MenuItem>
                                                ))}
                                        </Select>
                                        <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.frequency?.message}</Typography>
                                    </FormControl>
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 12 }}>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-start" }}>
                                <Typography sx={{ minWidth: 70, mr: 2 }}>Active</Typography>
                                <Box
                                    onClick={() => setValue("active", !watch("active"))}
                                    sx={{
                                        width: 60,
                                        height: 32,
                                        borderRadius: 16,
                                        backgroundColor: watch("active") ? "#10b981" : "#e5e7eb",
                                        position: "relative",
                                        transition: "all 0.3s ease",
                                        cursor: "pointer",
                                        flexShrink: 0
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
                                            left: watch("active") ? 30 : 2,
                                            transition: "all 0.3s ease",
                                            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                        }}
                                    />
                                </Box>
                            </Box>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={onClose} variant="outlined">Cancel</Button>
                    <Button type="submit" loading={createCourseLoader} variant="contained">Save</Button>
                </DialogActions>
            </form>
        </Dialog>
    )
}
export default EditNotificationRuleModal
