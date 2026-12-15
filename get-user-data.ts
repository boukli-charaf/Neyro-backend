import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

  console.log(JSON.stringify(user, null, 2));
  await prisma.$disconnect();
}

main().catch(console.error);