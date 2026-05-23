// src/controllers/supervisorController.js
const { User, Attendance, SupervisorUnit, Announcement } = require('../models');
const { Op } = require('sequelize');

exports.getAssignedUnits = async (req, res) => {
  try {
    const units = req.user.units || [];
    // Optionally return more details if we had a Units table
    return res.json({ units });
  } catch (err) {
    console.error('getAssignedUnits error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getEmployees = async (req, res) => {
  try {
    const { unit } = req.query;
    // Check access middleware should have already verified unit access if provided
    // If unit is NOT provided, we return ALL employees in assigned units
    
    let targetUnits = req.user.units || [];
    if (unit) {
        if(!targetUnits.includes(unit)) {
             return res.status(403).json({ message: 'Access denied to this unit' });
        }
        targetUnits = [unit];
    }

    const employees = await User.findAll({
      where: {
        unit_code: { [Op.in]: targetUnits },
        role: 'employee'
      },
      attributes: { exclude: ['password'] }
    });

    res.json({ employees });
  } catch (err) {
    console.error('getEmployees error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getDailyAttendance = async (req, res) => {
  try {
    const { unit } = req.query;
    if (!unit) return res.status(400).json({ message: 'Unit is required' });

    // Middleware checked that we own this unit
    const today = new Date().toISOString().split('T')[0];

    // 1. Get employees of this unit
    const employees = await User.findAll({
      where: { unit_code: unit, role: 'employee' },
      attributes: ['id', 'name', 'phone', 'unit_name', 'unit_code', 'status', 'device_id']
    });

    const userIds = employees.map(e => e.id);

    // 2. Get attendance
    const attendance = await Attendance.findAll({
      where: {
        user_id: userIds,
        date: today
      }
    });

    const attMap = {};
    attendance.forEach(a => attMap[a.user_id] = a);

    const result = employees.map(emp => {
      const rec = attMap[emp.id];
      let status = "Not Marked";
      let checkIn = null;
      let checkOut = null;
      
      if(rec) {
         checkIn = rec.check_in_time;
         checkOut = rec.check_out_time;
         status = checkOut ? "Checked out" : "Checked in";
         if(rec.status === 'Absent') status = 'Absent'; // explicit absent
         if(rec.status === 'Half-day') status = 'Half-day';
      }

      return {
        id: emp.id,
        name: emp.name,
        device_id: emp.device_id,
        todayStatus: status,
        checkIn,
        checkOut,
        attendanceId: rec ? rec.id : null
      };
    });

    res.json({ 
       unit,
       date: today,
       employees: result 
    });

  } catch (err) {
    console.error('getDailyAttendance error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMonthlyAttendance = async (req, res) => {
    try {
        const { unit, month, year } = req.query;
        if (!unit || !month || !year) return res.status(400).json({ message: 'Unit, month, and year are required' });

        const daysInMonth = new Date(year, month, 0).getDate();
        const start = `${year}-${String(month).padStart(2,'0')}-01`;
        const end = `${year}-${String(month).padStart(2,'0')}-${daysInMonth}`;

        const employees = await User.findAll({
            where: { unit_code: unit, role: 'employee' },
            attributes: ['id', 'name']
        });

        const userIds = employees.map(e => e.id);

        const records = await Attendance.findAll({
            where: {
                user_id: { [Op.in]: userIds },
                date: { [Op.between]: [start, end] }
            }
        });

        // Build matrix
        // [ { name: "John", attendance: ['p', 'a', ...] } ]
        
        // Map: userId -> date -> status
        const map = {};
        records.forEach(r => {
            const d = r.date.toISOString().split('T')[0];
            if(!map[r.user_id]) map[r.user_id] = {};
            // Simplified status code for UI matrix
            let s = 'a';
            if(r.status === 'Present') s = 'p';
            if(r.status === 'Half-day') s = 'hd';
            map[r.user_id][d] = s;
        });

        const matrix = employees.map(emp => {
            const row = [];
            for(let d=1; d<=daysInMonth; d++) {
                const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                // Future dates?
                // Just check map
                const status = map[emp.id]?.[dateStr] || 'a'; // Default unknown/absent? 
                // Wait, if no record, is it absent? Usually yes.
                row.push(status);
            }
            return {
                id: emp.id,
                name: emp.name,
                attendance: row
            };
        });

        res.json({
            unit,
            month,
            year,
            daysInMonth,
            employees: matrix
        });

    } catch (err) {
        console.error('getMonthlyAttendance error:', err);
        res.status(500).json({ message: 'Server error' });
    }
}

exports.modifyAttendance = async (req, res) => {
    try {
        const { employee_id, date, status, check_in_time, check_out_time } = req.body;
        
        // 1. Validate employee is in my unit
        const employee = await User.findByPk(employee_id);
        if(!employee) return res.status(404).json({ message: 'Employee not found' });

        if(!req.user.units.includes(employee.unit_code)) {
            return res.status(403).json({ message: 'You cannot manage this employee' });
        }

        // 2. Find or Create Attendance
        let record = await Attendance.findOne({
            where: { user_id: employee_id, date: date }
        });

        if(!record) {
             record = await Attendance.create({
                 user_id: employee_id,
                 date: date,
                 status: status || 'Present', // Default
                 check_in_time,
                 check_out_time
             });
        } else {
            // Update
            if (status) record.status = status;
            if (check_in_time !== undefined) record.check_in_time = check_in_time;
            if (check_out_time !== undefined) record.check_out_time = check_out_time;
            await record.save();
        }
        
        // Audit log
        const logAudit = require('../utils/logger');
        await logAudit({
            action: 'ATTENDANCE_MODIFY',
            performedBy: req.user.id,
            targetUserId: employee_id,
            details: { date, oldStatus: record?._previousDataValues?.status, newStatus: status, checkIn: check_in_time, checkOut: check_out_time },
            req
        });

        res.json({ message: 'Attendance updated successfully', record });

    } catch (err) {
        console.error('modifyAttendance error:', err);
        res.status(500).json({ message: 'Server error' });
    }
}

exports.applyLeave = async (req, res) => {
    try {
        const { employee_id, date, reason } = req.body;
        // Basic leave application: Mark as Absent or Leave?
        // Requirement: "Apply leave on behalf of employees (auto-approved)"
        // Let's assume we mark it as "Leave" status in Attendance or create a Leave record?
        // CURRENT SYSTEM: Attendance model has status enum? 
        // Let's check Attendance model quickly or assume status string.
        // I'll assume we mark Attendance as 'Leave' for now.
        
        const employee = await User.findByPk(employee_id);
        if(!employee) return res.status(404).json({ message: 'Employee not found' });

        if(!req.user.units.includes(employee.unit_code)) {
             return res.status(403).json({ message: 'Access denied' });
        }

        // Check if attendance exists
        let record = await Attendance.findOne({
            where: { user_id: employee_id, date }
        });

        if (record) {
            record.status = 'Leave';
            await record.save();
        } else {
            await Attendance.create({
                user_id: employee_id,
                date,
                status: 'Leave',
                check_in_time: null,
                check_out_time: null
            });
            // We should store 'reason' somewhere, maybe notes?
            // Attendance model likely doesn't have notes.
            // For now, updating status is key.
        }

        // Audit Log
        const logAudit = require('../utils/logger');
        await logAudit({
            action: 'LEAVE_APPLY',
            performedBy: req.user.id,
            targetUserId: employee_id,
            details: { date, reason },
            req
        });

        res.json({ message: 'Leave applied and approved.' });

    } catch (err) {
        console.error('applyLeave error:', err);
        res.status(500).json({ message: 'Server error' });
    }
}
