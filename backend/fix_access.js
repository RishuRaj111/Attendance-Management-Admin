const { SupervisorUnit } = require('./src/models');
require('dotenv').config();

async function fixAssignment() {
    try {
        await SupervisorUnit.create({
            supervisor_id: 4,
            unit_code: 'PAT01'
        });
        console.log("Assigned PAT01 to Supervisor 4");
    } catch (err) {
        console.error(err);
    }
}

fixAssignment();
