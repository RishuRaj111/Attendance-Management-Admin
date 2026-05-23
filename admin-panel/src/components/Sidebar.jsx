import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Box, Chip, Divider, Typography, List, ListItemButton, ListItemText, Stack } from "@mui/material";
import { NavLink } from "react-router-dom";

export default function Sidebar() {
  const { user } = useContext(AuthContext);
  const role = user?.role || 'admin'; // Default to admin if legacy

  const adminItems = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/attendance/present", label: "Present Today" },
    { to: "/employees", label: "Employees" },
    { to: "/leaves", label: "Leaves" },
    { to: "/salary-structure", label: "Salary Structure" },
    { to: "/leave-policy", label: "Leave Policy" },
    { to: "/payroll", label: "Payroll" },
    { to: "/payslips", label: "Payslips" },
    { to: "/unit-attendance", label: "Unit Attendance" },
    { to: "/units", label: "Units" }
  ];

  const supervisorItems = [
    { to: "/supervisor/dashboard", label: "Dashboard" },
    { to: "/supervisor/employees", label: "My Employees" },
    { to: "/supervisor/apply-leave", label: "Apply Leave" },
    { to: "/supervisor/leave-history", label: "Leave History" }
  ];

  const menuItems = role === 'supervisor' ? supervisorItems : adminItems;

  return (
    <Box
      sx={{
        width: 250,
        background: "linear-gradient(180deg, #151515 0%, #1f1f1f 100%)",
        color: "white",
        p: 3,
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        borderRight: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <Stack spacing={1} mb={3}>
        <Typography variant="h6" fontWeight={600}>
          {role === 'supervisor' ? 'Supervisor Panel' : 'Admin Panel'}
        </Typography>
        <Chip
          label={role === 'supervisor' ? 'Supervisor mode' : 'Administration mode'}
          size="small"
          sx={{
            alignSelf: "flex-start",
            color: "white",
            borderColor: "rgba(255,255,255,0.25)",
          }}
          variant="outlined"
        />
      </Stack>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.1)", mb: 2 }} />

      <List>
        {menuItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            {({ isActive }) => (
              <ListItemButton
                sx={{
                  background: isActive ? "#333" : "transparent",
                  borderRadius: 1,
                  mb: 1,
                  "&:hover": { background: "#333" },
                  py: 1.1,
                }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            )}
          </NavLink>
        ))}
      </List>
    </Box>
  );
}
