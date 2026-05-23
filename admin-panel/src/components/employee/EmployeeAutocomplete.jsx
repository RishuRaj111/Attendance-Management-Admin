import { useEffect, useMemo, useState } from "react";
import { Autocomplete, CircularProgress, TextField } from "@mui/material";
import { fetchEmployees } from "../../api/hrmsApi";
import { ALL_EMPLOYEES_OPTION } from "./employeeOptions";

const formatEmployeeLabel = (employee) => {
  if (!employee) return "";
  if (employee.__all) return "All Employees";
  const suffix = employee.emp_code || employee.email || employee.phone || "";
  return suffix ? `${employee.name} (${suffix})` : employee.name;
};

export default function EmployeeAutocomplete({
  label = "Employee",
  value,
  onChange,
  unit,
  disabled = false,
  allowAllEmployees = false,
  helperText,
  placeholder,
}) {
  const [options, setOptions] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedValue = useMemo(() => {
    if (!value) return null;
    if (value.__all) return ALL_EMPLOYEES_OPTION;
    return value;
  }, [value]);

  useEffect(() => {
    setInputValue(selectedValue ? formatEmployeeLabel(selectedValue) : "");
  }, [selectedValue]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const query = inputValue.trim();

      if (!query && !selectedValue) {
        setOptions(allowAllEmployees ? [ALL_EMPLOYEES_OPTION] : []);
        return;
      }

      if (query.length < 1 && selectedValue) {
        setOptions(allowAllEmployees ? [ALL_EMPLOYEES_OPTION, selectedValue] : [selectedValue]);
        return;
      }

      setLoading(true);
      try {
        const res = await fetchEmployees({
          search: query,
          unit,
        });

        let list = res.data.employees || [];
        if (allowAllEmployees) {
          list = [ALL_EMPLOYEES_OPTION, ...list];
        }
        if (selectedValue && !list.some((item) => String(item.id) === String(selectedValue.id))) {
          list = [selectedValue, ...list];
        }

        if (active) {
          setOptions(list);
        }
      } catch {
        if (active) {
          setOptions(allowAllEmployees && !selectedValue ? [ALL_EMPLOYEES_OPTION] : selectedValue ? [selectedValue] : []);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [allowAllEmployees, inputValue, selectedValue, unit]);

  return (
    <Autocomplete
      disabled={disabled}
      options={options}
      value={selectedValue}
      inputValue={inputValue}
      loading={loading}
      fullWidth
      isOptionEqualToValue={(option, currentValue) => String(option.id) === String(currentValue.id)}
      getOptionLabel={(option) => formatEmployeeLabel(option)}
      onChange={(event, newValue) => {
        if (newValue && newValue.__all) {
          onChange(ALL_EMPLOYEES_OPTION);
          return;
        }
        onChange(newValue || null);
      }}
      onInputChange={(event, newInputValue, reason) => {
        if (reason === "reset") return;
        setInputValue(newInputValue);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={18} sx={{ mr: 1 }} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
