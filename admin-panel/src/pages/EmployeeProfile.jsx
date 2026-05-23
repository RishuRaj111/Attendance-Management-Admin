// src/pages/EmployeeProfile.jsx
import React, { useEffect, useState } from "react";
import { Alert, Avatar, Box, Button, Chip, CircularProgress, Divider, Paper, Stack, Typography } from "@mui/material";
import { useParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import { useNavigate } from "react-router-dom";

import EmployeeDetailsForm from "../components/employee/EmployeeDetailsForm";
import EmployeeStatusControl from "../components/employee/EmployeeStatusControl";
import EmployeeDeviceReset from "../components/employee/EmployeeDeviceReset";
import ManageSupervisorUnits from "../components/ManageSupervisorUnits";

import { AuthContext } from "../context/AuthContext";

export default function EmployeeProfile() {
    const { id } = useParams();
    const [employee, setEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const fetchEmployee = async () => {
        try {
            const res = await axiosInstance.get(`/api/admin/employee/${id}`);
            setEmployee(res.data.employee);
        } catch (err) {
            console.error("Error fetching employee:", err);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchEmployee();
    }, []);

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" mt={5}>
                <CircularProgress />
            </Box>
        );
    }

    if (!employee) {
        return (
            <Alert severity="error">
                Employee profile could not be loaded.
            </Alert>
        );
    }

    // Auth context
    const { user } = React.useContext(AuthContext);
    const isSupervisor = user?.role === 'supervisor';

    return (
        <Box>
            <Paper sx={{ p: 3, mb: 3 }}>
                <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                        <Avatar sx={{ width: 56, height: 56 }}>
                            {employee.name?.[0] || "E"}
                        </Avatar>
                        <Box>
                            <Typography variant="h5">
                                {employee.name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Employee Profile - #{employee.id}
                            </Typography>
                        </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                        <Chip label={employee.role || "employee"} color="primary" variant="outlined" />
                        <Chip label={employee.status || "active"} color="success" variant="outlined" />
                        <Chip label={employee.unit_name || employee.unit_code || "No unit"} variant="outlined" />
                    </Stack>
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                    <Button
                        variant="contained"
                        onClick={() => navigate(`/employees/${employee.id}/attendance`)}
                    >
                        View Monthly Attendance
                    </Button>
                </Stack>
            </Paper>

            <Paper sx={{ p: 3, mb: 3 }}>
                <EmployeeDetailsForm employee={employee} refresh={fetchEmployee} readOnly={isSupervisor} />
            </Paper>

            {!isSupervisor && (
                <>
                    <Paper sx={{ p: 3, mb: 3 }}>
                        <EmployeeStatusControl employee={employee} refresh={fetchEmployee} />
                    </Paper>

                    <Paper sx={{ p: 3 }}>
                        <EmployeeDeviceReset employee={employee} refresh={fetchEmployee} />
                    </Paper>
                </>
            )}

            {employee.role === 'supervisor' && (
                <ManageSupervisorUnits supervisorId={employee.id} />
            )}
        </Box>
    );
}
