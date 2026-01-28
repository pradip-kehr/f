
import { useState } from "react"
import { useForm, Controller } from "react-hook-form"
import {
    Box,
    Button,
    TextField,
    Typography,
    InputAdornment,
    CircularProgress,
    IconButton,
    Container,
    Paper,
    Alert,
} from "@mui/material"
import { Link, useNavigate } from "react-router"
import { confirmResetPassword, resetPassword } from 'aws-amplify/auth';
import { toast } from "react-toastify"
import { LOGIN_STEPS } from "@/util/constant"

import CodeIcon from '@mui/icons-material/Code';
import LockIcon from '@mui/icons-material/Lock';
import EmailIcon from '@mui/icons-material/Email';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';


type FormData = {
    email: string;
    newPassword: string;
    confirmationCode: string;
}

const ForgetPassword = () => {
    const [showPasswords, setShowPasswords] = useState(false);
    const [resetPasswordStep, setResetPasswordStep] = useState(false);
    const navigate = useNavigate()
    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting: isLoading },
    } = useForm<FormData>({
        defaultValues: {
            email: "",
            newPassword: "",
            confirmationCode: ""
        },
    })

    const forgetPassword = async (data: FormData) => {
        try {
            const res = await resetPassword({
                username: data?.email
            });
            if (res.nextStep.resetPasswordStep === LOGIN_STEPS?.CONFIRM_RESET_PASSWORD_WITH_CODE) {
                setResetPasswordStep(true)
            } else {
                toast.error("Unexpected response. Please try again.")
            }
        } catch (error: any) {
            const message = mapResetPasswordError(error)
            toast.error(message)
        }
    }

    const resetPasswordHandler = async (data: FormData) => {
        try {
            await confirmResetPassword({
                username: data?.email,
                newPassword: data?.newPassword,
                confirmationCode: data?.confirmationCode,
            })
            toast.success("Password reset successful. You can now Signin.")
            navigate("/sign-in");
        } catch (error: any) {
            const message = mapConfirmResetPasswordError(error)
            toast.error(message)
        }
    }

    return (
        <Container maxWidth="md">
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 3, sm: 4 },
                    maxWidth: 500,
                    mx: "auto",
                    backgroundColor: "transparent",
                }}
            >
                <Box
                    sx={{
                        mx: "auto",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        flexDirection: "column",
                        px: 3,
                        height: "90dvh",
                    }}
                >
                    <Box sx={{ p: 4, borderRadius: 2 }}>
                        <Box sx={{ textAlign: "center", mb: 3 }}>
                            <Typography variant="h4" component="h1" sx={{ fontWeight: "bold", mb: 1 }}>
                                Forget Password
                            </Typography>
                            {resetPasswordStep ?
                                <Alert icon={<CheckCircleOutlineIcon fontSize="inherit" />} severity="success">
                                    Verification code is sent to your email address.
                                </Alert>
                                : <Typography variant="body2">
                                    Enter your email and we'll send you a verification code to reset your password.
                                </Typography>}
                        </Box>

                        <Box component="form" onSubmit={handleSubmit(resetPasswordStep ? resetPasswordHandler : forgetPassword)} sx={{ mt: 2 }}>
                            <Controller
                                name="email"
                                control={control}
                                rules={{
                                    required: "Email is required",
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: "Invalid email address",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type="email"
                                        label="Email"
                                        placeholder="Email"
                                        error={!!errors.email}
                                        helperText={errors.email?.message}
                                        disabled={isLoading || resetPasswordStep}
                                        sx={{ mb: 2 }}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <InputAdornment position="start" sx={{ borderRight: "1px solid", pr: 2 }}>
                                                        <EmailIcon color="action" />
                                                    </InputAdornment>
                                                ),
                                            },
                                        }}
                                    />
                                )}
                            />
                            {resetPasswordStep &&
                                <>
                                    <Controller
                                        name="confirmationCode"
                                        control={control}
                                        rules={{
                                            required: "Verification code is required",
                                        }}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                fullWidth
                                                label="Verification code"
                                                placeholder="Verification code"
                                                error={!!errors?.confirmationCode}
                                                helperText={errors?.confirmationCode?.message}
                                                disabled={isLoading}
                                                sx={{ mb: 2 }}
                                                slotProps={{
                                                    input: {
                                                        startAdornment: (
                                                            <InputAdornment position="start" sx={{ borderRight: "1px solid", pr: 2 }}>
                                                                <CodeIcon color="action" />
                                                            </InputAdornment>
                                                        ),
                                                    },
                                                }}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="newPassword"
                                        control={control}
                                        rules={{
                                            required: "Password is required",
                                            minLength: {
                                                value: 8,
                                                message: "Password must be at least 8 characters long",
                                            },
                                            validate: {
                                                hasUppercase: (value) =>
                                                    /[A-Z]/.test(value) || "Must contain an uppercase letter",
                                                hasLowercase: (value) =>
                                                    /[a-z]/.test(value) || "Must contain a lowercase letter",
                                                hasNumber: (value) =>
                                                    /[0-9]/.test(value) || "Must contain a number",
                                                hasSpecialChar: (value) =>
                                                    /[@$!%*?&#]/.test(value) || "Must contain a special character",
                                            },
                                        }}
                                        render={({ field }) => (
                                            <>
                                                <TextField
                                                    {...field}
                                                    fullWidth
                                                    label="New password"
                                                    type={showPasswords ? "text" : "password"}
                                                    placeholder="New password"
                                                    error={!!errors.newPassword}
                                                    helperText={errors.newPassword?.message}
                                                    disabled={isLoading}
                                                    sx={{ mb: 2 }}
                                                    slotProps={{
                                                        input: {
                                                            startAdornment: (
                                                                <InputAdornment position="start" sx={{ borderRight: "1px solid", pr: 2 }}>
                                                                    <LockIcon color="action" />
                                                                </InputAdornment>
                                                            ),
                                                            endAdornment: (
                                                                <IconButton
                                                                    onClick={() => setShowPasswords((prev) => (!prev))}
                                                                    edge="end"
                                                                >
                                                                    {showPasswords ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                                                </IconButton>
                                                            ),
                                                        },
                                                    }}
                                                />
                                            </>
                                        )}
                                    />
                                </>
                            }

                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                size="large"
                                disabled={isLoading}
                                sx={{
                                    height: 48,
                                    mb: 2,
                                    backgroundColor: "primary.main",
                                    "&:hover": {
                                        backgroundColor: "primary.dark",
                                    },
                                }}
                            >
                                {isLoading ? (
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                        <CircularProgress size={20} color="inherit" />
                                        <Typography>{resetPasswordStep ? "Changing password" : "Sending Reset Code..."}</Typography>
                                    </Box>
                                ) : (
                                    resetPasswordStep ? "Change Password" : "Send Reset Code"
                                )}
                            </Button>
                            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", mb: 3 }}>

                                <Link
                                    to="/sign-in"
                                >
                                    Back to sign in
                                </Link>
                            </Box>
                        </Box>
                    </Box>
                </Box>
            </Paper>
        </Container>
    )
}
export default ForgetPassword;
const mapResetPasswordError = (error: { name: string }): string => {
    if (error?.name === "UserNotFoundException") return "No account found with that email."
    if (error?.name === "LimitExceededException") return "Too many requests. Please try again later."
    if (error?.name === "InvalidParameterException") return "Invalid email address."
    if (error?.name === "TooManyRequestsException") return "You are being rate limited. Please wait."
    if (error?.name === "NotAuthorizedException") return "You cannot reset the password for this user."
    return "Unable to send reset password code. Please try again."
}
const mapConfirmResetPasswordError = (error: { name: string }): string => {
    if (error?.name === "CodeMismatchException") return "Invalid verification code. Please try again."
    if (error?.name === "ExpiredCodeException") return "Verification code expired. Request a new one."
    if (error?.name === "InvalidParameterException") return "Invalid parameters. Please check your input."
    if (error?.name === "UserNotFoundException") return "User not found. Please check the email address."
    if (error?.name === "LimitExceededException") return "Too many attempts. Please wait before trying again."
    if (error?.name === "InvalidPasswordException") return "Password must meet the required complexity."
    return "Failed to reset password. Please try again."
}