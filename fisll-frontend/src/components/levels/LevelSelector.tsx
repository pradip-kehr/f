import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses } from "@mui/material";
import { useGetSystemSettingSelectOptions } from "@/services/system-settings";

interface Props {
    defaultLevel?: any;
    onChange?: (value: string) => void;
    label?: string
    error?: boolean;
    helperText?: React.ReactNode;
    excludeId?: string;
}

const LevelSelector: React.FC<Props> = ({ defaultLevel, onChange, label, error, helperText, excludeId }) => {
    const [page, setPage] = useState(1);
    const [options, setOptions] = useState<any[]>([]);
    const [value, setValue] = useState<any | null>(null);
    const [query, setQuery] = useState("");
    const { data: paginatedData, isPending: loading } = useGetSystemSettingSelectOptions({
        page,
        pageSize: 20,
        search: query,
        type: "levels"
    });
    useEffect(() => {
        if (defaultLevel) {
            setValue(defaultLevel);
            setOptions((prev) =>
                prev.some((o) => o.id === defaultLevel.id)
                    ? prev
                    : [defaultLevel, ...prev]
            );
        }
    }, [defaultLevel, JSON.stringify([paginatedData?.data?.length])]);
    useEffect(() => {
        if (paginatedData?.data) {
            setOptions((prev) => {
                const newOptions = paginatedData.data.filter(
                    (o) => !prev.some((p) => p.id === o.id)
                );
                return [...prev, ...newOptions];
            });
        }
    }, [paginatedData]);

    const handleListboxScroll = (event: React.UIEvent<HTMLUListElement>) => {
        const listboxNode = event.currentTarget;
        const { scrollTop, scrollHeight, clientHeight } = listboxNode;
        if (scrollHeight - scrollTop - clientHeight < 50 && paginatedData?.data.length === 20) {
            setPage((prev) => prev + 1);
        }
    };

    return (
        <>
            <Autocomplete
                fullWidth
                value={value}
                options={options}
                loading={loading}
                getOptionDisabled={option => {
                    if (option.id === excludeId) {
                        return true;
                    }

                    if (option?.gamification_level && option.gamification_level?.id) {
                        return option?.gamification_level?.id === excludeId;
                    }
                    
                    return false;
                }}
                getOptionLabel={(option) => option.name || ""}
                onChange={(_, newValue) => {
                    setValue(newValue)
                    if (onChange) {
                        onChange(newValue?.id || "")
                    }
                }}
                inputValue={query}
                onInputChange={(_, newValue) => setQuery(newValue)}
                renderOption={(props, option) => (
                    <Box
                        {...props}
                        key={props.key}
                        component="li"
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            p: 1,
                        }}
                    >
                        <Typography variant="body1">{option.name}</Typography>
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
                        label={label || "Select Level"}
                        error={error}
                        helperText={helperText}
                        // placeholder="Search or scroll..."
                        slotProps={{
                            input: {
                                ...params.InputProps,
                                endAdornment: (
                                    <>
                                        {loading ? <CircularProgress size={20} /> : null}
                                        {params.InputProps.endAdornment}
                                    </>
                                ),
                            },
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
                            <Typography variant="body2">{selected.name}</Typography>
                        </Box>
                    ) : null
                }
            />
        </>
    );
};
export default LevelSelector;
