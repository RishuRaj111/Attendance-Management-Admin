import React, { useState } from "react";
import {
  Box,
  Paper,
  TextField,
  Grid,
  Button,
  Typography,
  Alert,
  MenuItem,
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
    role: "Employee",
    unit_name: "",
    unit_code: "",
    latitude: "",
    longitude: "",
    status: "true",
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const handleSubmit = async () => {
    setErrorMsg("");
    setSuccess(false);

    // basic validation
    if (!form.name || !form.email || !form.phone || !form.password) {
      return setErrorMsg("Please fill all required fields.");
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
      <Typography variant="h5" mb={3}>
        Register New Employee
      </Typography>

      <Paper sx={{ p: 3 }}>
        {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
        {success && <Alert severity="success">Employee registered successfully!</Alert>}

        <Grid container spacing={2} mt={1}>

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
              <MenuItem value="Employee">Employee</MenuItem>
              <MenuItem value="Admin">Admin</MenuItem>
            </TextField>
          </Grid>

          {/* UNIT NAME */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Unit Name"
              fullWidth
              value={form.unit_name}
              onChange={(e) => handleChange("unit_name", e.target.value)}
            />
          </Grid>

          {/* UNIT CODE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Unit Code"
              fullWidth
              value={form.unit_code}
              onChange={(e) => handleChange("unit_code", e.target.value)}
            />
          </Grid>

          {/* LATITUDE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Latitude"
              fullWidth
              value={form.latitude}
              onChange={(e) => handleChange("latitude", e.target.value)}
            />
          </Grid>

          {/* LONGITUDE */}
          <Grid item xs={12} md={6}>
            <TextField
              label="Longitude"
              fullWidth
              value={form.longitude}
              onChange={(e) => handleChange("longitude", e.target.value)}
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
