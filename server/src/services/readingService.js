const prisma = require('../config/db');
const AppError = require('../utils/AppError');
const { toDbDate, isValidDateString } = require('../utils/dates');
const { serializeReading } = require('../utils/serializers');
const { SLOT_LABELS, SLOT_ORDER } = require('../utils/slots');

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function duplicateError(slot) {
  const article = slot === 'MORNING' ? 'a' : 'an';
  return new AppError(
    409,
    `You already have ${article} ${SLOT_LABELS[slot]} reading for this date.`,
  );
}

function validateDateRange(from, to) {
  if (
    (from !== undefined && !isValidDateString(from)) ||
    (to !== undefined && !isValidDateString(to))
  ) {
    throw new AppError(400, 'Please select a valid date.');
  }
}

function parsePaginationValue(value, defaultValue) {
  if (value === undefined) {
    return defaultValue;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(400, 'Invalid pagination values.');
  }

  return parsed;
}

function sortBySlot(readings) {
  return readings.sort(
    (left, right) =>
      SLOT_ORDER.indexOf(left.slot) - SLOT_ORDER.indexOf(right.slot),
  );
}

async function assertCanSaveReading(userId, { date, slot }, excludedId) {
  const readingDate = toDbDate(date);
  const duplicate = await prisma.reading.findFirst({
    where: {
      userId,
      readingDate,
      slot,
      ...(excludedId ? { id: { not: excludedId } } : {}),
    },
  });

  if (duplicate) {
    throw duplicateError(slot);
  }

  const count = await prisma.reading.count({
    where: {
      userId,
      readingDate,
      ...(excludedId ? { id: { not: excludedId } } : {}),
    },
  });

  if (count >= SLOT_ORDER.length) {
    throw new AppError(400, 'You can add only 4 readings per day.');
  }
}

function translateDuplicateError(error, slot) {
  if (error.code === 'P2002') {
    throw duplicateError(slot);
  }

  throw error;
}

async function createReading(userId, { date, slot, value }) {
  await assertCanSaveReading(userId, { date, slot });

  try {
    return await prisma.reading.create({
      data: { userId, readingDate: toDbDate(date), slot, value },
    });
  } catch (error) {
    translateDuplicateError(error, slot);
  }
}

async function listReadings(userId, { page, limit, from, to } = {}) {
  const requestedPage = parsePaginationValue(page, 1);
  const requestedLimit = parsePaginationValue(limit, 20);
  const pageLimit = Math.min(requestedLimit, 100);
  validateDateRange(from, to);

  const dateFilter = {};
  if (from !== undefined) {
    dateFilter.gte = toDbDate(from);
  }
  if (to !== undefined) {
    dateFilter.lte = toDbDate(to);
  }

  const where = {
    userId,
    ...(Object.keys(dateFilter).length > 0 ? { readingDate: dateFilter } : {}),
  };

  const [total, readings] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      orderBy: { readingDate: 'desc' },
      skip: (requestedPage - 1) * pageLimit,
      take: pageLimit,
    }),
  ]);
  const sortedReadings = readings.sort((left, right) => {
    const dateOrder = right.readingDate - left.readingDate;
    if (dateOrder !== 0) {
      return dateOrder;
    }

    return SLOT_ORDER.indexOf(left.slot) - SLOT_ORDER.indexOf(right.slot);
  });

  return {
    data: sortedReadings.map(serializeReading),
    page: requestedPage,
    limit: pageLimit,
    total,
    totalPages: Math.ceil(total / pageLimit),
  };
}

async function getReading(userId, id) {
  if (!UUID_PATTERN.test(id)) {
    throw new AppError(404, 'Reading not found.');
  }

  const reading = await prisma.reading.findFirst({ where: { id, userId } });
  if (!reading) {
    throw new AppError(404, 'Reading not found.');
  }

  return reading;
}

async function updateReading(userId, id, { date, slot, value }) {
  const reading = await getReading(userId, id);
  await assertCanSaveReading(userId, { date, slot }, reading.id);

  try {
    return await prisma.reading.update({
      where: { id: reading.id, userId },
      data: { readingDate: toDbDate(date), slot, value },
    });
  } catch (error) {
    translateDuplicateError(error, slot);
  }
}

async function deleteReading(userId, id) {
  const reading = await getReading(userId, id);
  await prisma.reading.delete({ where: { id: reading.id, userId } });
}

module.exports = {
  createReading,
  deleteReading,
  getReading,
  listReadings,
  updateReading,
};
