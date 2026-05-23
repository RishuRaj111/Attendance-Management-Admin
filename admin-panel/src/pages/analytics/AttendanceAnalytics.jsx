// src/pages/analytics/AttendanceAnalytics.jsx
import React, { useState, useEffect } from 'react';
import { Box, Grid, Stack, Alert } from '@mui/material';
import DateRangeFilter from '../../components/DateRangeFilter';
import KPICard from '../../components/KPICard';
import AnalyticsChart from '../../components/AnalyticsChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import analyticsApi from '../../api/analyticsApi';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import GroupIcon from '@mui/icons-material/Group';

const AttendanceAnalytics = ({ unitCode }) => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const [state, setState] = useState({
    trendData: [],
    lateArrivalsData: [],
    overtimeData: [],
    attendanceRate: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange, unitCode]);

  const fetchAnalyticsData = async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const [trends, lateArrivals, overtime, rate] = await Promise.all([
        analyticsApi.getAttendanceTrends(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getLateArrivals(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getOvertime(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getAttendanceRate(dateRange.startDate, dateRange.endDate, unitCode),
      ]);

      setState({
        trendData: trends.data || [],
        lateArrivalsData: lateArrivals.data || [],
        overtimeData: overtime.data || [],
        attendanceRate: rate.data || { attendanceRate: 0, metrics: {} },
        loading: false,
        error: null,
      });
    } catch (error) {
      setState(s => ({
        ...s,
        loading: false,
        error: error.response?.data?.message || 'Failed to load attendance analytics',
      }));
    }
  };

  if (state.error) {
    return <Alert severity="error">{state.error}</Alert>;
  }

  const metrics = state.attendanceRate?.metrics || { present: 0, absent: 0, halfDay: 0, total: 0 };

  return (
    <Box>
      <DateRangeFilter onDateRangeChange={setDateRange} />

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Attendance Rate"
            value={state.attendanceRate?.attendanceRate || 0}
            unit="%"
            color="success"
            icon={TrendingUpIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Present Today"
            value={metrics.present || 0}
            color="info"
            icon={GroupIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Absent Today"
            value={metrics.absent || 0}
            color="error"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Half Days"
            value={metrics.halfDay || 0}
            color="warning"
            icon={AccessTimeIcon}
          />
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <AnalyticsChart
            data={state.trendData}
            type="line"
            xDataKey="date"
            dataKeys={['Present', 'Absent', 'HalfDay']}
            title="Attendance Trend (Last 30 Days)"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Late Arrivals Chart */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <AnalyticsChart
            data={state.lateArrivalsData.slice(0, 10)}
            type="bar"
            xDataKey="empCode"
            dataKeys={['count']}
            title="Top 10 Late Arrivals"
            loading={state.loading}
            height={300}
          />
        </Grid>
      </Grid>

      {/* Overtime Data Table */}
      <AnalyticsTable
        data={state.overtimeData}
        columns={[
          { field: 'empCode', label: 'Employee Code' },
          { field: 'name', label: 'Name' },
          { field: 'totalOvertimeHours', label: 'Total Overtime Hours', align: 'right' },
          { field: 'daysWithOvertime', label: 'Days with Overtime', align: 'right' },
          { field: 'avgOvertimeHours', label: 'Avg Overtime/Day', align: 'right' },
        ]}
        title="Overtime Summary"
        loading={state.loading}
        exportFileName="attendance_overtime"
      />
    </Box>
  );
};

export default AttendanceAnalytics;
