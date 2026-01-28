import { useEffect, useMemo, useState } from "react"
import { Autocomplete, TextField, Box, Avatar } from "@mui/material"
import { useGetReels } from "@/services/reel"

export interface ReelOption {
    id: string
    name: string
    thumbnail_url?: string
}

interface ReelSelectorProps {
    value: ReelOption | null
    onChange: (value: ReelOption | null) => void
}

const ReelSelector = ({ value, onChange }: ReelSelectorProps) => {
    const [reelSearch, setReelSearch] = useState("")
    const [debouncedReelSearch, setDebouncedReelSearch] = useState("")
    const [isSearching, setIsSearching] = useState(false)

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedReelSearch(reelSearch)
        }, 500)

        return () => {
            clearTimeout(handler)
        }
    }, [reelSearch])

    const { data: reelsData, isFetching: reelsFetching } = useGetReels({
        page: 1,
        pageSize: 20,
        reelType: "all",
        search: debouncedReelSearch,
    })

    const reels = useMemo(() => {
        const searchResults = (reelsData?.data || []).map((reel) => ({
            id: reel.id,
            name: reel.name,
            thumbnail_url: reel.thumbnail,
        }))
        const uniqueReels = new Map(searchResults.map((reel) => [reel.id, reel as ReelOption]))

        if (value && !uniqueReels.has(value.id)) {
            uniqueReels.set(value.id, value)
        }

        return Array.from(uniqueReels.values())
    }, [reelsData, value])

    useEffect(() => {
        if (!reelsFetching) {
            setIsSearching(false)
        }
    }, [reelsFetching])

    return (
        <Autocomplete
            options={reels}
            getOptionLabel={(option) => option.name}
            value={value}
            loading={isSearching}
            autoComplete
            loadingText="Loading..."
            onInputChange={(_event, newInputValue, reason) => {
                if (reason === "reset" && newInputValue !== "") return

                setIsSearching(true)
                setReelSearch(newInputValue)
                if (newInputValue === "") {
                    onChange(null)
                }
            }}
            onChange={(_event, newValue) => {
                onChange(newValue)
            }}
            isOptionEqualToValue={(option, val) => option.id === val.id}
            renderOption={(props, option) => (
                <Box component="li" sx={{ "& > img": { mr: 2, flexShrink: 0 } }} {...props}>
                    {option.thumbnail_url && <Avatar src={option.thumbnail_url} variant="rounded" sx={{ mr: 1.5 }} />}
                    {option.name}
                </Box>
            )}
            renderInput={(params) => (
                <TextField
                    {...params}
                    label="Target"
                    required
                    helperText={isSearching && !value ? "Loading targets..." : "Select the target from the list."}
                    InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                            <>
                                {value?.thumbnail_url && (
                                    <Avatar src={value.thumbnail_url} variant="rounded" sx={{ width: 24, height: 24, ml: 1, mr: 1 }} />
                                )}
                                {params.InputProps.startAdornment}
                            </>
                        ),
                    }}
                />
            )}
        />
    )
}

export default ReelSelector