import {
  Card,
  CardContent,
  Skeleton,
  Box,
  Chip,
  Stack,
} from "@mui/material";

export default function ListSkeleton() {
  return (
    <Card
      sx={{
        maxWidth: 400,
        borderRadius: 2,
        boxShadow: 2,
        p: 2,
      }}
    >
      <CardContent>
        {/* Header */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          mb={2}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Skeleton variant="circular" width={40} height={40} />
            <Skeleton variant="text" width={120} height={24} />
          </Stack>
          <Chip
            label=""
            sx={{
              width: 70,
              height: 28,
            }}
          />
        </Stack>

        <Skeleton variant="text" width={180} height={20} sx={{ mb: 2 }} />

        <Box mb={2}>
          <Skeleton variant="rectangular" width="100%" height={45} sx={{ mb: 1, borderRadius: 1 }} />
          <Skeleton variant="rectangular" width="100%" height={45} sx={{ borderRadius: 1 }} />
        </Box>

        <Skeleton variant="text" width={100} height={20} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="100%" height={18} />
        <Skeleton variant="text" width="80%" height={18} />
      </CardContent>
    </Card>
  );
}
