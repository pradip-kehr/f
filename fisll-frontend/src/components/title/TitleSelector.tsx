import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses } from "@mui/material";
import { useGetTitleList } from "@/services/title";
import { TitleDataType } from "@/services/title/type";

interface Props {
    defaultTitle?: TitleDataType;
    onChange?: (value: string) => void;
    label?: string;
    error?: boolean;
    helperText?: React.ReactNode;
}

const TitleSelector: React.FC<Props> = ({ defaultTitle, onChange, label, error, helperText }) => {
    const [_, setPage] = useState(1); // eslint-disable-line @typescript-eslint/no-unused-vars
    const [options, setOptions] = useState<TitleDataType[]>([]);
    const [value, setValue] = useState<TitleDataType | null>(null);
    const [query, setQuery] = useState("");
    const { data: paginatedData, isPending: loading } = useGetTitleList();
    useEffect(() => {
        if (defaultTitle) {
            setValue(defaultTitle);
            setOptions((prev) => (prev.some((o) => o.id === defaultTitle.id) ? prev : [defaultTitle, ...prev]));
        }
    }, [defaultTitle, JSON.stringify([paginatedData?.data?.length])]);

    useEffect(() => {
        if (paginatedData?.data) {
            setOptions(() => {
                return paginatedData?.data
            });
        }
    }, [paginatedData?.data]);

    const handleListboxScroll = (event: React.UIEvent<HTMLUListElement>) => {
        const listboxNode = event.currentTarget;
        const { scrollTop, scrollHeight, clientHeight } = listboxNode;
        if (scrollHeight - scrollTop - clientHeight < 50 && paginatedData?.data.length === 20) {
            setPage((prev) => prev + 1);
        }
    };

    return (
        <Autocomplete
            fullWidth
            value={value}
            options={options}
            loading={loading}
            getOptionLabel={(option) => option.name || ""}
            onChange={(_, newValue) => {
                setValue(newValue);
                if (onChange) {
                    onChange(newValue?.id || "");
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
                    }}>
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
                    error={error}
                    helperText={helperText}
                    inputProps={{
                        ...params.inputProps,
                        onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
                            if (event.key === "Backspace" && !query && value) {
                                setValue(null);
                                if (onChange) {
                                    onChange("");
                                }
                            }
                            params.inputProps.onKeyDown?.(event);
                        },
                    }}
                    placeholder="Search or scroll..."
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
                    label={label || "Select Title"}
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
                        }}>
                        <Typography variant="body2">{selected.name}</Typography>
                    </Box>
                ) : null
            }
        />
    );
};
export default TitleSelector;
