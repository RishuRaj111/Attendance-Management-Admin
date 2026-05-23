const { User,Attendance } = require('../models');
const { syncEmployeeLeaveBalances } = require('../utils/leaveUtils');
const { Op } = require('sequelize');

exports.getAllEmployees = async (req, res) => {
  try {
    const { unit, status, search } = req.query;

    // Pagination defaults
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    let whereClause = {
      role: "employee"   // ✅ Only fetch actual employees, not admin
    };

    // Filter by unit
    if (unit) {
      whereClause.unit_code = unit;
    }

    // Filter by status
    if (status === "active") whereClause.status = true;
    if (status === "disabled") whereClause.status = false;

    // Search across multiple fields
    if (search) {
      whereClause = {
        ...whereClause,
        [Op.or]: [
          { name: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { emp_code: { [Op.iLike]: `%${search}%` } },
          { phone: { [Op.iLike]: `%${search}%` } },
          { unit_name: { [Op.iLike]: `%${search}%` } },
          { unit_code: { [Op.iLike]: `%${search}%` } }
        ]
      };
    }

    // Fetch with pagination
    const { rows: employees, count: totalEmployees } = await User.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      order: [['id', 'ASC']],
      offset,
      limit
    });

    return res.json({
      page,
      limit,
      totalEmployees,
      totalPages: Math.ceil(totalEmployees / limit),
      employees,
    });

  } catch (error) {
    console.error("Admin getAllEmployees error:", error);
    res.status(500).json({ message: 'Server error fetching employees' });
  }
};



// Helper: today's date (YYYY-MM-DD)
function getToday() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

exports.getEmployeeDetails = async (req, res) => {
  try {
    const userId = req.params.id;

    // Month/year from query or default to current month
    const month = parseInt(req.query.month) || (new Date().getMonth() + 1);
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const employee = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Security Check: If Supervisor, ensure they have access to this unit
    if (req.user.role === 'supervisor') {
        const allowedUnits = req.user.units || [];
        if (!allowedUnits.includes(employee.unit_code)) {
            return res.status(403).json({ message: "Access denied. Employee belongs to a different unit." });
        }
    }

    // Correct date range
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    const attendance = await Attendance.findAll({
      where: {
        user_id: userId,
        date: { [Op.between]: [start, end] }
      },
      order: [['date', 'ASC']]
    });

    // SUMMARY CALCULATION
    const present = attendance.filter(a => a.status === "Present").length;
    const halfDay = attendance.filter(a => a.status === "Half-day").length;

    const daysInMonth = endDate.getDate();

    const todayDate = getToday();
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    let absent = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;

      // Skip today
      if (dateStr === todayDate) continue;

      // Skip future dates of current month
      if (year === currentYear && month === currentMonth) {
        if (day > new Date().getDate()) continue;
      }

      const exists = attendance.some(a => {
        const attDateStr = a.date.toISOString().split('T')[0];
        return attDateStr === dateStr;
      });

      if (!exists) absent++;
    }

    // Today status
    const todayRecord = attendance.find(a => {
      const attDateStr = a.date.toISOString().split('T')[0];
      return attDateStr === todayDate;
    });

    const todayStatus = todayRecord
      ? (todayRecord.check_out_time ? "Checked out" : "Checked in")
      : "Not Marked";

    return res.json({
      employee,
      month,
      year,
      summary: {
        daysInMonth,
        present,
        absent,
        halfDay
      },
      todayStatus,
      attendance
    });

  } catch (err) {
    console.error("getEmployeeDetails error:", err);
    res.status(500).json({ message: 'Server error fetching employee details' });
  }
};

exports.getTodayAttendance = async (req, res) => {
  try {
    const { unit, status } = req.query;

    const today = new Date().toISOString().split('T')[0];

    // Build employee filter
    let userWhere = {};

    if (unit) {
      userWhere.unit_code = unit;
    }

    // Fetch all employees (filtered by unit if given)
    const employees = await User.findAll({
      where: userWhere,
      attributes: { exclude: ['password'] },
      order: [['id', 'ASC']]
    });

    const userIds = employees.map(e => e.id);

    // Fetch today's attendance for these employees
    const attendanceRows = await Attendance.findAll({
      where: {
        user_id: userIds,
        date: today
      }
    });

    // Build map for quick lookup
    const attendanceMap = {};
    attendanceRows.forEach(a => {
      attendanceMap[a.user_id] = a;
    });

    // Build final response
    const final = employees
      .map(emp => {
        const record = attendanceMap[emp.id];

        let todayStatus = "Not Marked";
        let checkIn = null;
        let checkOut = null;

        if (record) {
          checkIn = record.check_in_time;
          checkOut = record.check_out_time;
          todayStatus = checkOut ? "Checked out" : "Checked in";
        }

        return {
          id: emp.id,
          name: emp.name,
          phone: emp.phone,
          unit_name: emp.unit_name,
          unit_code: emp.unit_code,
          status: emp.status ? "Active" : "Disabled",
          device_id: emp.device_id,
          device_model: emp.device_model,
          todayStatus,
          checkIn,
          checkOut
        };
      })
      .filter(row => {
        // Apply status filter
        if (status === "present") return row.todayStatus !== "Not Marked";
        if (status === "absent") return row.todayStatus === "Not Marked";
        return true;
      });

    return res.json({
      total: final.length,
      employees: final
    });

  } catch (err) {
    console.error("getTodayAttendance error:", err);
    res.status(500).json({ message: 'Server error fetching today attendance' });
  }
};

exports.getMonthlyAttendanceAll = async (req, res) => {
  try {
    const month = parseInt(req.query.month) || (new Date().getMonth() + 1);
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const { unit, status } = req.query;

    // Build user filter
    let userWhere = {};
    if (unit) userWhere.unit_code = unit;

    // Fetch ALL employees for this report
    const employees = await User.findAll({
      where: userWhere,
      attributes: { exclude: ['password'] },
      order: [['id', 'ASC']]
    });

    const userIds = employees.map(e => e.id);

    // Determine month date range
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    // Fetch attendance for ALL employees in this month
    const attendanceRows = await Attendance.findAll({
      where: {
        user_id: userIds,
        date: { [Op.between]: [start, end] }
      },
      order: [['date', 'ASC']]
    });

    // Build attendance map
    const map = {};
    attendanceRows.forEach(a => {
      const day = a.date.toISOString().split('T')[0];
      if (!map[a.user_id]) map[a.user_id] = {};
      map[a.user_id][day] = a;
    });

    // Build final report list
    const result = [];
    const daysInMonth = endDate.getDate();

    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    for (let emp of employees) {
      let present = 0;
      let absent = 0;
      let halfDay = 0;

      // Calendar loop
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

        // Skip future days
        if (year === currentYear && month === currentMonth && d > new Date().getDate()) {
          continue;
        }

        // Skip today (still ongoing)
        if (dateStr === todayStr) continue;

        const dayAttendance = map[emp.id]?.[dateStr];

        if (dayAttendance) {
          if (dayAttendance.status === "Present") present++;
          else if (dayAttendance.status === "Half-day") halfDay++;
          else if (dayAttendance.status === "Absent") absent++;
        } else {
          absent++;
        }
      }

      // Build row
      const row = {
        id: emp.id,
        name: emp.name,
        unit_name: emp.unit_name,
        unit_code: emp.unit_code,
        status: emp.status ? "Active" : "Disabled",
        present,
        absent,
        halfDay
      };

      // Optional filter by present/absent
      if (status === "present" && present === 0) continue;
      if (status === "absent" && absent === 0) continue;

      result.push(row);
    }

    return res.json({
      month,
      year,
      totalEmployees: result.length,
      employees: result
    });

  } catch (err) {
    console.error("getMonthlyAttendanceAll error:", err);
    res.status(500).json({ message: 'Server error fetching monthly attendance' });
  }
};

exports.updateEmployee = async (req, res) => {
  try {
    const userId = req.params.id;

    const employee = await User.findByPk(userId);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    // Extract fields that can be updated
    const {
      name,
      email,
      phone,
      role,
      join_date,
      unit_name,
      unit_code,
      latitude,
      longitude,
      status,
      device_model,
    } = req.body;

    // Update only provided fields (partial update)
    if (name !== undefined) employee.name = name;
    if (email !== undefined) employee.email = email;
    if (phone !== undefined) employee.phone = phone;

    // Allow admin to update role (optional)
    if (role !== undefined) employee.role = role;

    if (join_date !== undefined) employee.join_date = join_date;

    if (unit_name !== undefined) employee.unit_name = unit_name;
    if (unit_code !== undefined) employee.unit_code = unit_code;

    if (latitude !== undefined) employee.latitude = latitude;
    if (longitude !== undefined) employee.longitude = longitude;

    if (status !== undefined) employee.status = status;

    if (device_model !== undefined) employee.device_model = device_model;

    // NOTE: We do NOT update device_id here (only via reset device API)

    await employee.save();
    await syncEmployeeLeaveBalances(employee.id);

    return res.json({
      message: "Employee updated successfully",
      employee
    });

  } catch (err) {
    console.error("updateEmployee error:", err);
    res.status(500).json({ message: "Server error while updating employee" });
  }
};

// GET /api/admin/attendance/today-summary
exports.getTodaySummary = async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    // 1️⃣ Total employees (excluding super admin)
    const totalEmployees = await User.count({
      where: { role: "employee" }
    });

    // 2️⃣ Present today (at least checked-in)
    const presentToday = await Attendance.count({
      where: {
        date: today,
        status: "Present"
      }
    });

    // 3️⃣ Half Day today
    const halfDayToday = await Attendance.count({
      where: {
        date: today,
        status: "Half-day"
      }
    });

    // 4️⃣ Absent today = totalEmployees – present – halfDay
    const absentToday = totalEmployees - presentToday - halfDayToday;

    return res.json({
      totalEmployees,
      presentToday,
      absentToday,
      halfDayToday
    });
  } catch (err) {
    console.error("today-summary error:", err);
    return res.status(500).json({ message: "Server error fetching summary" });
  }
};


// Helper: format Date → YYYY-MM-DD
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

exports.getEmployeeMonthlyAttendance = async (req, res) => {
  try {
    const userId = req.params.id;
    const month = parseInt(req.query.month);
    const year = parseInt(req.query.year);

    if (!month || !year) {
      return res.status(400).json({ message: "Month and year are required" });
    }

    // Validate employee
    const employee = await User.findByPk(userId, {
      attributes: ["id", "name", "unit_name", "unit_code"]
    });

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    // Security Check: If Supervisor, ensure they have access to this unit
    if (req.user.role === 'supervisor') {
        const allowedUnits = req.user.units || []; // Populated by middleware
        console.log(`[DEBUG] Supervisor Access Check: User ${req.user.id} (Units: ${JSON.stringify(allowedUnits)}) trying to access Employee ${employee.id} (Unit: ${employee.unit_code})`);
        
        if (!allowedUnits.includes(employee.unit_code)) {
            return res.status(403).json({ message: "Access denied. Employee belongs to a different unit." });
        }
    }

    // Calculate date range
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0); // last day of month
    const daysInMonth = endDate.getDate();

    const start = formatDate(startDate);
    const end = formatDate(endDate);

    // Fetch attendance for month
    const records = await Attendance.findAll({
      where: {
        user_id: userId,
        date: { [Op.between]: [start, end] }
      },
      order: [["date", "ASC"]]
    });

    // Create a map for quick lookup
    const attendanceMap = {};
    records.forEach(r => {
      attendanceMap[formatDate(new Date(r.date))] = r;
    });

    // Build full month data (Present/Absent)
    let present = 0;
    let absent = 0;
    let halfDay = 0;
    const attendanceList = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const current = new Date(year, month - 1, day);
      const dateKey = formatDate(current);

      if (attendanceMap[dateKey]) {
        const entry = attendanceMap[dateKey];
        attendanceList.push({
          date: dateKey,
          check_in_time: entry.check_in_time,
          check_out_time: entry.check_out_time,
          status: entry.status
        });

        if (entry.status === "Present") present++;
        if (entry.status === "Absent") absent++;
        if (entry.status === "Half-day") halfDay++;

      } else {
        // No attendance record means absent
        attendanceList.push({
          date: dateKey,
          check_in_time: null,
          check_out_time: null,
          status: "Absent"
        });
        absent++;
      }
    }

    return res.json({
      employee,
      month,
      year,
      daysInMonth,
      summary: { present, absent, halfDay },
      attendance: attendanceList
    });

  } catch (err) {
    console.error("getEmployeeMonthlyAttendance error:", err);
    res.status(500).json({ message: "Server error fetching attendance" });
  }
};

exports.getUnitMonthlyAttendance = async (req, res) => {
  try {
    const { unitCode } = req.params;
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({ message: "Month and year required" });
    }

    const daysInMonth = new Date(year, month, 0).getDate();

    // Format dates array (01-12-2025 ...)
    const dates = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const formatted = `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
      dates.push(formatted);
    }

    // 1. Fetch all employees in that unit
    const employees = await User.findAll({
      where: { unit_code: unitCode, role: "employee" },
      attributes: ["id", "name"],
      order: [["name", "ASC"]]
    });

    // 2. Create matrix for each employee
    const attendanceMatrix = [];

    for (let emp of employees) {
      const row = {
        name: emp.name,
        attendance: []
      };

      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month - 1, day);

        const record = await Attendance.findOne({
          where: {
            user_id: emp.id,
            date: date
          }
        });

        if (!record) {
          row.attendance.push("a");       // Absent
        } else {
          row.attendance.push("p");       // Present
        }
      }

      attendanceMatrix.push(row);
    }

    return res.json({
      unit: unitCode,
      month: Number(month),
      year: Number(year),
      daysInMonth,
      dates,
      employees: attendanceMatrix
    });

  } catch (err) {
    console.log("unit monthly attendance error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
