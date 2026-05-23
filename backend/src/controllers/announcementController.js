const { Announcement } = require("../models");

// Admin: Create announcement
exports.createAnnouncement = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    const announcement = await Announcement.create({ message });
    res.json({ message: "Announcement created", announcement });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Admin: Update announcement
exports.updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, active } = req.body;

    const announcement = await Announcement.findByPk(id);
    if (!announcement) {
      return res.status(404).json({ message: "Announcement not found" });
    }

    announcement.message = message ?? announcement.message;
    announcement.active = active ?? announcement.active;

    await announcement.save();

    res.json({ message: "Announcement updated", announcement });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Admin: Delete announcement
exports.deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;

    await Announcement.destroy({ where: { id } });

    res.json({ message: "Announcement deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

// Employee: Get active announcement
exports.getActiveAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findOne({
      where: { active: true },
      order: [["createdAt", "DESC"]],
    });

    res.json(announcement || { message: null });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};
