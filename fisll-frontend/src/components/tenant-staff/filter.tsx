import { Checkbox, FormControlLabel, IconButton, Menu, MenuItem, } from '@mui/material'
import { Dispatch, SetStateAction, useState } from 'react'

import FilterList from '@mui/icons-material/FilterList';

type Props = {
    showDeleted: boolean,
    setShowDeleted: Dispatch<SetStateAction<boolean>>;
}

const Filter = ({ showDeleted, setShowDeleted }: Props) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };
    const handleClose = () => {
        setAnchorEl(null);
    };

    return (
        <>
            <IconButton onClick={handleClick}>
                <FilterList />
            </IconButton>
            <Menu
                id="hide-columns"
                anchorEl={anchorEl}
                open={!!anchorEl}
                onClose={handleClose}
                disableAutoFocusItem
                slotProps={{
                    paper: {
                        style: {
                            maxHeight: 60 * 4.5,
                            width: '20ch',
                        },
                    },
                    list: {
                        sx: {
                            paddingBottom: 0,
                            paddingTop: 0,
                        },
                    },
                }}
            >

                <MenuItem >
                    <FormControlLabel sx={{ mr: "0px", pr: "0px" }} control={<Checkbox checked={showDeleted} onChange={() => setShowDeleted(prev => !prev)} />} label="Show deleted" />
                </MenuItem>
            </Menu>
        </>
    )
}

export default Filter