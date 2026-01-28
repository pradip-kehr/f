import { getPasswordStrengthColor, getPasswordStrengthText, passwordStrength } from '@/util'
import { alpha, Box, Typography } from '@mui/material'

type Props = {
    password: string
}

const PasswordStrength = ({ password }: Props) => {
    return (
        <Box sx={{ mt: 1 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                    sx={{
                        flex: 1,
                        height: 4,
                        backgroundColor: alpha(
                            getPasswordStrengthColor(passwordStrength(password)),
                            0.2,
                        ),
                        borderRadius: 2,
                        overflow: "hidden",
                    }}
                >
                    <Box
                        sx={{
                            width: `${(passwordStrength(password) / 5) * 100}%`,
                            height: "100%",
                            backgroundColor: getPasswordStrengthColor(passwordStrength(password)),
                            transition: "all 0.3s ease",
                        }}
                    />
                </Box>
                <Typography
                    variant="caption"
                    sx={{
                        color: getPasswordStrengthColor(passwordStrength(password)),
                        fontWeight: 500,
                        minWidth: 60,
                    }}
                >
                    {getPasswordStrengthText(passwordStrength(password))}
                </Typography>
            </Box>
        </Box>
    )
}

export default PasswordStrength