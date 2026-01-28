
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
    Divider,
    Grid,
} from "@mui/material"
import { toast } from "react-toastify"
import { Link, useNavigate } from "react-router"
import { signIn, signInWithRedirect } from "@aws-amplify/auth"
import { AuthProvider } from "@aws-amplify/auth/dist/esm/types/inputs"
import { ChangePasswordForm } from "../change-password"
import { MFA } from "../mfa"
import { LOGIN_STEPS } from "@/util/constant"

import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockIcon from '@mui/icons-material/Lock';
import EmailIcon from '@mui/icons-material/Email';
import AppleIcon from '@mui/icons-material/Apple';

type FormData = {
    email: string
    password: string
    rememberMe: boolean
}

export function LoginForm() {
    const navigate = useNavigate();
    const [error,] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [step, setStep] = useState(LOGIN_STEPS.SIGN_IN);
    const {
        control,
        handleSubmit,
        formState: { errors, },
        getValues
    } = useForm<FormData>({
        defaultValues: {
            email: "",
            password: "",
            rememberMe: false,
        },
    })

    const signInWithFederatedProvider = async (provider: AuthProvider) => {
        try {
            await signInWithRedirect({ provider });
        } catch (error) {
            console.error('Federated sign-in error:', JSON.stringify(error, null, 2));
            toast.error("There some problem while signin. please try again")
        }
    };

    const onSubmit = async (data: FormData) => {
        setIsLoading(true);
        try {
            const response = await signIn({
                username: data.email, password: data.password, options: {
                    authFlowType: "CUSTOM_WITH_SRP",
                    clientMetadata: {
                        clientType: "web",
                    }
                },
            });
            setIsLoading(false);
            if (response?.nextStep?.signInStep === LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED) {
                setStep(LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED);
            }
            if (response?.nextStep?.signInStep === LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE) {
                setStep(LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE);
            }

            if (response?.isSignedIn) {
                navigate("/");
            }
        } catch (error) {
            console.error(error);
            setIsLoading(false);
            toast.error("Email or password is invalid");
        }
    }

    if (step === LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED) {
        return (
            <ChangePasswordForm title="Change Password" email={getValues("email")} firstTimeLogin={true} />
        )
    }

    if (step === LOGIN_STEPS.CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE) {
        return (
            <MFA email={getValues("email")} setStep={setStep} />
        )
    }

    if (step === LOGIN_STEPS.MFA) {
        return <MFA email={getValues("email")} setStep={setStep} />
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
                        <Typography
                            variant="h2"
                            sx={{
                                fontSize: "2rem",
                                fontWeight: 600,
                                mb: 4,
                                color: "#1f2937",
                                textAlign: "center",
                            }}
                        >
                            Sign In
                        </Typography>

                        {error && (
                            <Alert severity="error" sx={{ mb: 3 }}>
                                {error}
                            </Alert>
                        )}

                        <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 2 }}>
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
                                        disabled={isLoading}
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
                            <Controller
                                name="password"
                                control={control}
                                rules={{
                                    required: "Password is required",
                                    minLength: {
                                        value: 6,
                                        message: "Password must be at least 6 characters",
                                    },
                                }}
                                render={({ field }) => (
                                    <TextField
                                        {...field}
                                        fullWidth
                                        type={showPassword ? "text" : "password"}
                                        label="Password"
                                        placeholder="Password"
                                        error={!!errors.password}
                                        helperText={errors.password?.message}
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


                            <Box sx={{ display: "flex", justifyContent: "right", alignItems: "center", mb: 3 }}>
                                <Link to="/forgot-password">
                                    Forgot the password?
                                </Link>
                            </Box>

                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                size="large"
                                loading={isLoading}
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
                                        Signing in...
                                    </Box>
                                ) : (
                                    "Sign In"
                                )}
                            </Button>
                            <Divider sx={{ mb: 3 }}>
                                <Typography variant="body2" sx={{ color: "#9ca3af", px: 2 }}>
                                    or continue with
                                </Typography>
                            </Divider>
                            {/* Social Login Buttons */}
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                <Grid size={{ xs: 6 }}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        onClick={() => signInWithFederatedProvider("Google")}
                                        sx={{
                                            py: 1.5,
                                            borderColor: "#e5e7eb",
                                            color: "#374151",
                                            backgroundColor: "#ffffff",
                                            borderRadius: 2,
                                            textTransform: "none",
                                            fontWeight: 500,
                                            "&:hover": {
                                                borderColor: "#d1d5db",
                                                backgroundColor: "#f9fafb",
                                            },
                                        }}
                                        startIcon={<GoogleIcon />}
                                    >
                                        Google
                                    </Button>
                                </Grid>
                                <Grid size={{ xs: 6 }}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        onClick={() => signInWithFederatedProvider("Apple")}
                                        sx={{
                                            py: 1.5,
                                            borderColor: "#e5e7eb",
                                            color: "#374151",
                                            backgroundColor: "#ffffff",
                                            borderRadius: 2,
                                            textTransform: "none",
                                            fontWeight: 500,
                                            "&:hover": {
                                                borderColor: "#d1d5db",
                                                backgroundColor: "#f9fafb",
                                            },
                                        }}
                                        startIcon={<AppleIcon />}
                                    >
                                        Apple
                                    </Button>
                                </Grid>
                            </Grid>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    )
}

const GoogleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
        />
        <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
        />
        <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
        />
        <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
        />
    </svg>
)
