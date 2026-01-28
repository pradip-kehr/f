import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses, Avatar } from "@mui/material";
import { SystemSettingDataType, } from "@/services/system-settings/type";
import { useGetSystemSettingSelectOptions } from "@/services/system-settings";

interface Props {
    defaultSubtitle?: SystemSettingDataType
    onChange?: (value: string, subTitle?: SystemSettingDataType) => void;
    label?: string
    error?: boolean;
    helperText?: React.ReactNode;
    excludeId?: string;
}

const SubtitleSelector: React.FC<Props> = ({ defaultSubtitle, onChange, label, error, helperText, excludeId }) => {
    const [page, setPage] = useState(1);
    const [options, setOptions] = useState<SystemSettingDataType[]>([]);
    const [value, setValue] = useState<SystemSettingDataType | null>(null);
    const [query, setQuery] = useState("");
    const { data: paginatedData, isPending: loading } = useGetSystemSettingSelectOptions({
        page,
        pageSize: 20,
        search: query,
        type: "subtitles"
    });
    useEffect(() => {
        if (defaultSubtitle) {
            setValue(defaultSubtitle);
            setOptions((prev) =>
                prev.some((o) => o.id === defaultSubtitle.id)
                    ? prev
                    : [defaultSubtitle, ...prev]
            );
        }
    }, [defaultSubtitle, JSON.stringify([paginatedData?.data?.length])]);
    useEffect(() => {
        if (paginatedData?.data) {
            console.log(paginatedData, "Paginated Data");
            setOptions((prev) => {
                const newOptions = paginatedData.data.filter(
                    (o) => !prev.some((p) => p.id === o.id)
                );
                return [...prev, ...newOptions];
            });
        }
    }, [paginatedData]);

    console.log(options, "OPTIONS");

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
                getOptionDisabled={option => option.id === excludeId}
                getOptionLabel={(option) => option.title || ""}
                onChange={(_, newValue) => {
                    setValue(newValue)
                    if (onChange) {
                        onChange(newValue?.id || "", newValue!)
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
                        <Avatar src={option.image} alt={option?.title} />
                        <Typography variant="body1">{option.title}</Typography>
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
                            ...params.inputProps, onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
                                if (event.key === 'Backspace' && !query && value) {
                                    setValue(null);
                                    if (onChange) {
                                        onChange("");
                                    }
                                }
                                params.inputProps.onKeyDown?.(event);
                            }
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
                        label={label || "Select Sub-Title"}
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
                            <Avatar src={selected?.image} alt={selected?.title} />
                            <Typography variant="body2">{selected.title}</Typography>
                        </Box>
                    ) : null
                }
            />
        </>
    );
};
export default SubtitleSelector;
