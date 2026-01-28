import { useUserAchievementsList } from "@/services/user";
import { UserDataType } from "@/services/user/types";
import { Card, CardContent, Grid, Skeleton, Typography } from "@mui/material";
import Stars from '@mui/icons-material/Stars';

interface UserBadgesProps {
  user?: UserDataType;
}

const UserSubTitles = ({ user }: UserBadgesProps) => {
  const { data: badgesData, isLoading } = useUserAchievementsList({
    id: user?.id,
    enabled: !!user?.id,
    type: "subtitles"
  });

  if (isLoading || !user) {
    return (
      <Grid container spacing={3}>
        {Array.from(new Array(6)).map((_, index) => (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }} key={index}>
            <Card>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 2 }}>
                <Skeleton variant="circular" width={56} height={56} />
                <Skeleton variant="text" width="80%" height={24} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  if (!badgesData?.data || badgesData.data.length === 0) {
    return (
      <Typography variant="body1" sx={{ textAlign: 'center', mt: 4 }}>
        This user has not earned any sub titles yet.
      </Typography>
    );
  }

  return (
    <Grid container spacing={3}>
      {badgesData.data.map((badge) => (
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }} key={badge.id}>
          <Card>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 2, textAlign: 'center' }}>
              <Stars sx={{ fontSize: 56, color: 'secondary.main', mb: 1 }} />
              <Typography variant="subtitle1" component="div" sx={{ fontWeight: 'medium' }}>{badge.title}</Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default UserSubTitles;