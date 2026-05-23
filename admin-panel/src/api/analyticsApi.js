// src/api/analyticsApi.js
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/analytics';

const analyticsApi = {
  // Attendance Analytics
  getAttendanceTrends: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/attendance/trends`, { params });
  },

  getLateArrivals: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/attendance/late-arrivals`, { params });
  },

  getOvertime: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/attendance/overtime`, { params });
  },

  getAttendanceRate: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/attendance/rate`, { params });
  },

  getAttendanceHeatmap: (startDate, endDate, employeeId = null, unitCode = null) => {
    const params = { startDate, endDate };
    if (employeeId) params.employeeId = employeeId;
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/attendance/heatmap`, { params });
  },

  // Leave Analytics
  getLeaveUsage: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/leave/usage`, { params });
  },

  getLeaveTrends: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/leave/trends`, { params });
  },

  getLeaveBalanceSummary: (unitCode = null) => {
    const params = {};
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/leave/balance-summary`, { params });
  },

  getLeaveUtilization: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/leave/utilization`, { params });
  },

  // Payroll Analytics
  getPayrollTrends: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/payroll/trends`, { params });
  },

  getPayrollComponents: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/payroll/components`, { params });
  },

  getPayrollBudget: (startDate, endDate, unitCode = null) => {
    const params = { startDate, endDate };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/payroll/budget`, { params });
  },

  getPayrollSummary: (unitCode = null) => {
    const params = {};
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/payroll/summary`, { params });
  },

  // Unit/Department Performance
  getUnitComparison: (startDate, endDate) => {
    const params = { startDate, endDate };
    return axios.get(`${API_BASE_URL}/unit/comparison`, { params });
  },

  getUnitPerformance: (startDate, endDate) => {
    const params = { startDate, endDate };
    return axios.get(`${API_BASE_URL}/unit/performance`, { params });
  },

  getTopPerformers: (startDate, endDate, metric = 'attendance', unitCode = null) => {
    const params = { startDate, endDate, metric };
    if (unitCode) params.unitCode = unitCode;
    return axios.get(`${API_BASE_URL}/employee/top-performers`, { params });
  },
};

export default analyticsApi;
