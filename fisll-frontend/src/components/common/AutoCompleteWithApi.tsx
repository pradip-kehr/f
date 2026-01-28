import React, { useState, useEffect, useCallback } from "react";
import {
    Autocomplete,
    Avatar,
    Box,
    CircularProgress,
    TextField,
    Typography,
    autocompleteClasses,
} from "@mui/material";

interface Option {
    id: number;
    label: string;
    image: string;
}

// simulate fetching paginated options
const fetchOptions = async (page: number, query: string): Promise<Option[]> => {
    await new Promise((r) => setTimeout(r, 500));
    const allOptions = Array.from({ length: 300 }, (_, i) => ({
        id: i,
        label: `Crew Member #${i}`,
        image: `https://api.dicebear.com/9.x/adventurer/svg?seed=${i}`,
    }));
    const filtered = query
        ? allOptions.filter((o) =>
            o.label.toLowerCase().includes(query.toLowerCase())
        )
        : allOptions;
    const start = page * 20;
    const end = start + 20;
    return filtered.slice(start, end);
};

// simulate fetching a single option by ID (for edit mode)
const fetchOptionById = async (id: number): Promise<Option> => {
    await new Promise((r) => setTimeout(r, 300));
    return {
        id,
        label: `Crew Member #${id}`,
        image: `https://api.dicebear.com/9.x/adventurer/svg?seed=${id}`,
    };
};

interface Props {
    defaultValueId?: number;
}

export default function AutoCompleteWithApi({ defaultValueId }: Props) {
    const [options, setOptions] = useState<Option[]>([]);
    const [value, setValue] = useState<Option | null>(null);
    const [page, setPage] = useState(0);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    // Load default value if in edit mode
    useEffect(() => {
        if (defaultValueId != null) {
            fetchOptionById(defaultValueId).then((opt) => {
                setValue(opt);
                setOptions((prev) => (prev.some((o) => o.id === opt.id) ? prev : [opt, ...prev]));
            });
        }
    }, [defaultValueId]);

    const loadOptions = useCallback(
        async (reset = false) => {
            if (loading) return;
            setLoading(true);
            const newPage = reset ? 0 : page;
            const newOptions = await fetchOptions(newPage, query);
            setHasMore(newOptions.length === 20);
            setOptions((prev) =>
                reset
                    ? value
                        ? [value, ...newOptions.filter((o) => o.id !== value.id)]
                        : newOptions
                    : [...prev, ...newOptions]
            );
            setPage(reset ? 1 : newPage + 1);
            setLoading(false);
        },
        [loading, page, query, value]
    );

    useEffect(() => {
        loadOptions(true);
    }, [query]);

    const handleListboxScroll = (event: React.UIEvent<HTMLUListElement>) => {
        const listboxNode = event.currentTarget;
        const { scrollTop, scrollHeight, clientHeight } = listboxNode;
        if (scrollHeight - scrollTop - clientHeight < 50 && hasMore && !loading) {
            loadOptions();
        }
    };

    return (
        <Autocomplete
            fullWidth
            value={value}
            options={options}
            loading={loading}
            getOptionLabel={(option) => option.label}
            onChange={(_, newValue) => setValue(newValue)}
            inputValue={query}
            onInputChange={(_, newValue) => setQuery(newValue)}
            renderOption={(props, option) => (
                <Box
                    component="li"
                    {...props}
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        p: 1,
                    }}
                >
                    <Avatar src={option.image} alt={option.label} />
                    <Typography variant="body1">{option.label}</Typography>
                </Box>
            )}
            slotProps={{
                listbox: {
                    onScroll: handleListboxScroll,
                    sx: {
                        maxHeight: 300,
                        overflow: "auto",
                        [`& .${autocompleteClasses.option}`]: { display: "flex" },
                    },
                },
            }}
            renderInput={(params) => (
                <TextField
                    {...params}
                    label="Select Crew Member"
                    placeholder="Search or scroll..."
                    InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                            <>
                                {loading ? <CircularProgress size={20} /> : null}
                                {params.InputProps.endAdornment}
                            </>
                        ),
                    }}
                />
            )}
            renderValue={(selected) =>
                selected ? (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            py: 0.5,
                        }}
                    >
                        <Avatar
                            src={selected.image}
                            alt={selected.label}
                            sx={{ width: 24, height: 24 }}
                        />
                        <Typography variant="body2">{selected.label}</Typography>
                    </Box>
                ) : null
            }
        />
    );
}
