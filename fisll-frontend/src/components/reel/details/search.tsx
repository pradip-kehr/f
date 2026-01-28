import { Box, Grid, TextField } from '@mui/material'
import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react'
import SearchIcon from "@mui/icons-material/Search"
type Props = {
    setSearch: Dispatch<SetStateAction<string>>
}

const Search = ({ setSearch }: Props) => {
    const [searchQuery, setSearchQuery] = useState('')
    const debounceRef = useRef<NodeJS.Timeout | null>(null)
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            setSearch(searchQuery)
        }, 400)

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [searchQuery])
    return (
        <Box sx={{ pb: 3 }}>
            <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, md: 12 }}>
                    <TextField
                        fullWidth
                        size="small"
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        InputProps={{
                            startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />,
                        }}
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                borderRadius: 2,
                            },
                        }}
                    />
                </Grid>
            </Grid>
        </Box>
    )
}

export default Search