const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const scan = await prisma.scan.findUnique({
    where: { id: '1912813c-a150-4dfe-b9b3-ec7bdcdcd5d5' },
    select: { id: true, websiteId: true, metadata: true, status: true, createdAt: true }
  });
  console.log(JSON.stringify(scan, null, 2));
  await prisma.$disconnect();
}

main().catch(console.error);