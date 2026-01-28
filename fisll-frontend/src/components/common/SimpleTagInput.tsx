import React, { useEffect, useState } from "react"
import { WithContext as ReactTags, type Tag } from "react-tag-input"
import { FormControl, Typography, Box, FormHelperText } from "@mui/material"

interface TagInputProps {
    label: string
    value?: string[]
    onChange?: (newTags: string[]) => void
    placeholder?: string
    helperText?: string
    error?: boolean
    maxTags?: number
}

const KeyCodes = {
    comma: 188,
    enter: 13,
    space: 32,
}

const delimiters = [KeyCodes.comma, KeyCodes.enter, KeyCodes.space]

const SimpleTagInput: React.FC<TagInputProps> = ({
    label,
    value = [],
    onChange,
    placeholder,
    helperText,
    error = false,
    maxTags = 99,
}) => {
    const [tags, setTags] = useState<Tag[]>(
        (value ?? []).map((text, index) => ({
            id: index.toString(),
            text,
            className: "",
        }))
    )

    useEffect(() => {
        setTags((value ?? []).map((text, index) => ({
            id: index.toString(),
            text,
            className: "",
        })))
    }, [value])

    const updateTags = (newTags: Tag[]) => {
        setTags(newTags)
        onChange?.(newTags.map((t) => t.text))
    }

    const handleDelete = (i: number) => {
        const newTags = tags.filter((_, index) => index !== i)
        updateTags(newTags)
    }

    const handleAddition = (tag: Tag) => {
        const newTags = [...tags, tag]
        updateTags(newTags)
    }

    const handleDrag = (tag: Tag, currPos: number, newPos: number) => {
        const newTags = tags.slice()
        newTags.splice(currPos, 1)
        newTags.splice(newPos, 0, tag)
        updateTags(newTags)
    }

    return (
        <FormControl fullWidth error={error}>
            <Typography
                variant="caption"
                sx={{
                    color: error ? "#d32f2f" : "#000",
                    fontSize: "0.75rem",
                    fontWeight: 400,
                    lineHeight: 1.66,
                    letterSpacing: "0.03333em",
                    marginBottom: "4px",
                    display: "block",
                    width: "fit-content",
                    position: "relative",
                    top: "13px",
                    left: "10px",
                    backgroundColor: "#fff",
                    zIndex: 9,
                    px: 1,
                }}
            >
                {label}
            </Typography>

            <Box
                sx={{
                    "& .ReactTags__tags": {
                        position: "relative",
                        border: `2px solid ${error ? "#d32f2f" : "#E0E0E0"}`,
                        borderRadius: "10px",
                        minHeight: "50px",
                        padding: "8px 12px",
                        fontSize: "1rem",
                        fontFamily:
                            '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
                        backgroundColor: "#ffffff",
                        "&:hover": {
                            borderColor: error ? "#d32f2f" : "#3b82f6",
                        },
                        "&:focus-within": {
                            borderColor: "#3b82f6",
                            borderWidth: "2px",
                            outline: "none",
                        },
                    },
                    "& .ReactTags__tagInput": {
                        width: "200px",
                        borderRadius: "2px",
                        display: "inline-block",
                    },
                    "& .ReactTags__tagInputField": {
                        height: "31px",
                        margin: "0",
                        fontSize: "1rem",
                        border: "none",
                        outline: "none",
                        padding: "4px",
                        fontFamily:
                            '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
                        backgroundColor: "transparent",
                        minWidth: "120px",
                        "&::placeholder": {
                            color: "#9CA3AF",
                            opacity: 1,
                        },
                    },
                    "& .ReactTags__tag": {
                        border: "1px solid #8B5CF630",
                        borderRadius: "16px",
                        background: "#0f3569",
                        fontSize: "0.75rem",
                        fontWeight: "500",
                        display: "inline-block",
                        padding: "4px 8px",
                        margin: "2px 4px 2px 0",
                        cursor: "move",
                        userSelect: "none",
                        color: "#FFF",
                    },
                    "& .ReactTags__remove": {
                        appearance: "none",
                        background: "transparent",
                        border: "none",
                        padding: "0px",
                        paddingTop: "2px",
                        color: "#e50606",
                        marginLeft: "4px",
                        cursor: "pointer",
                        fontWeight: "bold",
                        fontSize: "14px",
                        "&:hover": {
                            color: "#7C3AED",
                        },
                    },
                    "& .ReactTags__suggestions": {
                        position: "absolute",
                        background: "#ffffff",
                        border: "none",
                        top: "100%",
                        left: "0",
                        width: "100%",
                        borderTop: "none",
                        borderRadius: "0 0 4px 4px",
                        maxHeight: "200px",
                        overflowY: "auto",
                        zIndex: 1000,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                    },
                    "& .ReactTags__activeSuggestion": {
                        backgroundColor: "#8B5CF615",
                        cursor: "pointer",
                    },
                    "& .ReactTags__suggestion": {
                        padding: "8px 12px",
                        cursor: "pointer",
                        fontSize: "0.875rem",
                        "&:hover": {
                            backgroundColor: "#F3F4F6",
                        },
                    },
                }}
            >
                <ReactTags
                    tags={tags}
                    delimiters={delimiters}
                    handleDelete={handleDelete}
                    handleAddition={handleAddition}
                    handleDrag={handleDrag}
                    inputFieldPosition="bottom"
                    autocomplete={false}
                    allowDragDrop
                    allowDeleteFromEmptyInput
                    allowAdditionFromPaste
                    placeholder={placeholder || "Type and press Enter"}
                    maxTags={maxTags}
                    classNames={{
                        tags: "ReactTags__tags",
                        tagInput: "ReactTags__tagInput",
                        tagInputField: "ReactTags__tagInputField",
                        selected: "ReactTags__selected",
                        tag: "ReactTags__tag",
                        remove: "ReactTags__remove",
                        suggestions: "ReactTags__suggestions",
                        activeSuggestion: "ReactTags__activeSuggestion",
                    }}
                />
            </Box>

            <FormHelperText
                sx={{ color: error ? "#d32f2f" : "#6B7280" }}
            >
                {helperText}
            </FormHelperText>
        </FormControl>
    )
}

export default SimpleTagInput
