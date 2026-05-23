// src/pages/analytics/PayrollAnalytics.jsx
import React, { useState, useEffect } from 'react';
import { Box, Grid, Alert } from '@mui/material';
import DateRangeFilter from '../../components/DateRangeFilter';
import KPICard from '../../components/KPICard';
import AnalyticsChart from '../../components/AnalyticsChart';
import AnalyticsTable from '../../components/AnalyticsTable';
import analyticsApi from '../../api/analyticsApi';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

const PayrollAnalytics = ({ unitCode }) => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const [state, setState] = useState({
    trendData: [],
    componentsData: [],
    budgetData: [],
    summary: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange, unitCode]);

  const fetchAnalyticsData = async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const [trends, components, budget, summary] = await Promise.all([
        analyticsApi.getPayrollTrends(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getPayrollComponents(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getPayrollBudget(dateRange.startDate, dateRange.endDate, unitCode),
        analyticsApi.getPayrollSummary(unitCode),
      ]);

      setState({
        trendData: trends.data || [],
        componentsData: components.data || [],
        budgetData: budget.data || [],
        summary: summary.data || { totalGrossSalary: 0, totalDeductions: 0, totalTax: 0, totalNetSalary: 0 },
        loading: false,
        error: null,
      });
    } catch (error) {
      setState(s => ({
        ...s,
        loading: false,
        error: error.response?.data?.message || 'Failed to load payroll analytics',
      }));
    }
  };

  if (state.error) {
    return <Alert severity="error">{state.error}</Alert>;
  }

  const summary = state.summary || { totalGrossSalary: 0, totalDeductions: 0, totalTax: 0, totalNetSalary: 0 };

  return (
    <Box>
      <DateRangeFilter onDateRangeChange={setDateRange} />

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Gross Salary"
            value={`₹${(summary.totalGrossSalary / 100000).toFixed(1)}L`}
            color="success"
            icon={MonetizationOnIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Deductions"
            value={`₹${(summary.totalDeductions / 1000).toFixed(1)}K`}
            color="error"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Tax"
            value={`₹${(summary.totalTax / 1000).toFixed(1)}K`}
            color="warning"
            icon={TrendingDownIcon}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            label="Total Net Salary"
            value={`₹${(summary.totalNetSalary / 100000).toFixed(1)}L`}
            color="info"
          />
        </Grid>
      </Grid>

      {/* Payroll Trends Chart */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <AnalyticsChart
            data={state.trendData}
            type="line"
            xDataKey="month"
            dataKeys={['grossSalary', 'netSalary', 'deductions']}
            title="Payroll Trends"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Salary Components Pie Chart */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.componentsData}
            type="pie"
            dataKeys={['value']}
            title="Salary Components Distribution"
            loading={state.loading}
            height={350}
          />
        </Grid>

        {/* Unit Budget Bar Chart */}
        <Grid item xs={12} md={6}>
          <AnalyticsChart
            data={state.budgetData.slice(0, 10)}
            type="bar"
            xDataKey="unitName"
            dataKeys={['totalExpense']}
            title="Top 10 Units by Payroll Expense"
            loading={state.loading}
            height={350}
          />
        </Grid>
      </Grid>

      {/* Budget Summary Table */}
      <AnalyticsTable
        data={state.budgetData}
        columns={[
          { field: 'unit', label: 'Unit Code' },
          { field: 'unitName', label: 'Unit Name' },
          { field: 'employeeCount', label: 'Employees', align: 'right' },
          {
            field: 'totalExpense',
            label: 'Total Expense',
            align: 'right',
            render: (value) => `₹${value?.toLocaleString?.() || value}`,
          },
        ]}
        title="Unit Payroll Budget"
        loading={state.loading}
        exportFileName="payroll_budget"
      />
    </Box>
  );
};

export default PayrollAnalytics;
