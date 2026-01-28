import React, { useCallback, useRef, useState } from "react";
import AsyncCreatable from "react-select/async-creatable";
import { StylesConfig, OnChangeValue } from "react-select";
import {
  Box,
  Chip,
  CircularProgress,
  FormControl,
  FormHelperText,
  InputLabel,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

export type OptionType = {
  value: string;
  label: string;
};

export interface TagInputProps {
  fetchOptions: (input: string) => Promise<OptionType[]>;
  label?: string;
  value: OptionType[];
  onChange: (next: OptionType[]) => void;
  onCreate?: (label: string) => Promise<OptionType> | OptionType;
  placeholder?: string;
  debounceMs?: number;
  helperText?: string;
  error?: boolean;
  allowCreate?: boolean;
  defaultOptions?: OptionType[] | boolean;
  classNamePrefix?: string;
}

/**
 * MUI-styled AsyncCreatable tag input (multi) using react-select.
 * Label is handled via MUI InputLabel and will float when focused or when there are values.
 */
export default function TagInput({
  fetchOptions,
  label,
  value,
  onChange,
  onCreate,
  placeholder = "",
  debounceMs = 300,
  helperText,
  error = false,
  allowCreate = true,
  defaultOptions = true,
  classNamePrefix = "tag-select",
}: TagInputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const debounceRef = useRef<number | null>(null);

  // loadOptions for react-select (debounced)
  const loadOptions = useCallback(
    (input: string, callback: (opts: OptionType[]) => void) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(async () => {
        try {
          const opts = await fetchOptions(input || "");
          callback(opts ?? []);
        } catch (err) {
          console.error("Error fetching tag options:", err);
          callback([]);
        }
      }, debounceMs);
    },
    [fetchOptions, debounceMs]
  );

  // create new tag (calls onCreate if provided)
  const handleCreate = useCallback(
    async (label: string) => {
      if (!label || !label.trim()) return;
      const trimmed = label.trim();
      try {
        if (onCreate) {
          const created = await onCreate(trimmed);
          onChange([...(value || []), created]);
        } else {
          const newOption: OptionType = { value: trimmed, label: trimmed };
          onChange([...(value || []), newOption]);
        }
      } catch (err) {
        console.error("Error creating tag:", err);
      } finally {
        setInputValue("");
      }
    },
    [onCreate, onChange, value]
  );

  // react-select styles to mimic MUI OutlinedInput
  const styles: StylesConfig<OptionType, true> = {
    control: (base, state) => ({
      ...base,
      minHeight: 56,
      borderRadius: 8,
      boxShadow: "none",
      borderColor: error
        ? theme.palette.error.main
        : state.isFocused
        ? theme.palette.primary.main
        : theme.palette.divider,
      "&:hover": {
        borderColor: state.isFocused
          ? theme.palette.primary.main
          : theme.palette.text.primary,
      },
      boxSizing: "border-box",
      paddingLeft: 8,
    }),
    placeholder: (base) => ({
      ...base,
      marginLeft: 2,
      marginTop: 2,
    }),
    multiValue: () => ({
      display: "none", // we render chips via MultiValue component below; keep default hidden to avoid duplication
    }),
    valueContainer: (base) => ({
      ...base,
      padding: "6px 6px",
      gap: 6,
      flexWrap: "wrap",
    }),
    input: (base) => ({
      ...base,
      margin: 0,
      padding: 0,
    }),
    menu: (base) => ({
      ...base,
      borderRadius: 8,
      boxShadow: theme.shadows[4],
      zIndex: 1300,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused ? theme.palette.action.hover : undefined,
      color: theme.palette.text.primary,
      padding: "8px 12px",
    }),
    noOptionsMessage: (base) => ({
      ...base,
      color: theme.palette.text.secondary,
      padding: 12,
    }),
    indicatorSeparator: () => ({
      display: "none",
    }),
    singleValue: (base) => ({ ...base }),
  };

  // Custom MultiValue (render as MUI Chip)
  const MultiValue = (props: any) => {
    const data: OptionType = props.data;
    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();
      props.removeProps.onClick();
    };
    return (
      <Chip
        label={data.label}
        onDelete={handleDelete}
        deleteIcon={<CloseIcon fontSize="small" />}
        size="small"
        sx={{ margin: "4px 4px 0 0" }}
      />
    );
  };

  // We also want the chips to display inside the control area (valueContainer).
  // react-select will place our MultiValue components inside valueContainer automatically because isMulti.
  // But because we hid default multiValue style, we render the Chip component.

  // handle change
  const handleChange = (newVal: OnChangeValue<OptionType, true>) => {
    const next = (newVal || []) as OptionType[];
    onChange(next);
    setInputValue("");
  };

  // whether to shrink the InputLabel
  const labelShrunk = focused || (value && value.length > 0) || !!inputValue;

  return (
    <FormControl fullWidth error={error} variant="outlined">
      <InputLabel
        shrink={labelShrunk}
        sx={{
          // position above the control when shrink true; mimic MUI spacing
          transform: labelShrunk ? "translate(0px, 0px) scale(0.75)" : undefined,
          background: theme.palette.background.paper,
          px: labelShrunk ? 0.5 : 0,
          color: error ? theme.palette.error.main : undefined,
          zIndex: 1,
        }}
      >
        {label}
      </InputLabel>

      <Box>
        <AsyncCreatable
          cacheOptions
          defaultOptions={defaultOptions}
          loadOptions={loadOptions}
          isMulti
          value={value}
          onChange={handleChange}
          onCreateOption={allowCreate ? handleCreate : undefined}
          placeholder={labelShrunk ? placeholder : ""}
          inputValue={inputValue}
          onInputChange={(val, { action }) => {
            if (action === "input-change") setInputValue(val);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setInputValue("");
          }}
          styles={styles}
          components={{ MultiValue }}
          formatCreateLabel={(input: string) => `Create tag "${input}"`}
          classNamePrefix={classNamePrefix}
          aria-label="Tags"
          loadingMessage={() => (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 1 }}>
              <CircularProgress size={16} />
              <span>Loading...</span>
            </Box>
          )}
          isValidNewOption={(newOption) =>
            allowCreate && newOption.trim().length > 0 && !value.some(v => v.label.toLowerCase() === newOption.toLowerCase())
          }
          // This prevents Enter/Tab from creating a tag from raw input
          // It will only create when the "Create..." option is selected
          createOptionPosition="first"
        />
      </Box>

      {helperText ? <FormHelperText>{helperText}</FormHelperText> : null}
    </FormControl>
  );
}
