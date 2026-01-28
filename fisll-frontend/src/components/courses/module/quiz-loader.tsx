import { Box, Skeleton, Stack } from "@mui/material";

export default function QuestionRowSkeleton() {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        p: 2,
        mb: 2,
        borderRadius: 2,
        boxShadow: "0px 2px 10px rgba(0,0,0,0.06)",
        bgcolor: "background.paper",
      }}
    >
      {/* Left Side: Number + Question */}
      <Stack direction="row" alignItems="center" spacing={2}>
        <Skeleton variant="text" width={20} height={20} />
        <Skeleton variant="text" width={120} height={20} />
      </Stack>

      {/* Right Side: Actions */}
      <Stack direction="row" alignItems="center" spacing={2}>
        <Skeleton variant="rounded" width={40} height={20} /> {/* Toggle */}
        <Skeleton variant="circular" width={24} height={24} /> {/* Delete */}
        <Skeleton variant="rounded" width={60} height={28} /> {/* Status chip */}
        <Skeleton variant="circular" width={20} height={20} /> {/* Dropdown */}
      </Stack>
    </Box>
  );
}
