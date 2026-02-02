import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import { Box, Grid, Paper, Typography, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router-dom";


export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const loadSummary = async () => {
    try {
      const res = await api.get("/api/admin/attendance/today-summary");
      setSummary(res.data);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading)
    return (
      <Box textAlign="center" p={5}>
        <CircularProgress />
      </Box>
    );

return (
  <Box>
    <Typography variant="h4" mb={3}>Attendance Overview</Typography>

    <Grid container spacing={3}>
      {Object.entries(summary).map(([key, value]) => {
        
        // decide what happens when the box is clicked
        const handleClick = () => {
          if (key === "presentToday") {
            navigate("/attendance/present");
          }
          // you can add more routes later:
          // if (key === "absentToday") navigate("/attendance/absent");
        };

        return (
          <Grid item xs={12} md={3} key={key}>
            <Paper
              sx={{
                p: 3,
                textAlign: "center",
                cursor: key === "present Today" ? "pointer" : "default",
                transition: "0.2s",
                "&:hover": {
                  transform: key === "presentToday" ? "scale(1.03)" : "none",
                },
              }}
              onClick={handleClick}
            >
              <Typography variant="h6">
                {key.replace(/([A-Z])/g, " $1")}
              </Typography>

              <Typography variant="h3" mt={1}>
                {value}
              </Typography>
            </Paper>
          </Grid>
        );
      })}
    </Grid>
  </Box>
);

}
