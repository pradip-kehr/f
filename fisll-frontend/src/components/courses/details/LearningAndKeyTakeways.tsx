import React, { useEffect } from "react";
import { Box, Button, TextField } from "@mui/material";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from '@mui/icons-material/Add';
interface EditableListProps {
    data: string[];
    setData: React.Dispatch<React.SetStateAction<string[]>>;
}

const EditableList: React.FC<EditableListProps> = ({ data, setData }) => {
    const handleChange = (value: string, idx: number) => {
        setData((prev) => prev.map((item, i) => (i === idx ? value : item)));
    };

    const handleRemove = (idx: number) => {
        setData((prev) => prev.filter((_, i) => i !== idx));
    };
    useEffect(() => {
        if (data.length === 0) {
            setData([""]);
        }
    }, [data, setData]);
    return (
        <>
            {data?.map((item, idx) => (
                <Box key={idx} sx={{
                    display: "flex",
                    alignItems: "stretch",
                    gap: 2,
                    mb: 2,
                }}>
                    <TextField
                        value={item}
                        onChange={(e) => handleChange(e.target.value, idx)}
                        fullWidth
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                height: 40,
                            },
                        }}
                    />
                    <Button
                        onClick={() => setData([...data, ""])}
                        type="button"
                        variant="contained"
                        sx={{
                            borderRadius: 1,
                            minWidth: 40,
                            height: 40,
                            px: 1.5,
                        }}>
                        <AddIcon />
                    </Button>
                    {data.length > 1 && (<Button
                        onClick={() => handleRemove(idx)}
                        type="button"
                        variant="outlined"
                        color="error"
                        sx={{
                            borderRadius: 1,
                            minWidth: 40,
                            height: 40,
                            px: 1.5,
                            borderColor: "error.main",
                            color: "error.main",
                            "&:hover": {
                                borderColor: "error.dark",
                                backgroundColor: "rgba(211, 47, 47, 0.08)",
                            },
                        }}>
                        <RemoveIcon />
                    </Button>)}
                </Box >
            ))}
        </>
    );
};

export default EditableList;
