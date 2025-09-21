import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  const adminPassword = await bcrypt.hash('password123', 12);
  const operatorPassword = await bcrypt.hash('password123', 12);

  // Create users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'admin',
    },
  });

  const operator = await prisma.user.upsert({
    where: { email: 'operator@example.com' },
    update: {},
    create: {
      email: 'operator@example.com',
      name: 'Operator User',
      password: operatorPassword,
      role: 'operator',
    },
  });

  console.log({ admin, operator });

  // Create categories
  const categories = [
    { name: 'Salary' },
    { name: 'Food' },
    { name: 'Transport' },
    { name: 'Utilities' },
    { name: 'Entertainment' },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: { name: category.name },
    });
  }

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
