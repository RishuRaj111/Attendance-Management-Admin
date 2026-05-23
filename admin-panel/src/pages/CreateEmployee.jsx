import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  TextField,
  Grid,
  Button,
  Typography,
  Alert,
  MenuItem,
  Stack,
  Chip,
  Divider,
} from "@mui/material";
import axiosInstance from "../api/axiosInstance";
import { useNavigate } from "react-router-dom";

export default function CreateEmployee() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    emp_code: "",
    phone: "",
    password: "",
    role: "employee",
    join_date: new Date().toISOString().split("T")[0],
    unit_name: "",
    unit_code: "",
    latitude: "",
    longitude: "",
    status: "true",
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);
  const [units, setUnits] = useState([]);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const res = await axiosInstance.get("/api/admin/units");
        setUnits(res.data.units || []);
      } catch (err) {
        console.error("Failed to load units", err);
      }
    };
    fetchUnits();
  }, []);

  const handleUnitChange = (e) => {
    const selectedCode = e.target.value;
    const selectedUnit = units.find(u => u.code === selectedCode);

    if (selectedUnit) {
      setForm({
        ...form,
        unit_name: selectedUnit.name,
        unit_code: selectedUnit.code,
        latitude: selectedUnit.latitude,
        longitude: selectedUnit.longitude
      });
    } else {
      setForm({ ...form, unit_code: selectedCode });
    }
  };

  const handleChange = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const handleSubmit = async () => {
    setErrorMsg("");
    setSuccess(false);

    // basic validation
    if (!form.name || !form.email || !form.phone || !form.password || !form.unit_name) {
      return setErrorMsg("Please fill all required fields, including Unit.");
    }

    setLoading(true);

    try {
      const res = await axiosInstance.post(
        "/api/auth/register-employee",
        form
      );

      setSuccess(true);

      setTimeout(() => navigate("/employees"), 1200);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    }

    setLoading(false);
  };

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h5">Register New Employee</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label="Employee onboarding" color="primary" variant="outlined" />
          <Chip label="Attendance ready" variant="outlined" />
          <Chip label="Unit linked" variant="outlined" />
        </Stack>
      </Stack>

      <Paper sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary">
          Create a new employee record and bind it to a unit location in one step.
        </Typography>

        <Divider sx={{ my: 2 }} />

        {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>Employee registered successfully!</Alert>}

        <Grid container spacing={2}>

          {/* NAME */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Full Name"
              fullWidth
              required
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          </Grid>

          {/* EMAIL */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Email"
              fullWidth
              required
              type="email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </Grid>

          {/* EMPLOYEE CODE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Employee Code"
              fullWidth
              value={form.emp_code}
              onChange={(e) => handleChange("emp_code", e.target.value)}
            />
          </Grid>

          {/* PHONE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Phone"
              fullWidth
              required
              value={form.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
            />
          </Grid>

          {/* PASSWORD */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Password"
              type="password"
              fullWidth
              required
              value={form.password}
              onChange={(e) => handleChange("password", e.target.value)}
            />
          </Grid>

          {/* ROLE */}
          <Grid item xs={12} md={6}>
            <TextField
              select
              label="Role"
              fullWidth
              value={form.role}
              onChange={(e) => handleChange("role", e.target.value)}
            >
              <MenuItem value="employee">Employee</MenuItem>
              <MenuItem value="supervisor">Supervisor</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </TextField>
          </Grid>

          {/* JOIN DATE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Join Date"
              type="date"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={form.join_date}
              onChange={(e) => handleChange("join_date", e.target.value)}
            />
          </Grid>

          {/* UNIT SELECTION */}
          <Grid item xs={12} md={6}>
            <TextField
              select
              label="Select Unit Code"
              fullWidth
              required
              value={form.unit_code}
              onChange={handleUnitChange}
            >
              {units.map(u => (
                <MenuItem key={u.id} value={u.code}>{u.code} ({u.name})</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* UNIT CODE (Read Only) */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Unit Code"
              fullWidth
              disabled
              value={form.unit_code}
            />
          </Grid>

          {/* LATITUDE (Read Only) */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Latitude"
              fullWidth
              disabled
              value={form.latitude}
            />
          </Grid>

          {/* LONGITUDE (Read Only) */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Longitude"
              fullWidth
              disabled
              value={form.longitude}
            />
          </Grid>

          {/* STATUS */}
          <Grid item xs={12} md={6}>
            <TextField
              select
              label="Status"
              fullWidth
              value={form.status}
              onChange={(e) => handleChange("status", e.target.value)}
            >
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Disabled</MenuItem>
            </TextField>
          </Grid>

        </Grid>

        <Button
          variant="contained"
          size="large"
          sx={{ mt: 3 }}
          fullWidth
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Registering..." : "Register Employee"}
        </Button>
      </Paper>
    </Box>
  );
}
