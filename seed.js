require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Skill = require('./models/Skill');
const { users, projects, skills } = require('./data');

/**
 * Seeds MongoDB Portfolio database with initial Users, Projects, and Skills documents.
 * Run with: npm run seed
 */
async function seedDatabase() {
  const mongoURI = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || 'Portfolio';

  if (!mongoURI) {
    console.error('შეცდომა: მიუთითეთ MONGO_URI .env ფაილში');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoURI, { dbName });
    console.log(`დაკავშირდა MongoDB (${dbName}) ბაზასთან`);

    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Skill.deleteMany({})
    ]);

    const [createdUsers, createdProjects, createdSkills] = await Promise.all([
      User.insertMany(users),
      Project.insertMany(projects),
      Skill.insertMany(skills)
    ]);

    console.log(
      `ბაზა წარმატებით შეივსო: ${createdUsers.length} User, ${createdProjects.length} Project, ${createdSkills.length} Skill`
    );
  } catch (error) {
    console.error('Seed შეცდომა:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
