
import { FormHelperText, MenuItem, Select } from '@mui/material';
import { Control, Controller } from 'react-hook-form'

interface IProps {
    name: string;
     
    control: Control<any>;
    options: { title: string; id: string }[];
}

const CustomSelectInput = ({ name, control, options }: IProps) => {

    return (
        <Controller
            name={name}
            control={control}
            render={({
                field: { onChange, value },
                fieldState: { error }
            }) => (
                <>
                    <Select
                        value={value}
                        onChange={onChange}
                        label={name}
                        error={!!error}
                    >
                        {options.map((opt) => (
                            <MenuItem key={opt.id} value={opt.id}>
                                {opt.title}
                            </MenuItem>
                        ))}
                    </Select>
                    {error && (
                        <FormHelperText error>{error.message}</FormHelperText>
                    )}
                </>
            )}
        />
    )
}

export default CustomSelectInput