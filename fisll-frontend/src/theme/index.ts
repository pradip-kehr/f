import { createTheme, type ThemeOptions } from "@mui/material/styles"

declare module "@mui/material/styles" {
    interface Palette {
        gradient: {
            primary: string
            secondary: string
        }
    }

    interface PaletteOptions {
        gradient?: {
            primary: string
            secondary: string
        }
    }
}

// Base theme options shared between light and dark modes
const baseThemeOptions: ThemeOptions = {
    typography: {
        fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
        fontSize: 11,
        h1: {
            fontSize: "1.6rem",
            fontWeight: 600,
            lineHeight: 1.2,
        },
        h2: {
            fontSize: "1.2rem",
            fontWeight: 600,
            lineHeight: 1.3,
        },
        h4: {
            fontSize: "1.4rem",
            fontWeight: 600,
            lineHeight: 1.3,
        },
        h6: {
            fontSize: "1rem",
            fontWeight: 600,
            lineHeight: 1.2,
        },
        body1: {
            fontSize: "0.8rem",
            lineHeight: 1.4,
        },
        body2: {
            fontSize: "0.7rem",
            lineHeight: 1.3,
        },
        caption: {
            fontSize: "0.65rem",
            lineHeight: 1.4,
        },
    },
    shape: {
        borderRadius: 10,
    },
    spacing: 6,
}

// Dark theme options
const darkThemeOptions: ThemeOptions = {
    ...baseThemeOptions,
    palette: {
        mode: "dark",
        primary: {
            main: "#3b82f6", // Blue
            light: "#60a5fa",
            dark: "#2563eb",
            contrastText: "#ffffff",
        },
        secondary: {
            main: "#06b6d4", // Cyan
            light: "#67e8f9",
            dark: "#0891b2",
            contrastText: "#ffffff",
        },
        background: {
            default: "#0f172a",
            paper: "rgba(30, 58, 138, 0.3)",
        },
        text: {
            primary: "#ffffff",
            secondary: "rgba(255, 255, 255, 0.8)",
        },
        gradient: {
            primary: "linear-gradient(135deg, #1e40af 0%, #06b6d4 100%)",
            secondary: "linear-gradient(135deg, #3b82f6 0%, #67e8f9 100%)",
        },
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 24,
                    textTransform: "none",
                    fontSize: "1rem",
                    fontWeight: 600,
                    padding: "12px 32px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                    "&:hover": {
                        boxShadow: "0 6px 16px rgba(0, 0, 0, 0.2)",
                        transform: "translateY(-1px)",
                    },
                    transition: "all 0.2s ease-in-out",
                },
                contained: {
                    background: "linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%)",
                    color: "#ffffff",
                    "&:hover": {
                        background: "linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)",
                    },
                },
                outlined: {
                    borderColor: "rgba(255, 255, 255, 0.3)",
                    color: "#ffffff",
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    "&:hover": {
                        borderColor: "rgba(255, 255, 255, 0.5)",
                        backgroundColor: "rgba(255, 255, 255, 0.15)",
                    },
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    "& .MuiOutlinedInput-root": {
                        borderRadius: 16,
                        backgroundColor: "rgba(30, 58, 138, 0.4)",
                        backdropFilter: "blur(10px)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        "& fieldset": {
                            border: "none",
                        },
                        "&:hover": {
                            backgroundColor: "rgba(30, 58, 138, 0.5)",
                        },
                        "&.Mui-focused": {
                            backgroundColor: "rgba(30, 58, 138, 0.6)",
                            border: "1px solid rgba(255, 255, 255, 0.3)",
                        },
                    },
                    "& .MuiInputLabel-root": {
                        color: "rgba(255, 255, 255, 0.8)",
                        "&.Mui-focused": {
                            color: "#ffffff",
                        },
                    },
                    "& .MuiOutlinedInput-input": {
                        color: "#ffffff",
                        "&::placeholder": {
                            color: "rgba(255, 255, 255, 0.6)",
                            opacity: 1,
                        },
                    },
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: 20,
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    backdropFilter: "blur(10px)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    color: "rgba(255, 255, 255, 0.8)",
                    "&:hover": {
                        color: "#ffffff",
                        backgroundColor: "rgba(255, 255, 255, 0.1)",
                    },
                },
            },
        },
    },
}

// Light theme options
const lightThemeOptions: ThemeOptions = {
    ...baseThemeOptions,
    palette: {
        mode: "light",
        primary: {
            main: "#0F3569",
            light: "#154c96",
            dark: "#1d4ed8",
            contrastText: "#ffffff",
        },
        secondary: {
            main: "#0891b2",
            light: "#06b6d4",
            dark: "#0e7490",
            contrastText: "#ffffff",
        },
        error: {
            main: "#dc2626", // Red
            light: "#ef4444",
            dark: "#b91c1c",
            contrastText: "#ffffff",
        },
        warning: {
            main: "#d97706",
            light: "#f59e0b",
            dark: "#b45309",
            contrastText: "#ffffff",
        },
        info: {
            main: "#2563eb",
            light: "#3b82f6",
            dark: "#1d4ed8",
            contrastText: "#ffffff",
        },
        success: {
            main: "#059669",
            light: "#10b981",
            dark: "#047857",
            contrastText: "#ffffff",
        },
        background: {
            default: "#f9fafb",
            paper: "#ffffff",
        },
        text: {
            primary: "#1f2937",
            secondary: "#4b5563",
        },
        gradient: {
            primary: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
            secondary: "linear-gradient(135deg, #60a5fa 0%, #67e8f9 100%)",
        },
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 20,
                    textTransform: "none",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    padding: "8px 24px",
                    boxShadow: "0 3px 10px rgba(37, 99, 235, 0.15)",
                    "&:hover": {
                        boxShadow: "0 5px 14px rgba(37, 99, 235, 0.25)",
                        transform: "translateY(-1px)",
                    },
                    transition: "all 0.2s ease-in-out",
                    "&.Mui-disabled": {
                        opacity: 0.5,
                        color: "#ffffff",
                        backgroundColor: "#9ca3af",
                        boxShadow: "none",
                        pointerEvents: "none",
                    },
                },
                contained: {
                    background: "linear-gradient(135deg, #0F3569 0%, #0F3569 100%)",
                    color: "#ffffff",
                    "&:hover": {
                        background: "linear-gradient(135deg, #154c96 0%, #154c96 100%)",
                    },
                },
                outlined: {
                    borderColor: "rgba(37, 99, 235, 0.5)",
                    color: "#2563eb",
                    backgroundColor: "rgba(37, 99, 235, 0.05)",
                    "&:hover": {
                        borderColor: "#2563eb",
                        backgroundColor: "rgba(37, 99, 235, 0.1)",
                    },
                },

            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    "& .MuiOutlinedInput-root": {
                        borderRadius: 12,
                        backgroundColor: "#ffffff",
                        border: "1px solid #e5e7eb",
                        transition: "all 0.2s ease-in-out",
                        fontSize: "0.8rem",
                        "& fieldset": {
                            borderColor: "#e5e7eb",
                        },
                        "&:hover fieldset": {
                            borderColor: "#d1d5db",
                        },
                        "&.Mui-focused fieldset": {
                            borderColor: "#2563eb",
                        },
                        "&:hover": {
                            boxShadow: "0 2px 6px rgba(0, 0, 0, 0.05)",
                        },
                        "&.Mui-focused": {
                            boxShadow: "0 0 0 2px rgba(37, 99, 235, 0.15)",
                        },
                    },
                    "& .MuiInputLabel-root": {
                        color: "#6b7280",
                        fontSize: "0.8rem",
                        "&.Mui-focused": {
                            color: "#2563eb",
                        },
                    },
                    "& .MuiOutlinedInput-input": {
                        color: "#1f2937",
                        fontSize: "0.8rem",
                        "&::placeholder": {
                            color: "#9ca3af",
                            opacity: 1,
                        },
                    },
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    backgroundColor: "#ffffff",
                    boxShadow: "0 3px 16px rgba(0, 0, 0, 0.08)",
                    borderRadius: 16,
                    transition: "all 0.3s ease-in-out",
                    "&:hover": {
                        boxShadow: "0 6px 24px rgba(0, 0, 0, 0.12)",
                        transform: "translateY(-1px)",
                    },
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundColor: "#ffffff",
                    transition: "all 0.3s ease-in-out",
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    color: "#6b7280",
                    padding: "6px",
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                        color: "#2563eb",
                        backgroundColor: "rgba(37, 99, 235, 0.08)",
                        transform: "scale(1.05)",
                    },
                },
            },
        },
        MuiCheckbox: {
            styleOverrides: {
                root: {
                    padding: "6px",
                    color: "#9ca3af",
                    "&.Mui-checked": {
                        color: "#0F3569",
                    },
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                        backgroundColor: "rgba(37, 99, 235, 0.08)",
                    },
                },
            },
        },
        MuiFormControlLabel: {
            styleOverrides: {
                root: {
                    "& .MuiTypography-root": {
                        fontSize: "0.7rem",
                        color: "#4b5563",
                    },
                },
            },
        },
        MuiLink: {
            styleOverrides: {
                root: {
                    color: "#2563eb",
                    textDecoration: "none",
                    fontSize: "0.8rem",
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                        color: "#1d4ed8",
                        textDecoration: "underline",
                    },
                },
            },
        },
        MuiTableCell: {
            styleOverrides: {
                root: {
                    fontSize: "0.75rem", // Reduced table text size
                    padding: "8px 12px", // Reduced cell padding
                },
                head: {
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    padding: "10px 12px",
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontSize: "0.65rem", // Reduced chip text size
                    height: "20px", // Reduced chip height
                },
            },
        },
        MuiAvatar: {
            styleOverrides: {
                root: {
                    width: 32, // Reduced from 40
                    height: 32, // Reduced from 40
                    fontSize: "0.7rem", // Reduced avatar text
                },
            },
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    minHeight: "56px", // Reduced header height
                    "& .MuiToolbar-root": {
                        minHeight: "56px",
                        padding: "0 16px", // Reduced horizontal padding
                    },
                },
            },
        },
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    "& .MuiListItemButton-root": {
                        minHeight: 40, // Reduced from 48
                        padding: "6px 12px", // Reduced padding
                    },
                    "& .MuiListItemIcon-root": {
                        minWidth: 32, // Reduced from 40
                    },
                    "& .MuiListItemText-primary": {
                        fontSize: "0.75rem", // Reduced sidebar text
                    },
                },
            },
        },
        MuiSelect: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    backgroundColor: "#ffffff",
                    border: "1px solid #e5e7eb",
                    fontSize: "0.8rem",
                    color: "#1f2937",
                    transition: "all 0.2s ease-in-out",
                    "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#e5e7eb",
                    },
                    "&:hover": {
                        boxShadow: "0 2px 6px rgba(0, 0, 0, 0.05)",
                        "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "#d1d5db",
                        },
                    },
                    "&.Mui-focused": {
                        boxShadow: "0 0 0 2px rgba(37, 99, 235, 0.15)",
                        "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "#2563eb",
                        },
                    },
                },
                icon: {
                    color: "#6b7280",
                    transition: "all 0.2s ease-in-out",
                },
            },
        },
        MuiMenuItem: {
            styleOverrides: {
                root: {
                    fontSize: "0.8rem",
                    padding: "8px 16px",
                    color: "#1f2937",
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                        backgroundColor: "rgba(37, 99, 235, 0.08)",
                        color: "#2563eb",
                    },
                    "&.Mui-selected": {
                        backgroundColor: "rgba(37, 99, 235, 0.12)",
                        color: "#2563eb",
                        fontWeight: 500,
                        "&:hover": {
                            backgroundColor: "rgba(37, 99, 235, 0.16)",
                        },
                    },
                },
            },
        },
        MuiMenu: {
            styleOverrides: {
                paper: {
                    backgroundColor: "#ffffff",
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                    marginTop: "4px",
                    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.1)",
                    "& .MuiList-root": {
                        padding: "8px 0",
                    },
                },
            },
        },
        MuiFormControl: {
            styleOverrides: {
                root: {
                    "& .MuiInputLabel-root": {
                        color: "#6b7280",
                        fontSize: "0.8rem",
                        "&.Mui-focused": {
                            color: "#2563eb",
                        },
                        "&.MuiInputLabel-shrink": {
                            transform: "translate(14px, -9px) scale(0.75)",
                        },
                    },
                },
            },
        },
    },
}

// Create themes
export const darkTheme = createTheme(darkThemeOptions)
export const lightTheme = createTheme(lightThemeOptions)

// Default theme (light)
export const theme = lightTheme
