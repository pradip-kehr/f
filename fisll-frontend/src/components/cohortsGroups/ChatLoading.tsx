import { Box, Skeleton } from "@mui/material";
export function ChatLoading() {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        padding: 2,
      }}
    >
      {/* Incoming message bubble */}
      <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
        <Skeleton
          variant="circular"
          width={40}
          height={40}
          sx={{ flexShrink: 0 }}
        />
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Skeleton variant="rounded" width={180} height={18} />
          <Skeleton variant="rounded" width={130} height={18} />
        </Box>
      </Box>

      {/* Outgoing message bubble */}
      <Box
        sx={{
          display: "flex",
          gap: 1,
          justifyContent: "flex-end",
          alignItems: "flex-start",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Skeleton variant="rounded" width={160} height={18} />
          <Skeleton variant="rounded" width={100} height={18} />
        </Box>
        <Skeleton
          variant="circular"
          width={40}
          height={40}
          sx={{ flexShrink: 0 }}
        />
      </Box>

      {/* Another incoming bubble */}
      <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
        <Skeleton
          variant="circular"
          width={40}
          height={40}
          sx={{ flexShrink: 0 }}
        />
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Skeleton variant="rounded" width={220} height={18} />
          <Skeleton variant="rounded" width={150} height={18} />
        </Box>
      </Box>
    </Box>
  );
}
