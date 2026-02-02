import { Box } from "@mui/material";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

// CHANGE THIS VALUE TO ANY PERCENTAGE YOU WANT
const SIDEBAR_WIDTH = "18%";  // Try 15%, 20%, etc.

export default function AdminLayout({ children }) {
  return (
    <Box sx={{ display: "flex", height: "100vh", overflow: "hidden" }}>

      {/* FIXED SIDEBAR (percentage-based width) */}
      <Box
        sx={{
          width: SIDEBAR_WIDTH,
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          bgcolor: "#1a1a1a",
          color: "white",
          zIndex: 1000,
        }}
      >
        <Sidebar />
      </Box>

      {/* MAIN AREA (takes remaining width automatically) */}
      <Box
        sx={{
          marginLeft: SIDEBAR_WIDTH,   // SHIFT CONTENT RIGHT
          width: `calc(100% - ${SIDEBAR_WIDTH})`,
          display: "flex",
          flexDirection: "column",
          height: "100vh",
        }}
      >

        {/* TOPBAR */}
        <Box sx={{ flexShrink: 0 }}>
          <Topbar />
        </Box>

        {/* SCROLLABLE CONTENT */}
        <Box
          sx={{
            flexGrow: 1,
            overflowY: "auto",
            p: 3,
          }}
        >
          {children}
        </Box>

      </Box>

    </Box>
  );
}
