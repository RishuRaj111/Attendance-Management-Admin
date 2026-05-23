require('dotenv').config();
const jwt = require('jsonwebtoken');

console.log('Checking JWT_SECRET...');
if (process.env.JWT_SECRET) {
  console.log('JWT_SECRET is present:', process.env.JWT_SECRET);
  try {
    const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET);
    console.log('Token generation successful:', token);
  } catch (err) {
    console.error('Token generation failed:', err.message);
  }
} else {
  console.error('JWT_SECRET is MISSING in process.env');
}
