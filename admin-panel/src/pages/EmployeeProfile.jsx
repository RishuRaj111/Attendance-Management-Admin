// src/pages/EmployeeProfile.jsx
import React, { useEffect, useState } from "react";
import { Box, Paper, Typography, CircularProgress,Button } from "@mui/material";
import { useParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";
import { useNavigate } from "react-router-dom";

import EmployeeDetailsForm from "../components/employee/EmployeeDetailsForm";
import EmployeeStatusControl from "../components/employee/EmployeeStatusControl";
import EmployeeDeviceReset from "../components/employee/EmployeeDeviceReset";

export default function EmployeeProfile() {
    const { id } = useParams();
    const [employee, setEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // console.log("Employee ID:", id);
    const fetchEmployee = async () => {
        try {
            const res = await axiosInstance.get(`/api/admin/employee/${id}`);
            setEmployee(res.data.employee);
            //   console.log("Employee Data:", res.data);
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

    return (
        <Box>
            <Typography variant="h5" mb={3}>
                Employee Profile - #{id}
            </Typography>
            <Button
                variant="contained"
                sx={{ mb: 3 }}
                onClick={() => navigate(`/employees/${employee.id}/attendance`)}
            >
                View Monthly Attendance
            </Button>

            <Paper sx={{ p: 3, mb: 3 }}>
                <EmployeeDetailsForm employee={employee} refresh={fetchEmployee} />
            </Paper>

            <Paper sx={{ p: 3, mb: 3 }}>
                <EmployeeStatusControl employee={employee} refresh={fetchEmployee} />
            </Paper>

            <Paper sx={{ p: 3 }}>
                <EmployeeDeviceReset employee={employee} refresh={fetchEmployee} />
            </Paper>
        </Box>
    );
}
