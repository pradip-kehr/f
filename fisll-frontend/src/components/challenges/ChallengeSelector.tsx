import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses } from "@mui/material";
import { useGetChallenges } from "@/services/challenges";
import { ChallengeType } from "@/services/challenges/type";

interface Props {
    defaultChallenge?: ChallengeType;
    onChange?: (id: string, challenge: ChallengeType | null) => void;
    excludeId?: string;
}

const ChallengeSelector: React.FC<Props> = ({ defaultChallenge, onChange, excludeId }) => {
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState("");
    const [options, setOptions] = useState<ChallengeType[]>([]);
    const [value, setValue] = useState<ChallengeType | null>(null);

    const { data: paginatedData, isPending: loading } = useGetChallenges({
        page,
        pageSize: 3,
        search: query,
        status: "active"
    });

    useEffect(() => {
        if (defaultChallenge) {
            setValue(defaultChallenge);
            setOptions((prev) =>
                prev.some((o) => o.id === defaultChallenge.id)
                    ? prev
                    : [defaultChallenge, ...prev]
            );
        }
    }, [defaultChallenge ,JSON.stringify([paginatedData?.data?.length])]);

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
        console.log(scrollHeight - scrollTop - clientHeight);
        if (scrollHeight - scrollTop - clientHeight < 50 && paginatedData?.data.length === 3) {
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
                getOptionDisabled={(option) => option.id === excludeId}
                getOptionLabel={(option) => option.title}
                onChange={(_, newValue) => {
                    setValue(newValue)
                    if (onChange) {
                        onChange(newValue?.id || "", newValue)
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
                        label="Select Challenge"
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
                            <Typography variant="body2">{selected.title}</Typography>
                        </Box>
                    ) : null
                }
            />
            {/* <Autocomplete */}
            {/*     sx={{ width: 400 }} */}
            {/*     options={options} */}
            {/*     value={value} */}
            {/*     getOptionLabel={(option) => option.title} */}
            {/*     onChange={(_, newValue) => { */}
            {/*         setValue(newValue); */}
            {/*         // Set inputValue to the label of selected value */}
            {/*         if (newValue) { */}
            {/*             setInputValue(newValue.title); // or .label */}
            {/*         } */}
            {/*     }} */}
            {/*     inputValue={search} */}
            {/*     onInputChange={(_, newInputValue, reason) => { */}
            {/*         if (reason === "input") { */}
            {/*             // Only update search when typing */}
            {/*             // setInputValue(newInputValue); */}
            {/*             setSearch(newInputValue); */}
            {/*             setPage(1); */}
            {/*             // setOptions([]); */}
            {/*         } */}
            {/*     }} */}
            {/*     ListboxProps={{ */}
            {/*         onScroll: handleScroll, */}
            {/*         style: { maxHeight: 300, overflow: "auto" }, */}
            {/*     }} */}
            {/*     renderOption={(props, option) => ( */}
            {/*         <Box component="li" {...props} sx={{ display: "flex", alignItems: "center", gap: 1 }}> */}
            {/*             {/* <Avatar src={option.image} alt={option.title} /> */}
            {/*             <Typography>{option.title}</Typography> */}
            {/*         </Box> */}
            {/*     )} */}
            {/*     renderInput={(params) => ( */}
            {/*         <TextField */}
            {/*             {...params} */}
            {/*             label="Select Challenge" */}
            {/*             placeholder="Search challenges..." */}
            {/*             InputProps={{ */}
            {/*                 ...params.InputProps, */}
            {/*                 endAdornment: ( */}
            {/*                     <> */}
            {/*                         {loadingChallenges ? <CircularProgress size={20} /> : null} */}
            {/*                         {params.InputProps.endAdornment} hello */}
            {/*                     </> */}
            {/*                 ), */}
            {/*             }} */}
            {/*         /> */}
            {/*     )} */}
            {/*     renderValue={(selected) => */}
            {/*         selected ? ( */}
            {/*             <Box */}
            {/*                 sx={{ */}
            {/*                     display: "flex", */}
            {/*                     alignItems: "center", */}
            {/*                     gap: 1, */}
            {/*                     py: 0.5, */}
            {/*                 }} */}
            {/*             > */}
            {/*                 <Typography variant="body2">{selected.title}</Typography> */}
            {/*             </Box> */}
            {/*         ) : null */}
            {/*     } */}
            {/* /> */}
        </>
    );
};
export default ChallengeSelector;
