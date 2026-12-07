const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Wiping all existing data from PostgreSQL database...");

  // 1. Wipe all existing data in correct dependency order
  await prisma.emailLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.evaluationAuditLog.deleteMany();
  await prisma.reviewerEvaluation.deleteMany();
  await prisma.reviewAssignment.deleteMany();
  await prisma.guideRequest.deleteMany();
  await prisma.project.deleteMany();
  await prisma.teamInvitation.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.registrationOtp.deleteMany();
  await prisma.reviewerProfile.deleteMany();
  await prisma.teacherProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  try {
    await prisma.$executeRawUnsafe(`DELETE FROM "TeamLiteratureMeta"`);
  } catch {
    // Table may not exist yet before first literature save
  }

  console.log("Database completely cleared.");
  console.log("Creating fresh accounts: 5 students, 3 mentors, 2 reviewers, 1 coordinator (no teams/projects/data)...");

  // Universal password for demo accounts
  const passwordHash = await bcrypt.hash("Password123", 10);

  // 2. 1 Fresh Coordinator
  await prisma.user.create({
    data: {
      name: "Dr. Marcus Sterling",
      email: "coordinator@college.edu",
      passwordHash,
      role: "COORDINATOR",
      teacherProfile: {
        create: {
          department: "Computer Science & Engineering",
          designation: "Project Coordinator",
          areasOfExpertise: "[]",
          maxProjects: 10,
        },
      },
    },
  });

  // 3. 3 Fresh Mentors
  const mentorsData = [
    {
      name: "Prof. Kalyani",
      email: "kalyanivilas990@gcu.edu.in",
      department: "Computer Science & Engineering",
      designation: "Assistant Professor",
    },
    {
      name: "Dr. Aris Thorne",
      email: "dr.aris@engg.college.edu",
      department: "Computer Science & Engineering",
      designation: "Professor",
    },
    {
      name: "Prof. Sunita Menon",
      email: "prof.sunita@engg.college.edu",
      department: "Computer Science & Engineering",
      designation: "Associate Professor",
    },
  ];

  for (const m of mentorsData) {
    await prisma.user.create({
      data: {
        name: m.name,
        email: m.email,
        passwordHash,
        role: "TEACHER",
        teacherProfile: {
          create: {
            department: m.department,
            designation: m.designation,
            areasOfExpertise: "[]",
            maxProjects: 5,
          },
        },
      },
    });
  }

  // 4. 2 Fresh Reviewers
  const reviewersData = [
    {
      name: "kal",
      email: "455btit@gcu.edu.in",
      department: "Computer Science & Engineering",
      designation: "External Reviewer",
    },
    {
      name: "Dr. Nalini Patil",
      email: "reviewer@college.edu",
      department: "Computer Science & Engineering",
      designation: "External Reviewer",
    },
  ];

  for (const r of reviewersData) {
    await prisma.user.create({
      data: {
        name: r.name,
        email: r.email,
        passwordHash,
        role: "REVIEWER",
        reviewerProfile: {
          create: {
            department: r.department,
            designation: r.designation,
            areasOfExpertise: "[]",
          },
        },
      },
    });
  }

  // 5. 5 Fresh Students (1st student = demo account with zero pre-populated data)
  const studentsData = [
    {
      name: "Kalyani",
      email: "24btice186@gcu.edu.in",
      rollNumber: "24BTCE186",
      semester: 6,
      department: "Computer Science & Engineering",
    },
    {
      name: "Priya Patel",
      email: "priya.patel@engg.college.edu",
      rollNumber: "1MS21CS045",
      semester: 6,
      department: "Computer Science & Engineering",
    },
    {
      name: "Aman Verma",
      email: "aman.verma@engg.college.edu",
      rollNumber: "1MS21CS012",
      semester: 6,
      department: "Computer Science & Engineering",
    },
    {
      name: "Rahul Sharma",
      email: "rahul.sharma@engg.college.edu",
      rollNumber: "1MS21CS078",
      semester: 6,
      department: "Computer Science & Engineering",
    },
    {
      name: "Sneha Rao",
      email: "sneha.rao@engg.college.edu",
      rollNumber: "1MS21CS099",
      semester: 6,
      department: "Computer Science & Engineering",
    },
  ];

  for (const s of studentsData) {
    await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        passwordHash,
        role: "STUDENT",
        studentProfile: {
          create: {
            rollNumber: s.rollNumber,
            semester: s.semester,
            department: s.department,
            bio: null,
            skills: "[]",
          },
        },
      },
    });
  }

  console.log("Seeded clean database: 5 students, 3 mentors, 2 reviewers, 1 coordinator (0 teams, 0 projects, 0 assignments).");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
