const User = require('./models/User');
const Department = require('./models/Department');
const Category = require('./models/Category');

const defaultDepartments = [
  { name: 'Academics', description: 'Academic affairs, curriculum, exams, and faculty-related issues' },
  { name: 'Infrastructure', description: 'Campus buildings, classrooms, labs, and maintenance' },
  { name: 'Hostel', description: 'Hostel accommodation, mess, and residential facilities' },
  { name: 'Transport', description: 'College buses and transport services' },
  { name: 'Administration', description: 'Administrative services, documentation, and office matters' },
  { name: 'Other Services', description: 'Library, IT, canteen, and miscellaneous services' },
];

const defaultCategories = [
  { name: 'Academics', description: 'Course, exam, grading, and teaching related complaints', departmentName: 'Academics' },
  { name: 'Infrastructure', description: 'Facilities, maintenance, and campus infrastructure', departmentName: 'Infrastructure' },
  { name: 'Hostel Facilities', description: 'Hostel rooms, mess, and residential issues', departmentName: 'Hostel' },
  { name: 'Transport', description: 'Bus timing, routes, and transport services', departmentName: 'Transport' },
  { name: 'Administration', description: 'Office procedures, certificates, and admin services', departmentName: 'Administration' },
  { name: 'Other Services', description: 'Library, IT support, canteen, and other services', departmentName: 'Other Services' },
];

async function seedDatabase() {
  console.log('Running database seed...');

  const departmentMap = {};
  for (const dept of defaultDepartments) {
    let existing = await Department.findOne({ name: dept.name });
    if (!existing) {
      existing = await Department.create(dept);
      console.log(`  Created department: ${dept.name}`);
    }
    departmentMap[dept.name] = existing._id;
  }

  for (const cat of defaultCategories) {
    const existing = await Category.findOne({ name: cat.name });
    if (!existing) {
      await Category.create({
        name: cat.name,
        description: cat.description,
        department: departmentMap[cat.departmentName] || null,
      });
      console.log(`  Created category: ${cat.name}`);
    }
  }

  const adminEmail = 'test@gamil.com';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: '123',
      phone: '9999999999',
      role: 'admin',
    });
    console.log(`  Created admin: ${adminEmail}`);
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
    console.log(`  Updated existing user to admin: ${adminEmail}`);
  }

  const defaultUserEmail = 'user@cgms.com';
  let user = await User.findOne({ email: defaultUserEmail });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: defaultUserEmail,
      password: '123',
      phone: '8888888888',
      role: 'user',
      studentId: 'STU001',
    });
    console.log(`  Created default user: ${defaultUserEmail}`);
  }

  const staffEmail = 'staff@cgms.com';
  let staff = await User.findOne({ email: staffEmail });
  if (!staff) {
    staff = await User.create({
      name: 'Demo Staff',
      email: staffEmail,
      password: '123',
      phone: '7777777777',
      role: 'staff',
      department: departmentMap['Administration'] || null,
    });
    console.log(`  Created default staff: ${staffEmail}`);
  }

  console.log('Database seed completed.');
}

module.exports = seedDatabase;
