import { useState } from "react"
import { useForm, Controller } from "react-hook-form"
import {
    Box,
    Button,
    TextField,
    Typography,
    IconButton,
    InputAdornment,
    Alert,
    CircularProgress,
    Container,
    Paper,
} from "@mui/material"
import { confirmSignIn } from "@aws-amplify/auth"
import { Link, useNavigate } from "react-router"
import { toast } from "react-toastify"

import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockIcon from '@mui/icons-material/Lock';
import EmailIcon from '@mui/icons-material/Email';

type FormData = {
    email: string
    new_password: string
    confirm_password: string
}
type Props = {
    title?: string;
    email?: string;
    firstTimeLogin?: boolean
}
export function ChangePasswordForm({ title, email, firstTimeLogin }: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error,] = useState<string | null>(null);
    const navigate = useNavigate();
    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        defaultValues: {
            email: email,
            new_password: "",
            confirm_password: "",
        },
    })

    const onSubmit = async (data: FormData) => {
        setIsLoading(true);
        try {
            const response = await confirmSignIn({
                challengeResponse: data?.new_password,
            });
            setIsLoading(false);
            console.log(response, "Form data submitted");
            if (response?.isSignedIn) {
                navigate("/");
            }
        } catch (e) {
            console.log(e);
            setIsLoading(false);
            toast.error("Fail to update the password. try again");
        }
    }

    return (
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
                    <Box sx={{ p: 4, borderRadius: 2 }}>
                        <Box sx={{ textAlign: "center", mb: 3 }}>
                            <Typography variant="h4" component="h1" sx={{ fontWeight: "bold", mb: 1 }}>
                                {title}
                            </Typography>
                        </Box>

                        {error && (
                            <Alert severity="error" sx={{ mb: 3 }}>
                                {error}
                            </Alert>
                        )}

                        <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 2, textAlign: "center" }}>
                            {firstTimeLogin && <Typography variant="body2" sx={{ my: 2 }}>
                                It looks like you are logging in for the first time. Please
                                enter a new password to continue.
                            </Typography>}
                            {email && <Controller
                                name="email"
                                control={control}
                                disabled={true}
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
                            />}
                            <Controller
                                name="new_password"
                                control={control}
                                rules={{
                                    required: "New password is required",
                                    minLength: {
                                        value: 8,
                                        message: "New password must be at least 8 characters",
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
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type={showPassword ? "text" : "password"}
                                        label="New Password"
                                        placeholder="New Password"
                                        error={!!errors.new_password}
                                        helperText={errors.new_password?.message}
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
                                                    <InputAdornment position="end">
                                                        <IconButton
                                                            onClick={() => setShowPassword(!showPassword)}
                                                            disabled={isLoading}
                                                            edge="end"
                                                        >
                                                            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                                        </IconButton>
                                                    </InputAdornment>
                                                ),
                                            },
                                        }}
                                    />
                                )}
                            />
                            <Controller
                                name="confirm_password"
                                control={control}
                                rules={{
                                    required: "Confirm password is required",
                                    validate: (value, context) => {
                                        if (value !== context.new_password) {
                                            return "Confirm password does not match new password";
                                        }
                                        return true;
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type={showConfirmPassword ? "text" : "password"}
                                        label="Confirm Password"
                                        placeholder="Confirm Password"
                                        error={!!errors.confirm_password}
                                        helperText={errors.confirm_password?.message}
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
                                                    <InputAdornment position="end">
                                                        <IconButton
                                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                            disabled={isLoading}
                                                            edge="end"
                                                        >
                                                            {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                                        </IconButton>
                                                    </InputAdornment>
                                                ),
                                            },
                                        }}
                                    />
                                )}
                            />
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
                                        <Typography>Changing password...</Typography>
                                    </Box>
                                ) : (
                                    "Change Password"
                                )}
                            </Button>
                            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", mb: 3 }}>

                                <Link to="/sign-in">
                                    Back to sign in
                                </Link>
                            </Box>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    )
}
