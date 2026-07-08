require('dotenv').config();
const connectDB = require('../config/databaseConnection');
const User = require('../models/userModel');

async function setAdmin() {
  await connectDB();

  let user = await User.findOne({
    name: /abdullah/i,
    $or: [{ name: /ibrahim/i }, { email: /ibrahim/i }],
  });

  if (!user) {
    user = await User.create({
      name: process.env.ADMIN1_NAME,
      arid_no: process.env.ADMIN1_ARID,
      age: Number(process.env.ADMIN1_AGE),
      email: process.env.ADMIN1_EMAIL,
      password: process.env.ADMIN1_PASSWORD,
      role: 'admin',
      gender: process.env.ADMIN1_GENDER,
    });
    console.log('Created admin user Abdullah Ibrahim:', user._id.toString());
  } else {
    user.role = 'admin';
    await user.save();
    console.log('Updated user to admin:', user.name, user._id.toString());
  }


  // NEW ADMIN
  let user2 = await User.findOne({ email: process.env.ADMIN2_EMAIL });

  if (!user2) {
    user2 = await User.create({
      name: process.env.ADMIN2_NAME,
      arid_no: process.env.ADMIN2_ARID,
      age: Number(process.env.ADMIN2_AGE),
      email: process.env.ADMIN2_EMAIL,
      password: process.env.ADMIN2_PASSWORD,
      role: 'admin',
      gender: process.env.ADMIN2_GENDER,
    });
    console.log('Created admin Raghib Ali:', user2._id.toString());
  } else {
    user2.role = 'admin';
    await user2.save();
    console.log('Updated user to admin:', user2.name);
  }


  process.exit(0);
}

setAdmin().catch((error) => {
  console.error('Failed to set Abdullah Ibrahim as admin:', error.message);
  process.exit(1);
});
