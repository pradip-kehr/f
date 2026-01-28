import { Box, CircularProgress, Typography } from "@mui/material"
import { keyframes } from "@mui/system"
import NfcIcon from "@mui/icons-material/Nfc"
import { useEffect, useState } from "react"
import { useParams } from "react-router"
import { useValidateNfcTag } from "@/services/nfcTag"
import CheckCircleIcon from "@mui/icons-material/CheckCircle"
import ErrorIcon from "@mui/icons-material/Error"

// Define the scanning animation using keyframes
const scanAnimation = keyframes`
  0% {
    transform: translateX(-50%) translateY(-45px);
    opacity: 0.3;
  }
  50% {
    transform: translateX(-50%) translateY(45px);
    opacity: 1;
  }
  100% {
    transform: translateX(-50%) translateY(-45px);
    opacity: 0.3;
  }
`

const NfcTagTokenPage = () => {
    const { device_id, token } = useParams<{ device_id: string; token: string }>()
    const [status, setStatus] = useState<"scanning" | "success" | "error">("scanning")
    const [message, setMessage] = useState("Validating Tag...")

    const { mutate: validateNfcTagHandler } = useValidateNfcTag({
        onSuccess: (response) => {
            if (!response.success) {
                setStatus("error")
                setMessage(response.message || "Validation failed.")
                return
            }
            setStatus("success")
            setMessage(response.message || "Validation successful! Redirecting...")
            // Redirect after a short delay to show the success message
            setTimeout(() => {
                window.location.href = response.link
            }, 1500)
        },
        onError: (err) => {
            console.log(err, "ERRORRRRRR")
            setStatus("error")
            setMessage(err.message || "An unexpected error occurred.")
        },
    })

    useEffect(() => {
        if (!device_id || !token) {
            setStatus("error")
            setMessage("Missing device ID or token in URL.")
            return
        }

        validateNfcTagHandler({ device_id, token })
    }, [device_id, token, validateNfcTagHandler])

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "calc(100vh - 64px)", // Adjust 64px based on your header height
                textAlign: "center",
            }}
        >
            <Box sx={{ position: "relative", mb: 4 }}>
                {status === "scanning" && (
                    <>
                        <NfcIcon sx={{ fontSize: 150, color: "primary.main", opacity: 0.4 }} />
                        <Box
                            sx={{
                                position: "absolute",
                                top: "50%",
                                left: "50%",
                                width: "120px",
                                height: "3px",
                                backgroundColor: "primary.light",
                                boxShadow: (theme) =>
                                    `0 0 10px ${theme.palette.primary.light}, 0 0 20px ${theme.palette.primary.light}`,
                                transform: "translateX(-50%)",
                                animation: `${scanAnimation} 2.5s infinite ease-in-out`,
                            }}
                        />
                    </>
                )}
                {status === "success" && <CheckCircleIcon sx={{ fontSize: 150, color: "success.main" }} />}
                {status === "error" && <ErrorIcon sx={{ fontSize: 150, color: "error.main" }} />}
            </Box>
            <Typography
                variant="h5"
                component="h1"
                sx={{ fontWeight: "bold", letterSpacing: "1px", display: "flex", alignItems: "center", gap: 2 }}
            >
                {status === "scanning" && <CircularProgress size={24} />}
                {message}
            </Typography>
            {status === "scanning" && (
                <Typography variant="body1" sx={{ color: "text.secondary", mt: 1 }}>
                    Please wait while we validate your tag.
                </Typography>
            )}
        </Box>
    )
}

export default NfcTagTokenPage
