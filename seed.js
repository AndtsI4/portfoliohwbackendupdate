require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Skill = require('./models/Skill');
const { users, projects, skills } = require('./data');

/**
 * Inserts initial Users, Projects, and Skills into the connected MongoDB database.
 * @param {Object} [options]
 * @param {boolean} [options.force=false] Clear existing documents before seeding
 * @returns {Promise<{seeded: boolean, counts: {users: number, projects: number, skills: number}}>}
 */
async function seedCollections({ force = false } = {}) {
  const [existingUsers, existingProjects, existingSkills] = await Promise.all([
    User.countDocuments(),
    Project.countDocuments(),
    Skill.countDocuments()
  ]);

  const hasData = existingUsers > 0 || existingProjects > 0 || existingSkills > 0;
  if (hasData && !force) {
    return {
      seeded: false,
      counts: { users: existingUsers, projects: existingProjects, skills: existingSkills }
    };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Skill.deleteMany({})
    ]);
  }

  const [createdUsers, createdProjects, createdSkills] = await Promise.all([
    User.insertMany(users),
    Project.insertMany(projects),
    Skill.insertMany(skills)
  ]);

  return {
    seeded: true,
    counts: {
      users: createdUsers.length,
      projects: createdProjects.length,
      skills: createdSkills.length
    }
  };
}

async function runCliSeed() {
  const mongoURI = process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || 'Portfolio';

  if (!mongoURI) {
    console.error('შეცდომა: მიუთითეთ MONGO_URI .env ფაილში');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoURI, { dbName });
    console.log(`დაკავშირდა MongoDB (${dbName}) ბაზასთან`);

    const result = await seedCollections({ force: true });
    console.log(
      `ბაზა წარმატებით შეივსო: ${result.counts.users} User, ${result.counts.projects} Project, ${result.counts.skills} Skill`
    );
  } catch (error) {
    console.error('Seed შეცდომა:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runCliSeed();
}

module.exports = {
  seedCollections
};
