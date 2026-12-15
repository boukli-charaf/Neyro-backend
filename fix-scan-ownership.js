const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Get all scans with their websites
  const scans = await prisma.scan.findMany({
    include: { website: true },
  });

  console.log(`Found ${scans.length} scans`);

  for (const scan of scans) {
    const metadata = scan.metadata || null;
    const websiteOwnerId = scan.website?.ownerId;
    const metadataOwnerId = metadata?.ownerId || null;

    console.log(`Scan ${scan.id}: websiteOwnerId=${websiteOwnerId}, metadataOwnerId=${metadataOwnerId}, status=${scan.status}`);

    // If website has owner but scan metadata doesn't, update it
    if (websiteOwnerId && metadataOwnerId !== websiteOwnerId) {
      await prisma.scan.update({
        where: { id: scan.id },
        data: { 
          metadata: { 
            ...(metadata || {}), 
            ownerId: websiteOwnerId 
          } 
        },
      });
      console.log(`  -> Updated metadata.ownerId to ${websiteOwnerId}`);
    }
  }

  await prisma.$disconnect();
}

main().catch(console.error);