const prisma = require('../config/db');
const AppError = require('../utils/AppError');
const {
  firstOfMonth,
  isFuture,
  isValidDateString,
  previousMonthRange,
  toDbDate,
  todayString,
} = require('../utils/dates');
const { serializeReading } = require('../utils/serializers');
const { SLOT_ORDER } = require('../utils/slots');

function getRange(type, date) {
  if (type === 'daily') {
    return { start: date, end: date };
  }
  if (type === 'month-to-date') {
    return { start: firstOfMonth(date), end: date };
  }
  if (type === 'monthly') {
    return previousMonthRange(date);
  }

  throw new AppError(400, 'Invalid report type.');
}

async function getReport(userId, type, dateStr = todayString()) {
  if (!isValidDateString(dateStr)) {
    throw new AppError(400, 'Please select a valid date.');
  }
  if (isFuture(dateStr)) {
    throw new AppError(400, 'Date cannot be in the future.');
  }

  const range = getRange(type, dateStr);
  const where = {
    userId,
    readingDate: {
      gte: toDbDate(range.start),
      lte: toDbDate(range.end),
    },
  };
  const aggregate = await prisma.reading.aggregate({
    where,
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { value: true },
  });
  const count = aggregate._count.value;

  const report = {
    type,
    range,
    highest: count === 0 ? null : aggregate._max.value,
    lowest: count === 0 ? null : aggregate._min.value,
    average:
      count === 0
        ? null
        : Math.round(aggregate._avg.value * 10) / 10,
    count,
  };

  if (type === 'daily') {
    const readings = await prisma.reading.findMany({
      where: { userId, readingDate: toDbDate(dateStr) },
      orderBy: { readingDate: 'asc' },
    });
    readings.sort(
      (left, right) =>
        SLOT_ORDER.indexOf(left.slot) - SLOT_ORDER.indexOf(right.slot),
    );
    report.readings = readings.map(serializeReading);
  }

  return report;
}

module.exports = { getReport };
