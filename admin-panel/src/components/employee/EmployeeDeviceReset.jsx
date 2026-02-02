// src/components/employee/EmployeeDeviceReset.jsx
import React, { useState } from "react";
import { Box, Typography, Button } from "@mui/material";
import axiosInstance from "../../api/axiosInstance";

export default function EmployeeDeviceReset({ employee, refresh }) {
  const [loading, setLoading] = useState(false);

  const resetDevice = async () => {
    if (!window.confirm("Reset device access? Employee can Login now to change the device.")) {
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.patch(`/api/auth/reset-device/${employee.id}`);
      refresh();
    } catch (err) {
      console.error("Device reset failed:", err);
    }
    setLoading(false);
  };

  return (
    <Box>
      <Typography variant="h6" mb={2}>
        Registered Device
      </Typography>

      <Typography><strong>Device ID:</strong> {employee.device_id || "None"}</Typography>
      <Typography><strong>Model:</strong> {employee.device_model || "Unknown"}</Typography>

      <Button
        variant="contained"
        color="error"
        sx={{ mt: 2 }}
        onClick={resetDevice}
        disabled={loading}
      >
        {loading ? "Resetting..." : "Reset Device"}
      </Button>
    </Box>
  );
}
