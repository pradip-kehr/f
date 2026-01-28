import {
    Grid,
    Card,
    CardHeader,
    CardContent,
    Box,
    Skeleton,
  } from "@mui/material";
  import { alpha } from "@mui/material/styles";
  
  type Props = {
    theme: any;
  };
  
  export default function BarChartSkeleton({ theme }: Props) {
    return (
      <Grid size={{ xs: 12, md: 6 }}>
        <Card
          sx={{
            height: "100%",
            transition: "all 0.3s ease-in-out",
            "&:hover": {
              boxShadow: `0 8px 32px ${alpha(theme.palette.primary.main, 0.1)}`,
            },
          }}
        >
          <CardHeader
            title={
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Skeleton variant="circular" width={24} height={24} />
                <Skeleton width={180} height={24} />
              </Box>
            }
            action={<Skeleton variant="circular" width={28} height={28} />}
          />
  
          <CardContent>
            <Box
              sx={{
                height: 320,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: 1,
                px: 1,
              }}
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton
                  key={idx}
                  variant="rectangular"
                  width={20}
                  height={Math.floor(Math.random() * 200) + 60} // random bar heights
                />
              ))}
            </Box>
          </CardContent>
        </Card>
      </Grid>
    );
  }
  