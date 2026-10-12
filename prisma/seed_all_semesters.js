const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const reviewers = await prisma.user.findMany({ where: { role: 'REVIEWER' } });
  const coord = await prisma.user.findFirst({ where: { role: 'COORDINATOR' } });
  
  // Make MedScan AI semester 7
  await prisma.project.updateMany({
    where: { projectTitle: { contains: 'MedScan' } },
    data: { semester: 7 }
  });

  const students = await prisma.user.findMany({ where: { role: 'STUDENT' } });
  const priya = students.find(s => s.email.includes('priya')) || students[0];
  const rahul = students.find(s => s.email.includes('rahul')) || students[1];
  const aman = students.find(s => s.email.includes('aman')) || students[2];
  const sneha = students.find(s => s.email.includes('sneha')) || students[3];

  // Create additional 7th Sem teams if not exist
  let team7A = await prisma.team.findFirst({ where: { teamName: 'EV-PowerPulse' } });
  if (!team7A && priya && rahul) {
    team7A = await prisma.team.create({
      data: {
        teamName: 'EV-PowerPulse',
        semester: 7,
        creatorId: priya.id,
        members: {
          create: [
            { userId: priya.id, role: 'Team Lead', status: 'ACCEPTED' },
            { userId: rahul.id, role: 'Team Member', status: 'ACCEPTED' }
          ]
        }
      }
    });
    await prisma.project.create({
      data: {
        teamId: team7A.id,
        semester: 7,
        projectTitle: 'Autonomous Electric Vehicle Battery Health Predictor',
        problemStatement: 'Lithium battery degradation causes abrupt EV breakdown without edge health diagnostics.',
        description: 'LSTM neural network embedded on micro-controller predicting State of Health (SoH) and remaining useful life.',
        domain: 'Edge AI & Embedded Systems',
        technologies: JSON.stringify(['Python', 'PyTorch', 'TensorFlow Lite', 'ESP32', 'CAN Bus']),
        status: 'IN_DEVELOPMENT'
      }
    });
  }

  let team7B = await prisma.team.findFirst({ where: { teamName: 'SolarLedger Microgrid' } });
  if (!team7B && aman && sneha) {
    team7B = await prisma.team.create({
      data: {
        teamName: 'SolarLedger Microgrid',
        semester: 7,
        creatorId: aman.id,
        members: {
          create: [
            { userId: aman.id, role: 'Team Lead', status: 'ACCEPTED' },
            { userId: sneha.id, role: 'Team Member', status: 'ACCEPTED' }
          ]
        }
      }
    });
    await prisma.project.create({
      data: {
        teamId: team7B.id,
        semester: 7,
        projectTitle: 'Distributed Ledger for Peer-to-Peer Solar Energy Trading',
        problemStatement: 'Residential rooftop solar panels lack trusted peer-to-peer micro-billing channels.',
        description: 'Smart contracts automating energy transfer tokens and billing between adjacent residences.',
        domain: 'Blockchain & CleanTech',
        technologies: JSON.stringify(['Solidity', 'Next.js', 'Web3.js', 'Polygon', 'Hardhat']),
        status: 'IN_DEVELOPMENT'
      }
    });
  }

  // Assign all projects across 6th, 7th, 8th semesters to all reviewers
  const allProjects = await prisma.project.findMany({ include: { team: true } });
  console.log('Total projects in DB:', allProjects.length);

  let newAssignedCount = 0;
  for (const rev of reviewers) {
    for (const proj of allProjects) {
      const existing = await prisma.reviewAssignment.findUnique({
        where: { reviewerId_projectId: { reviewerId: rev.id, projectId: proj.id } }
      });
      if (!existing) {
        await prisma.reviewAssignment.create({
          data: {
            reviewerId: rev.id,
            projectId: proj.id,
            teamId: proj.teamId,
            assignedById: coord ? coord.id : rev.id,
            reviewDeadline: new Date(Date.now() + 10 * 86400000),
            status: 'PENDING'
          }
        });
        newAssignedCount++;
      }
    }
  }

  console.log(`Successfully assigned ${newAssignedCount} new project reviews to reviewers!`);
  const finalSummary = await prisma.reviewAssignment.findMany({
    include: { project: { select: { semester: true } } }
  });
  const semCounts = finalSummary.reduce((acc, curr) => {
    const s = curr.project?.semester || 8;
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
  console.log('Assignments per semester:', semCounts);
}

run()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
