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

  export default function LineGraphSkeleton({ theme }: Props) {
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
                  <Skeleton width={200} height={24} />                                
              </Box>
            }
            action={ <Skeleton variant="circular" width={28} height={28} /> }
          />
          <CardContent>
              <Box
                sx={{
                  height: 320,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >                
                <Skeleton variant="rectangular" width="100%" height={320} />
              </Box>
          </CardContent>
        </Card>
      </Grid>
    );
  }
  