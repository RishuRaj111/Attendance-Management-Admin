const { User, sequelize } = require('./src/models');
const createAdmin = require('./src/utils/createAdmin');

async function checkAndCreateAdmin() {
  try {
    const admin = await User.findOne({ where: { email: 'admin@example.com' } });
    if (admin) {
      console.log('Admin user found:', admin.email);
    } else {
      console.log('Admin user not found. Creating...');
      await createAdmin();
    }
  } catch (error) {
    console.error('Error checking admin:', error);
  } finally {
    await sequelize.close();
    console.log('Database connection closed.');
  }
}

checkAndCreateAdmin();
