import api from "./axiosInstance";

export const fetchEmployees = (params = {}) => {
  const searchParams = new URLSearchParams({ limit: "200", page: "1" });
  if (params.unit) searchParams.set("unit", params.unit);
  if (params.search) searchParams.set("search", params.search);
  return api.get(`/api/admin/employees?${searchParams.toString()}`);
};

export const fetchUnits = () => api.get("/api/admin/units");

export const fetchLeaveMy = (employeeId) =>
  api.get(employeeId ? `/api/leave/my?employee_id=${employeeId}` : "/api/leave/my");

export const fetchLeaveBalance = (employeeId) =>
  api.get(employeeId ? `/api/leave/balance?employee_id=${employeeId}` : "/api/leave/balance");

export const applyLeave = (payload) => api.post("/api/leave/apply", payload);
export const approveLeave = (payload) => api.put("/api/leave/approve", payload);

export const fetchSalary = (employeeId) => api.get(`/api/salary/${employeeId}`);
export const updateSalary = (employeeId, payload) => api.put(`/api/salary/${employeeId}`, payload);

export const fetchLeavePolicies = (unitCode) =>
  api.get(`/api/admin/leave-policy${unitCode ? `?unit_code=${encodeURIComponent(unitCode)}` : ""}`);
export const saveLeavePolicies = (payload) => api.put("/api/admin/leave-policy", payload);
export const fetchLeaveBreakdown = (employeeId) =>
  api.get(`/api/admin/leave-policy/breakdown?employee_id=${employeeId}`);
export const addLeaveCredit = (payload) => api.post("/api/admin/leave-policy/credit", payload);

export const generatePayroll = (payload) => api.post("/api/payroll/generate", payload);
export const runPayroll = (payload) => api.post("/api/payroll/run", payload);

export const fetchPayslip = (employeeId, month, year) =>
  api.get(`/api/payslip/${employeeId}?month=${month}&year=${year}`);

export const sendPayslip = (payload) => api.post("/api/payslip/send", payload);
