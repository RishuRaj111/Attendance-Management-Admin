// src/pages/analytics/LeaveAnalytics.jsx
import React, { useState, useEffect } from 'react';
import { Box, Grid, Alert } from '@mui/material';
import DateRangeFilter from '../../components/DateRangeFilter';
import KPICard from '../../components/KPICard';
import AnalyticsChart from '../../components/AnalyticsChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import analyticsApi from '../../api/analyticsApi';
import EventNoteIcon from '@mui/icons-material/EventNote';
import AssignmentIcon from '@mui/icons-material/Assignment';

const LeaveAnalytics = ({ unitCode }) => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const [state, setState] = useState({
    leaveUsageData: [],
    leaveTrendsData: [],
    leaveBalanceData: [],
    utilizationRate: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange, unitCode]);

  const fetchAnalyticsData = async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const [usage, trends, balances, utilization] = await Promise.all([
        analyticsApi.getLeaveUsage(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getLeaveTrends(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getLeaveBalanceSummary(unitCode),
        analyticsApi.getLeaveUtilization(dateRange.startDate, dateRange.endDate, unitCode),
      ]);

      setState({
        leaveUsageData: usage.data || [],
        leaveTrendsData: trends.data || [],
        leaveBalanceData: balances.data || [],
        utilizationRate: utilization.data || { utilizationRate: 0 },
        loading: false,
        error: null,
      });
    } catch (error) {
      setState(s => ({
        ...s,
        loading: false,
        error: error.response?.data?.message || 'Failed to load leave analytics',
      }));
    }
  };

  if (state.error) {
    return <Alert severity="error">{state.error}</Alert>;
  }

  const totalLeaveRequests = state.leaveUsageData.reduce((sum, item) => sum + item.count, 0);

  return (
    <Box>
      <DateRangeFilter onDateRangeChange={setDateRange} />

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Utilization Rate"
            value={state.utilizationRate?.utilizationRate || 0}
            unit="%"
            color="info"
            icon={EventNoteIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Leave Requests"
            value={totalLeaveRequests}
            color="success"
            icon={AssignmentIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Allocated Days"
            value={state.utilizationRate?.metrics?.totalAllocated || 0}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Used Days"
            value={state.utilizationRate?.metrics?.totalUsed || 0}
            color="error"
          />
        </Grid>
      </Grid>

      {/* Leave Usage Pie Chart */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.leaveUsageData}
            type="pie"
            dataKeys={['count']}
            title="Leave Type Distribution"
            loading={state.loading}
            height={350}
          />
        </Grid>

        {/* Leave Trends Line Chart */}
        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.leaveTrendsData}
            type="line"
            xDataKey="month"
            dataKeys={['count']}
            title="Monthly Leave Trends"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Leave Balance Table */}
      <AnalyticsTable
        data={state.leaveBalanceData}
        columns={[
          { field: 'empCode', label: 'Employee Code' },
          { field: 'employeeName', label: 'Name' },
          { field: 'leaveType', label: 'Leave Type' },
          { field: 'remainingDays', label: 'Remaining Days', align: 'right' },
        ]}
        title="Leave Balance Summary"
        loading={state.loading}
        exportFileName="leave_balance"
      />
    </Box>
  );
};

export default LeaveAnalytics;
