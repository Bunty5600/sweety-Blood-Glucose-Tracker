const bcrypt = require('bcrypt');
const path = require('node:path');
require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true,
});

const prisma = require('../src/config/db');
const {
  previousDayString,
  todayString,
  toDbDate,
} = require('../src/utils/dates');
const { SLOT_ORDER } = require('../src/utils/slots');

const DEMO_EMAIL = 'demo@sweety.app';
const DEMO_PASSWORD = 'Demo@1234';
const RANDOM_SEED = 473829;

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomInteger(random, min, max) {
  return Math.floor(random() * (max - min + 1)) + min;
}

function shuffledSlots(random) {
  const slots = [...SLOT_ORDER];
  for (let index = slots.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInteger(random, 0, index);
    [slots[index], slots[swapIndex]] = [slots[swapIndex], slots[index]];
  }
  return slots;
}

function valueRange(slot) {
  if (slot === 'MORNING') {
    return [85, 130];
  }
  if (slot === 'AFTER_BREAKFAST') {
    return [120, 200];
  }
  if (slot === 'AFTER_LUNCH') {
    return [110, 190];
  }
  return [110, 200];
}

function createSeedReadings() {
  const random = createRandom(RANDOM_SEED);
  const dates = [];
  let date = previousDayString(todayString());
  for (let index = 0; index < 45; index += 1) {
    dates.push(date);
    date = previousDayString(date);
  }

  const readings = [];
  for (const readingDate of dates.reverse()) {
    const slots = shuffledSlots(random);
    const daySlots =
      random() < 0.15 ? slots.slice(0, randomInteger(random, 1, 3)) : SLOT_ORDER;

    for (const slot of daySlots) {
      const [min, max] = valueRange(slot);
      readings.push({
        readingDate: toDbDate(readingDate),
        slot,
        value: randomInteger(random, min, max),
      });
    }
  }

  return readings;
}

async function main() {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    create: { name: 'Demo Patient', email: DEMO_EMAIL, password },
    update: { name: 'Demo Patient', password },
  });

  await prisma.reading.deleteMany({ where: { userId: user.id } });
  const readings = createSeedReadings();
  await prisma.reading.createMany({
    data: readings.map((reading) => ({ ...reading, userId: user.id })),
  });

  console.log(`Created ${readings.length} demo readings.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });