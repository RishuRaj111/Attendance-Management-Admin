import { Box, Typography, List, ListItemButton, ListItemText } from "@mui/material";
import { NavLink } from "react-router-dom";

export default function Sidebar() {
  const menuItems = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/attendance/present", label: "Present Today" },
    { to: "/employees", label: "Employees" },
    { to: "/unit-attendance", label: "Unit Attendance" }

  ];

  return (
    <Box
      sx={{
        width: 230,
        background: "#1a1a1a",
        color: "white",
        p: 3,
        height: "100vh",
        display: "flex",
        flexDirection: "column"
      }}
    >
      <Typography variant="h6" fontWeight={600} mb={3} >
        Admin Panel
      </Typography>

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
                  "&:hover": { background: "#333" }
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
