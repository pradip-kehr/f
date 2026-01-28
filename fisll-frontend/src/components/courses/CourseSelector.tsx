import React, { useState, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress, Box, Typography, autocompleteClasses, Avatar } from "@mui/material";
import { CourseDataType } from "@/services/course/types";
import { useGetCourseList } from "@/services/course";
import useDebounce from "@/hooks/useDebounce";

interface Props {
    defaultCourse?: CourseDataType
    onChange?: (id: string, game: CourseDataType | null) => void
    excludeId?: string;
}

const CourseSelector: React.FC<Props> = ({ defaultCourse, onChange, excludeId }) => {
    const [page, setPage] = useState(1);
    const [options, setOptions] = useState<CourseDataType[]>([]);
    const [value, setValue] = useState<CourseDataType | null>(null);
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebounce(query, 300);
    const { data: paginatedData, isPending: loading } = useGetCourseList({
        page, limit: 20, search: debouncedQuery, category: "all", status: "active"
    });

    console.log(excludeId, "Exclude ID");

    useEffect(() => {
        if (defaultCourse && paginatedData?.data) {
            const default_course = paginatedData?.data.find(o => o.id === defaultCourse.id);
            if (default_course) {
                setValue(default_course);
            }
            
            setOptions((prev) =>
                prev.some((o) => o.id === defaultCourse.id)
                    ? prev
                    : [defaultCourse, ...prev]
            );
        }
    }, [defaultCourse, JSON.stringify([paginatedData?.data?.length])]);
    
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
                    console.log(option, "OPTION in Course Selector");
                    if (option.id === excludeId) {
                        return true;
                    }

                    if (option?.gamification_badge && option.gamification_badge?.id) {
                        return option?.gamification_badge?.id === excludeId;
                    }
                    
                    return false;
                }}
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
                        component="li"
                        {...props}
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            p: 1,
                        }}
                    >
                        <Avatar src={option?.thumbnail || ""} alt={option?.title} />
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
                        label="Select Game"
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
                            <Avatar
                                src={selected.thumbnail}
                                alt={selected.title}
                                sx={{ width: 24, height: 24 }}
                            />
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
export default CourseSelector;
