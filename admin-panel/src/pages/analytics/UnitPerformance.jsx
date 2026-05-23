// src/pages/analytics/UnitPerformance.jsx
import React, { useState, useEffect } from 'react';
import { Box, Grid, Alert } from '@mui/material';
import DateRangeFilter from '../../components/DateRangeFilter';
import KPICard from '../../components/KPICard';
import AnalyticsChart from '../../components/AnalyticsChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import analyticsApi from '../../api/analyticsApi';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PeopleIcon from '@mui/icons-material/People';

const UnitPerformance = () => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const [state, setState] = useState({
    comparisonData: [],
    performanceData: [],
    topPerformers: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange]);

  const fetchAnalyticsData = async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const [comparison, performance, topPerformers] = await Promise.all([
        analyticsApi.getUnitComparison(dateRange.startDate, dateRange.endDate),
        analyticsApi.getUnitPerformance(dateRange.startDate, dateRange.endDate),
        analyticsApi.getTopPerformers(dateRange.startDate, dateRange.endDate, 'attendance'),
      ]);

      setState({
        comparisonData: comparison.data || [],
        performanceData: performance.data || [],
        topPerformers: topPerformers.data || [],
        loading: false,
        error: null,
      });
    } catch (error) {
      setState(s => ({
        ...s,
        loading: false,
        error: error.response?.data?.message || 'Failed to load unit performance analytics',
      }));
    }
  };

  if (state.error) {
    return <Alert severity="error">{state.error}</Alert>;
  }

  const topUnit = state.performanceData[0];
  const avgAttendance =
    state.comparisonData.length > 0
      ? (state.comparisonData.reduce((sum, u) => sum + u.attendanceRate, 0) / state.comparisonData.length).toFixed(1)
      : 0;

  return (
    <Box>
      <DateRangeFilter onDateRangeChange={setDateRange} />

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Top Performing Unit"
            value={topUnit?.unitName || 'N/A'}
            color="success"
            icon={EmojiEventsIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Average Attendance"
            value={avgAttendance}
            unit="%"
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Units"
            value={state.comparisonData.length}
            color="warning"
            icon={PeopleIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Top Employee"
            value={state.topPerformers[0]?.empCode || 'N/A'}
            color="info"
          />
        </Grid>
      </Grid>

      {/* Unit Attendance Rate Comparison */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <AnalyticsChart
            data={state.comparisonData}
            type="bar"
            xDataKey="unitName"
            dataKeys={['attendanceRate']}
            title="Unit-wise Attendance Rate Comparison"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Unit Performance Details */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.comparisonData}
            type="bar"
            xDataKey="unitName"
            dataKeys={['sickLeaveCount']}
            title="Sick Leave Count by Unit"
            loading={state.loading}
            height={350}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.comparisonData}
            type="bar"
            xDataKey="unitName"
            dataKeys={['payrollExpense']}
            title="Payroll Expense by Unit"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Unit Performance Table */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <AnalyticsTable
            data={state.comparisonData}
            columns={[
              { field: 'unit', label: 'Unit Code' },
              { field: 'unitName', label: 'Unit Name' },
              { field: 'employeeCount', label: 'Employees', align: 'right' },
              {
                field: 'attendanceRate',
                label: 'Attendance %',
                align: 'right',
                render: (value) => `${value}%`,
              },
              { field: 'sickLeaveCount', label: 'Sick Leaves', align: 'right' },
              {
                field: 'payrollExpense',
                label: 'Payroll Expense',
                align: 'right',
                render: (value) => `₹${value?.toLocaleString?.() || value}`,
              },
            ]}
            title="Detailed Unit Performance"
            loading={state.loading}
            exportFileName="unit_performance"
          />
        </Grid>
      </Grid>

      {/* Top Performers */}
      <AnalyticsTable
        data={state.topPerformers}
        columns={[
          { field: 'empCode', label: 'Employee Code' },
          { field: 'name', label: 'Name' },
          {
            field: 'score',
            label: 'Attendance Score',
            align: 'right',
            render: (value) => `${value}%`,
          },
        ]}
        title="Top 10 Employees by Attendance"
        loading={state.loading}
        exportFileName="top_performers"
      />
    </Box>
  );
};

export default UnitPerformance;
