import { pageSizeOptions as default_page_size_options } from "@/util"
import { alpha, Box, Chip, FormControl, MenuItem, Pagination, Select, Typography, useTheme } from "@mui/material"

type Props<T> = {
    page: number;
    limit: number;
    total: number;
    filteredData?: T[];
    handlePageSizeChange: (newSize: number) => void;
    handleChangePage: (_: React.ChangeEvent<unknown>, value: number) => void;
    name: string,
    pageSizeOptions?: number[]
}
const CustomPagination = <T,>({ page, limit, total, filteredData, handlePageSizeChange, handleChangePage, name, pageSizeOptions }: Props<T>) => {
    const theme = useTheme();
    const startIndex = (page - 1) * limit + 1
    const endIndex = Math.min(page * limit, filteredData?.length || 0)    
    return (
        <Box
            sx={{
                mt: 4,
            }}
        >
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 2,
                }}
            >
                {/* Results Info */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography
                        variant="body2"
                        component="span"
                        sx={{
                            color: theme.palette.text.secondary,
                            fontWeight: 500,
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                        }}
                    >
                        Showing
                        <Chip
                            label={`${endIndex ? startIndex : 0}-${endIndex}`}
                            size="small"
                            sx={{
                                backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                color: theme.palette.primary.main,
                                fontWeight: 600,
                                fontSize: "0.75rem",
                            }}
                        />
                        of
                        <Chip
                            label={total || 0}
                            size="small"
                            sx={{
                                backgroundColor: alpha(theme.palette.success.main, 0.1),
                                color: theme.palette.success.main,
                                fontWeight: 600,
                                fontSize: "0.75rem",
                            }}
                        />
                        {name}
                    </Typography>
                </Box>

                {/* Pagination Controls */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Pagination
                        count={Math.ceil(total / limit)}
                        page={page}
                        onChange={handleChangePage}
                        color="primary"
                        sx={{
                            "& .MuiPaginationItem-root": {
                                borderRadius: "100%",
                                transition: "all 0.3s ease",
                                "&:hover": {
                                    transform: "translateY(-1px)",
                                    boxShadow: "0 4px 12px rgba(139, 92, 246, 0.3)",
                                },
                                "&.Mui-selected": {
                                    backgroundColor: "primary.main",
                                    color: "white",
                                    "&:hover": {
                                        backgroundColor: "primary.light",
                                    },
                                },
                            },
                        }}
                    />
                </Box>
                {/* Page Size Selector */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                        Rows per page:
                    </Typography>
                    <FormControl size="small" sx={{ minWidth: 80 }}>
                        <Select
                            value={limit}
                            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                            sx={{
                                borderRadius: 2,
                                "& .MuiOutlinedInput-notchedOutline": {
                                    borderColor: alpha(theme.palette.primary.main, 0.2),
                                },
                                "&:hover .MuiOutlinedInput-notchedOutline": {
                                    borderColor: alpha(theme.palette.primary.main, 0.4),
                                },
                                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                                    borderColor: theme.palette.primary.main,
                                },
                                "& .MuiSelect-select": {
                                    py: 1,
                                    fontWeight: 500,
                                },
                            }}
                        >
                            {(pageSizeOptions || default_page_size_options).map((size) => (
                                <MenuItem key={size} value={size}>
                                    {size}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Box>


            </Box>
        </Box >
    )
}
export default CustomPagination;
