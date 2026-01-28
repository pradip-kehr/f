import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, Box, Typography, autocompleteClasses, Avatar } from "@mui/material";
import { UserDataType } from "@/services/user/types";
import { useUserLists } from "@/services/user";
import useDebounce from "@/hooks/useDebounce";

interface Props {
    defaultUser?: UserDataType
    onChange?: (id: string, user: UserDataType | null) => void
    excludeId?: string;
}

const UserSelector: React.FC<Props> = ({ defaultUser, onChange, excludeId }) => {
    const [page, setPage] = useState(1);
    const [options, setOptions] = useState<UserDataType[]>([]);
    const [value, setValue] = useState<UserDataType | null>(null);
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebounce(query, 300);
    const { data: paginatedData, isPending: loading } = useUserLists({
        page, pageSize: 20, search: debouncedQuery, is_deleted: false
    });

    useEffect(() => {
        if (defaultUser && paginatedData?.data) {
            // Find User
            const default_user = paginatedData?.data.find(o => o.id === defaultUser.id);
            console.log(default_user, "DEFUAL URSE");
            if (default_user) {
                setValue(default_user);
            }

            setOptions((prev) =>
                prev.some((o) => o.id === defaultUser.id)
                    ? prev
                    : [defaultUser, ...prev]
            );
        }
    }, [defaultUser, paginatedData?.data]);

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

    console.log(value, "VALUEEEEE");

    return (
        <Autocomplete
            fullWidth
            value={value}
            options={options}
            loading={loading}
            getOptionDisabled={(option) => {
                if (option.id === excludeId) {
                    return true;
                }
                return false;
            }}
            getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
            onChange={(_, newValue) => {
                console.log(newValue, "NEW VALUE ON CHANGE")
                setValue(newValue)
                if (onChange) {
                    onChange(newValue?.id || "", newValue)
                }
            }}
            inputValue={query}
            onInputChange={(_, newValue) => setQuery(newValue)}
            renderOption={(props, option) => (
                <Box
                    component="li"
                    {...props}
                    key={option.id}
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        p: 1,
                    }}
                >
                    <Avatar src={option?.profile_url || ""} alt={`${option.first_name} ${option.last_name}`} />
                    <Typography variant="body1">{`${option.first_name} ${option.last_name}`}</Typography>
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
                    label="Select User"
                    placeholder="Search or scroll..."
                    InputProps={{
                        ...params.InputProps,
                        startAdornment: value ? (
                            <Avatar
                                src={value.profile_url || ""}
                                alt={`${value.first_name} ${value.last_name}`}
                                sx={{ ml: 1, width: 28, height: 28 }}
                            />
                        ) : (
                            params.InputProps.startAdornment
                        ),
                    }}
                />
            )}
        />
    );
};

export default UserSelector;