import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses, Avatar } from "@mui/material";
import { SystemSettingDataType, } from "@/services/system-settings/type";
import { useGetSystemSettingSelectOptions } from "@/services/system-settings";

interface Props {
    defaultXp?: SystemSettingDataType
    onChange?: (value: string, xp?: SystemSettingDataType) => void;
    label?: string
}

const XpSelector: React.FC<Props> = ({ defaultXp, onChange, label }) => {
    const [page, setPage] = useState(1);
    const [options, setOptions] = useState<SystemSettingDataType[]>([]);
    const [value, setValue] = useState<SystemSettingDataType | null>(null);
    const [query, setQuery] = useState("");
    const { data: paginatedData, isPending: loading } = useGetSystemSettingSelectOptions({
        page,
        pageSize: 20,
        search: query,
        type: "xp"
    });
    useEffect(() => {
        if (defaultXp) {
            setValue(defaultXp);
            setOptions((prev) =>
                prev.some((o) => o.id === defaultXp.id)
                    ? prev
                    : [defaultXp, ...prev]
            );
        }
    }, [defaultXp, JSON.stringify([paginatedData?.data?.length])]);
    useEffect(() => {
        if (paginatedData?.data) {
            setOptions((prev) => {
                const newOptions = paginatedData.data.filter(
                    (o) =>
                        !prev.some((p) => p.id === o.id)
                        &&
                        o?.conditions?.[0]?.module === "xp_nfc_tap"
                );
                return [...prev, ...newOptions];
            });
        }
    }, [paginatedData]);

    console.log(options.filter((items) => items?.conditions?.[0]?.module === "xp_nfc_tap"), "OPTIONS");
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
                getOptionLabel={(option) => option.name || ""}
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
                        <Avatar src={option.image} alt={option?.name} />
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
                        label={label || "Select Xp"}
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
                            <Avatar src={selected?.image} alt={selected?.name} />
                            <Typography variant="body2">{selected.name}</Typography>
                        </Box>
                    ) : null
                }
            />
        </>
    );
};
export default XpSelector;
