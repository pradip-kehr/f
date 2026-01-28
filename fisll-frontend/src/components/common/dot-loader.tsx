import { Box, keyframes } from "@mui/material";

// Define the bounce animation for dots
const bounce = keyframes`
  0%, 80%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-8px);
  }
`;
type Props = {
    size?: number;
    color?: string;
};
const DotUpDownLoader = ({ size = 3, color = "primary.main" }: Props) => {
    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                pb: 2,
            }}
        >
            {[...Array(size)].map((_, i) => (
                <Box
                    key={i}
                    sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: color,
                        animation: `${bounce} 1.4s ease-in-out infinite`,
                        animationDelay: `${i * 0.2}s`,
                    }}
                />
            ))}
        </Box>
    );
};

export default DotUpDownLoader;

