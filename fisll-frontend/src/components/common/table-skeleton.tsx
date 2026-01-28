import { FC } from 'react'
import {
    TableCell,
    TableRow,
    Skeleton,
} from '@mui/material'

type TableSkeletonProps = {
    rows?: number
    columns?: number
}

const TableSkeleton: FC<TableSkeletonProps> = ({ rows = 5, columns = 6 }) => {
    return (
        <>
            {Array.from({ length: rows }).map((_, rowIndex) => (
                <TableRow key={`row-${rowIndex}`}>
                    {Array.from({ length: columns }).map((_, colIndex) => (
                        <TableCell key={`cell-${rowIndex}-${colIndex}`}>
                            <Skeleton variant="text" width="100%" height={20} />
                        </TableCell>
                    ))}
                </TableRow>
            ))}
        </>
    )
}

export default TableSkeleton
