import { useGetInstructors } from "@/services/role";
import { Autocomplete, Avatar, Box, CircularProgress, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";

type Props = {
    initialValue: string[]
    onChange: React.Dispatch<React.SetStateAction<string[]>>
}
interface Option {
    id: string;
    label: string;
    image: string;
}
const InstructorDropdown = ({ initialValue, onChange }: Props) => {
    const { data: instructors, isLoading: instructorLoader } = useGetInstructors();
    const [options, setOptions] = useState<Option[]>([]);
    const [query, setQuery] = useState("");
    const [value, setValue] = useState<Option[] | undefined>([]);

    useEffect(() => {
        if (instructors) {
            setOptions(() => {
                return instructors?.map((instructor) => {
                    return {
                        id: instructor.id,
                        label: `${instructor.first_name || ""} ${instructor.last_name || ""}`,
                        image: instructor.profile_url
                    } as Option
                })
            });
        }
    }, [instructors]);
    useEffect(() => {
        setValue(options.filter((option) => initialValue.includes(option.id)) || undefined);
    }, [options,initialValue]);

    return (
        <div>
            <Autocomplete
                fullWidth
                multiple
                value={value}
                options={options}
                loading={instructorLoader}
                getOptionLabel={(option) => option.label}
                onChange={(_, newValue) => {
                    setValue(newValue)
                    if (onChange) {
                        onChange(newValue.map((option) => option.id))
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
                        <Avatar src={option.image} alt={option.label} />
                        <Typography variant="body1">{option.label}</Typography>
                    </Box>
                )}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label="Select instructors"
                        placeholder="Search or scroll..."
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <>
                                    {instructorLoader ? <CircularProgress size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </>
                            ),
                        }}
                    />
                )}
                renderValue={(selected) =>
                    selected ? (
                        selected.map((option,key) => (
                            <Box
                                key={key}
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                    py: 0.5,
                                    ml:1
                                }}
                            >
                                <Avatar
                                    src={option.image}
                                    alt={option.label}
                                    sx={{ width: 24, height: 24 }}
                                />
                                <Typography variant="body2">{option.label}</Typography>
                            </Box>
                        ))
                    ) : null
                }
            />
        </div>
    )
}
export default InstructorDropdown;
