const { User, SupervisorUnit } = require('./src/models');
require('dotenv').config();

async function checkAccess(supervisorId, employeeId) {
    try {
        const supervisor = await User.findByPk(supervisorId);
        const employee = await User.findByPk(employeeId);

        console.log(`Supervisor: ${supervisor ? supervisor.name : 'Not Found'} (${supervisorId})`);
        console.log(`Employee: ${employee ? employee.name : 'Not Found'} (${employeeId}) - Unit: ${employee ? employee.unit_code : 'N/A'}`);

        if (supervisor && employee) {
            const units = await SupervisorUnit.findAll({ where: { supervisor_id: supervisorId } });
            const unitCodes = units.map(u => u.unit_code);
            console.log(`Supervisor Assigned Units: ${JSON.stringify(unitCodes)}`);
            
            if (unitCodes.includes(employee.unit_code)) {
                console.log("ACCESS SHOULD BE GRANTED.");
            } else {
                console.log("ACCESS DENIED. Unit mismatch.");
            }
        }
    } catch (err) {
        console.error(err);
    }
}

// Replace with IDs from your testing, or I can guess based on logs if I had them.
// I will query specifically for the supervisor and employee involved.
// Assuming Supervisor ID 4 (logged in user) and Employee ID 6 (from URL in user request).
checkAccess(4, 6); 
