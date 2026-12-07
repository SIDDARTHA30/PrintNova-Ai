import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding PrintNova AI database...');

  // 1. Create Demo Users
  const demoUser = await prisma.user.upsert({
    where: { phone: '9876543210' },
    update: {},
    create: {
      phone: '9876543210',
      name: 'Rohan Sharma (Demo Student)',
      email: 'rohan.student@printnova.ai',
      role: 'USER',
    },
  });

  const demoAdmin = await prisma.user.upsert({
    where: { phone: '9999999999' },
    update: {},
    create: {
      phone: '9999999999',
      name: 'Priya Verma (Admin)',
      email: 'admin.priya@printnova.ai',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { phone: '8888888888' },
    update: {},
    create: {
      phone: '8888888888',
      name: 'Super Administrator',
      email: 'superadmin@printnova.ai',
      role: 'SUPER_ADMIN',
    },
  });

  console.log('✅ Created Users:', { demoUser: demoUser.phone, demoAdmin: demoAdmin.phone });

  // 2. Create or Find Branches
  let hydBranch = await prisma.branch.findFirst({ where: { city: 'Hyderabad' } });
  if (!hydBranch) {
    hydBranch = await prisma.branch.create({
      data: {
        name: 'Hyderabad Cyber Towers Branch',
        city: 'Hyderabad',
        address: 'HITEC City, Madhapur, Hyderabad, Telangana',
        pincode: '500081',
      },
    });
  }

  let blrBranch = await prisma.branch.findFirst({ where: { city: 'Bangalore' } });
  if (!blrBranch) {
    blrBranch = await prisma.branch.create({
      data: {
        name: 'Bangalore Indiranagar Tech Hub',
        city: 'Bangalore',
        address: '100 Feet Rd, Indiranagar, Bengaluru, Karnataka',
        pincode: '560038',
      },
    });
  }

  console.log('✅ Created Branches:', hydBranch.name, blrBranch.name);

  // 3. Upsert Kiosks
  const hydKiosk1 = await prisma.kiosk.upsert({
    where: { code: 'KIOSK-HYD-001' },
    update: {},
    create: {
      code: 'KIOSK-HYD-001',
      name: 'Cyber Towers Main Lobby Kiosk',
      branchId: hydBranch.id,
      status: 'AVAILABLE',
      printerStatus: 'READY',
      scannerStatus: 'READY',
      paperLevelPercent: 88,
      inkLevelPercent: 92,
    },
  });

  const hydKiosk2 = await prisma.kiosk.upsert({
    where: { code: 'KIOSK-HYD-002' },
    update: {},
    create: {
      code: 'KIOSK-HYD-002',
      name: 'Madhapur Metro Station Kiosk',
      branchId: hydBranch.id,
      status: 'AVAILABLE',
      printerStatus: 'READY',
      scannerStatus: 'READY',
      paperLevelPercent: 45,
      inkLevelPercent: 60,
    },
  });

  const blrKiosk1 = await prisma.kiosk.upsert({
    where: { code: 'KIOSK-BLR-001' },
    update: {},
    create: {
      code: 'KIOSK-BLR-001',
      name: 'Indiranagar Metro Exit B Kiosk',
      branchId: blrBranch.id,
      status: 'AVAILABLE',
      printerStatus: 'READY',
      scannerStatus: 'READY',
      paperLevelPercent: 95,
      inkLevelPercent: 85,
    },
  });

  console.log('✅ Created Kiosks:', hydKiosk1.code, hydKiosk2.code, blrKiosk1.code);

  // 4. Upsert Offers
  const welcomeOffer = await prisma.offer.upsert({
    where: { code: 'WELCOME20' },
    update: {},
    create: {
      code: 'WELCOME20',
      name: 'Welcome 20% Discount',
      description: 'Get 20% OFF on your first print order!',
      discountType: 'PERCENTAGE',
      discountValue: 20.0,
      minAmount: 10.0,
      maxDiscount: 50.0,
      startDate: new Date(Date.now() - 7 * 24 * 3600 * 1000),
      endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000),
      isActive: true,
    },
  });

  const studentOffer = await prisma.offer.upsert({
    where: { code: 'STUDENT10' },
    update: {},
    create: {
      code: 'STUDENT10',
      name: 'Student Special ₹10 Off',
      description: 'Flat ₹10 discount for high-volume assignments',
      discountType: 'FLAT',
      discountValue: 10.0,
      minAmount: 30.0,
      startDate: new Date(Date.now() - 7 * 24 * 3600 * 1000),
      endDate: new Date(Date.now() + 60 * 24 * 3600 * 1000),
      isActive: true,
    },
  });

  console.log('✅ Created Offers:', welcomeOffer.code, studentOffer.code);

  // 5. Create Pricing Rules if empty
  const existingRules = await prisma.pricingRule.count();
  if (existingRules === 0) {
    await prisma.pricingRule.createMany({
      data: [
        {
          colorMode: 'BW',
          paperSize: 'A4',
          basePricePerPage: 2.0,
          duplexDiscountPercent: 10.0,
          tier1Limit: 50,
          tier1Price: 2.0,
          tier2Limit: 100,
          tier2Price: 1.5,
          tier3Price: 1.2,
        },
        {
          colorMode: 'COLOUR',
          paperSize: 'A4',
          basePricePerPage: 10.0,
          duplexDiscountPercent: 10.0,
          tier1Limit: 50,
          tier1Price: 10.0,
          tier2Limit: 100,
          tier2Price: 8.0,
          tier3Price: 6.0,
        },
      ],
    });
  }

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
