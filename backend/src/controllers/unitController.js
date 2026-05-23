const { Unit } = require('../models');

exports.createUnit = async (req, res) => {
  try {
    const { name, code, latitude, longitude, address } = req.body;

    if (!name || !code || !latitude || !longitude) {
      return res.status(400).json({ message: 'All fields (name, code, lat, lng) are required' });
    }

    const existingCode = await Unit.findOne({ where: { code } });
    if (existingCode) {
      return res.status(400).json({ message: 'Unit code already exists' });
    }
    const existingName = await Unit.findOne({ where: { name } });
    if (existingName) {
      return res.status(400).json({ message: 'Unit name already exists' });
    }

    const unit = await Unit.create({
      name,
      code,
      latitude,
      longitude,
      address
    });

    res.status(201).json({ message: 'Unit created successfully', unit });
  } catch (error) {
    console.error('Create Unit error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getAllUnits = async (req, res) => {
  try {
    const units = await Unit.findAll({ order: [['name', 'ASC']] });
    res.json({ units });
  } catch (error) {
    console.error('Get All Units error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, latitude, longitude, address } = req.body;

    const unit = await Unit.findByPk(id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found' });
    }

    if (name) unit.name = name;
    if (code) unit.code = code;
    if (latitude) unit.latitude = latitude;
    if (longitude) unit.longitude = longitude;
    if (address !== undefined) unit.address = address;

    await unit.save();
    res.json({ message: 'Unit updated successfully', unit });
  } catch (error) {
    console.error('Update Unit error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const unit = await Unit.findByPk(id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found' });
    }

    await unit.destroy();
    res.json({ message: 'Unit deleted successfully' });
  } catch (error) {
    console.error('Delete Unit error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
