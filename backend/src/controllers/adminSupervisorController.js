const { SupervisorUnit, Unit, User } = require('../models');

exports.getSupervisorUnits = async (req, res) => {
  try {
    const { id } = req.params;
    const units = await SupervisorUnit.findAll({
      where: { supervisor_id: id },
      attributes: ['unit_code', 'id']
    });
    res.json({ units });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addUnitToSupervisor = async (req, res) => {
  try {
    const { id } = req.params; // supervisor user id
    const { unit_code } = req.body;

    const user = await User.findByPk(id);
    if (!user || user.role !== 'supervisor') {
      return res.status(400).json({ message: 'User is not a supervisor' });
    }

    // Check if unit exists
    const unitExists = await Unit.findOne({ where: { code: unit_code } });
    if (!unitExists) {
        return res.status(400).json({ message: 'Invalid Unit Code' });
    }

    // Check if already assigned
    const exists = await SupervisorUnit.findOne({
      where: { supervisor_id: id, unit_code }
    });
    if (exists) {
      return res.status(400).json({ message: 'Unit already assigned' });
    }

    await SupervisorUnit.create({
      supervisor_id: id,
      unit_code
    });

    res.json({ message: 'Unit assigned' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.removeUnitFromSupervisor = async (req, res) => {
  try {
    const { id, unitCode } = req.params;

    const deleted = await SupervisorUnit.destroy({
      where: { supervisor_id: id, unit_code: unitCode }
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    res.json({ message: 'Unit removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
