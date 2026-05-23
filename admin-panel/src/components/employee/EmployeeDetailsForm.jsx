// src/components/employee/EmployeeDetailsForm.jsx
import React, { useState } from "react";
import { Box, TextField, Button, Grid, Typography } from "@mui/material";
import axiosInstance from "../../api/axiosInstance";

export default function EmployeeDetailsForm({ employee, refresh, readOnly = false }) {
  const [form, setForm] = useState(employee);
  const [saving, setSaving] = useState(false);

  const handleChange = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const saveChanges = async () => {
    setSaving(true);
    try {
      await axiosInstance.put(`/api/admin/employee/${employee.id}`, form);
      refresh();
    } catch (err) {
      console.error("Update failed:", err);
    }
    setSaving(false);
  };

  const excludeFields = [
    "id",
    "createdAt",
    "updatedAt",
    "password",
    "device_id",
  ];


  return (
    <Box>
      <Typography variant="h6" mb={2}>
        Employee Details
      </Typography>

      <Grid container spacing={2}>
        {Object.keys(form)
          .filter((key) => !excludeFields.includes(key))
          .map((key) => (
            typeof form[key] !== "object" && (
              <Grid item xs={12} md={6} key={key}>
                <TextField
                  label={key.replace(/_/g, " ").toUpperCase()}
                  fullWidth
                  type={key.includes("date") ? "date" : "text"}
                  InputLabelProps={key.includes("date") ? { shrink: true } : undefined}
                  value={form[key] ?? ""}
                  onChange={(e) => handleChange(key, e.target.value)}
                  disabled={readOnly}
                  InputProps={{
                    readOnly: readOnly
                  }}
                />
              </Grid>
            )
          ))}
      </Grid>

      {!readOnly && (
        <Button
          variant="contained"
          sx={{ mt: 3 }}
          onClick={saveChanges}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      )}
    </Box>
  );
}
