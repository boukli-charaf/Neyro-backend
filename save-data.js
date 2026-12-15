require('dotenv').config({ path: '.env', override: true });
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const fs = require('fs');

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.user.findFirst({
    where: { name: 'test charaf' },
    include: {
      websites: {
        include: {
          scans: {
            include: {
              events: true,
              trackers: { include: { tracker: true } },
              cookies: { include: { cookie: true } },
              consentEvents: true,
              findings: true,
              summary: true,
              legalPages: true,
              formObservations: true,
              thirdPartyObservations: true,
              privacyClaims: true,
              privacyConsistencyFindings: true,
              seoHistorySnapshots: true,
              seoRedirectRecords: true,
              businessSignals: true,
              snapshot: true,
              evidence: true,
              evaluation: true,
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
    },
  });

  fs.writeFileSync('user-data.json', JSON.stringify(user, null, 2));
  console.log('Data saved to user-data.json');
  await prisma.$disconnect();
}

main().catch(console.error);