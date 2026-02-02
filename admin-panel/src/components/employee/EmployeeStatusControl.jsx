// src/components/employee/EmployeeStatusControl.jsx
import React, { useState } from "react";
import { Box, Typography, TextField, MenuItem, Button } from "@mui/material";
import axiosInstance from "../../api/axiosInstance";

export default function EmployeeStatusControl({ employee, refresh }) {
  const [status, setStatus] = useState(employee.status ? "true" : "false");
  const [loading, setLoading] = useState(false);

  const updateStatus = async () => {
    setLoading(true);
    try {
      await axiosInstance.patch(`/api/auth/user-status/${employee.id}`, {
        status
      });
      refresh();
    } catch (err) {
      console.error("Status update failed:", err);
    }
    setLoading(false);
  };

  return (
    <Box>
      <Typography variant="h6" mb={2}>
        Account Status
      </Typography>

      <TextField
        select
        label="Status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        sx={{ minWidth: 200 }}
      >
        <MenuItem value="true">Active</MenuItem>
        <MenuItem value="false">Disabled</MenuItem>
      </TextField>

      <Button
        variant="contained"
        sx={{ ml: 2 }}
        onClick={updateStatus}
        disabled={loading}
      >
        {loading ? "Updating..." : "Update Status"}
      </Button>
    </Box>
  );
}
