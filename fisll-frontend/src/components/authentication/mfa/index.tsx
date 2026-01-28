import { useEffect, useState } from "react"
import {
    Box,
    Button,
    Typography,
    Alert,
    CircularProgress,
} from "@mui/material"
import OTPInput from "react-otp-input"
import { useNavigate } from "react-router"
import { confirmSignIn } from "@aws-amplify/auth"
import { LOGIN_STEPS } from "@/util/constant"
import { handleAmplifyError } from "@/util"

type Props = {
    email: string;
    setStep: React.Dispatch<React.SetStateAction<string>>
}

export function MFA({ email, setStep }: Props) {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [error,] = useState<string | null>(null);
    const [otp, setOtp] = useState("");

    useEffect(() => {
        if (otp?.length >= 6) {
            onSubmit();
        }
    }, [otp])

    const onSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
        e?.preventDefault();
        setIsLoading(true);
        try {
            const response = await confirmSignIn({
                challengeResponse: otp,
            });

            setIsLoading(false);
            console.log(response, "Form data submitted");
            if (!response?.isSignedIn) {
                handleAmplifyError({ name: "CodeMismatchException" });
            }
            if (response?.isSignedIn) {
                navigate("/");
            }
        } catch (e: unknown | { name: string, message?: string}) {
            setIsLoading(false);
            handleAmplifyError(e as { name: string, message?: string});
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
            <Box sx={{ p: 4, borderRadius: 2 }}>
                <Box sx={{ textAlign: "center", mb: 3 }}>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: "bold", mb: 1 }}>
                        MFA Verification
                    </Typography>
                </Box>

                {error && (
                    <Alert severity="error" sx={{ mb: 3 }}>
                        {error}
                    </Alert>
                )}

                <Box component="form" onSubmit={onSubmit} sx={{ mt: 2, textAlign: "center" }}>
                    <Box sx={{ display: "flex" }}>
                        <Typography variant="body2" sx={{ mb: 2 }}>
                            We&rsquo;ve sent a verification OTP to your email address:
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2, color: "primary.main" }}>
                            &nbsp;{email || ""}
                        </Typography>
                    </Box>
                    <Box sx={{ my: 2, display: "flex", justifyContent: 'center' }}>
                        <OTPInput
                            value={otp}
                            onChange={setOtp}
                            numInputs={6}
                            renderSeparator={<span style={{ margin: "0 8px", fontSize: "20px" }}>-</span>}
                            shouldAutoFocus
                            renderInput={(props) =>
                                <input {...props}
                                    style={{
                                        width: "56px",
                                        height: "56px",
                                        fontSize: "18px",
                                        textAlign: "center",
                                        border: "1px solid #ccc",
                                        borderRadius: "4px",
                                        outline: "none",

                                    }}
                                    onFocus={(e) =>
                                    (e.target.style.boxShadow =
                                        "0 0 0 2px rgba(25, 118, 210, 0.5)")
                                    }
                                    onBlur={(e) => (e.target.style.boxShadow = "none")}

                                />
                            }

                        />
                    </Box>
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
                                Verifying...
                            </Box>
                        ) : (
                            "Verify"
                        )}
                    </Button>
                    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", mb: 3 }}>

                        <Typography component={"p"} onClick={() => setStep(LOGIN_STEPS.SIGN_IN)} variant="body2" color="info" sx={{ cursor: "pointer", fontSize: "0.8rem", lineHeight: "1.4", fontWeight: "400" }}>
                            Back to sign in
                        </Typography>
                    </Box>
                </Box>
            </Box>
        </Box>
    )
}
