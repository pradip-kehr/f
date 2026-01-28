import { Box, Button, Typography } from '@mui/material'

interface IProps {
    onClick: () => void;
    isLoading: boolean
}

const LoadMore = ({ onClick, isLoading }: IProps) => {
    return (
        <Box display={'flex'} justifyContent={'end'}>
            <Button type="button" color="primary" variant="contained" onClick={onClick} loading={isLoading}>
                <Typography variant="body1">Load More</Typography>
            </Button>
        </Box>
    )
}

export default LoadMore