import { TableSortLabel } from '@mui/material';
import React from 'react'

type Props<T> = {
    children?: React.ReactNode;
    orderBy: string;
    order: "asc" | "desc";
    createSortHandler: (property: keyof T) => () => void
    property: keyof T,
    isSorting?: false

}

const CustomTableCell = <T,>({ order, orderBy, createSortHandler, property, isSorting, children }: Props<T>) => {
    return (
        <TableSortLabel
            active={orderBy === property}
            hideSortIcon={isSorting === false}
            direction={orderBy === property ? order : "asc"}
            onClick={() => {
                if (isSorting !== false) {
                    createSortHandler(property)()
                }
            }}
            sx={{
                "& .MuiTableSortLabel-icon": {
                    color: "primary.main !important",
                },
            }}
        >
            {children}
        </TableSortLabel>

    )
}

export default CustomTableCell