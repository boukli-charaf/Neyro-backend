"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
require("dotenv/config");
const _client = require("@prisma/client");
const _adapterpg = require("@prisma/adapter-pg");
const adapter = new _adapterpg.PrismaPg({
    connectionString: process.env.DATABASE_URL
});
const prisma = new _client.PrismaClient({
    adapter
});
async function main() {
    await prisma.subscriptionPlan.createMany({
        data: [
            {
                name: 'Free',
                price: '$0',
                sites: 1,
                features: [
                    '1 monitored site',
                    'Weekly scans',
                    'Email alerts'
                ],
                isActive: false
            },
            {
                name: 'Pro',
                price: '$29',
                sites: 10,
                features: [
                    '10 monitored sites',
                    'Daily scans',
                    'Slack + email alerts',
                    'Full violation history'
                ],
                isActive: true
            },
            {
                name: 'Business',
                price: '$99',
                sites: 50,
                features: [
                    '50 monitored sites',
                    'Hourly scans',
                    'Priority support',
                    'API access'
                ],
                isActive: false
            }
        ],
        skipDuplicates: true
    });
    console.log('Subscription plans seeded');
}
main().catch((e)=>{
    console.error(e);
    process.exit(1);
}).finally(async ()=>{
    await prisma.$disconnect();
});

//# sourceMappingURL=seed-subscription-plans.js.map