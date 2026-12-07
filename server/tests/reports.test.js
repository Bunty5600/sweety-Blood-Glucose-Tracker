const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/db');

const registerUser = async (email = 'reports@example.com') => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Report User', email, password: 'secure-password' })
    .expect(201);

  return { id: response.body.user.id, token: response.body.token };
};

const insertReadings = async (userId, readings) => {
  for (const { date, slot, value } of readings) {
    await prisma.reading.create({
      data: {
        userId,
        readingDate: new Date(`${date}T00:00:00.000Z`),
        slot,
        value,
      },
    });
  }
};

const reportRequest = (token, type, date) =>
  request(app)
    .get(`/api/reports/${type}?date=${date}`)
    .set('Authorization', `Bearer ${token}`);

beforeEach(async () => {
  await prisma.reading.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('reports API', () => {
  test('returns daily summary and readings in slot order', async () => {
    const user = await registerUser();
    await insertReadings(user.id, [
      { date: '2026-10-15', slot: 'AFTER_DINNER', value: 130 },
      { date: '2026-10-15', slot: 'AFTER_LUNCH', value: 160 },
      { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 145 },
      { date: '2026-10-15', slot: 'MORNING', value: 110 },
    ]);

    const response = await reportRequest(
      user.token,
      'daily',
      '2026-10-15',
    ).expect(200);
    expect(response.body).toMatchObject({
      type: 'daily',
      range: { start: '2026-10-15', end: '2026-10-15' },
      highest: 160,
      lowest: 110,
      average: 136.3,
      count: 4,
    });
    expect(response.body.readings.map((reading) => reading.slot)).toEqual([
      'MORNING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);
    expect(response.body.readings[0].slotLabel).toBe('Morning (fasting)');
  });

  test('returns null statistics and no readings for an empty period', async () => {
    const user = await registerUser();
    const response = await reportRequest(
      user.token,
      'daily',
      '2026-10-15',
    ).expect(200);

    expect(response.body).toMatchObject({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      readings: [],
    });
  });

  test('month-to-date includes both endpoints and excludes outside dates', async () => {
    const user = await registerUser();
    await insertReadings(user.id, [
      { date: '2026-09-30', slot: 'MORNING', value: 90 },
      { date: '2026-10-01', slot: 'MORNING', value: 100 },
      { date: '2026-10-15', slot: 'MORNING', value: 150 },
      { date: '2026-10-16', slot: 'MORNING', value: 200 },
    ]);

    const response = await reportRequest(
      user.token,
      'month-to-date',
      '2026-10-15',
    ).expect(200);
    expect(response.body.range).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
    });
    expect(response.body.count).toBe(2);
    expect(response.body.average).toBe(125);
  });

  test('monthly summarizes the whole previous calendar month', async () => {
    const user = await registerUser();
    await insertReadings(user.id, [
      { date: '2026-08-31', slot: 'MORNING', value: 90 },
      { date: '2026-09-01', slot: 'MORNING', value: 100 },
      { date: '2026-09-30', slot: 'AFTER_LUNCH', value: 150 },
      { date: '2026-10-01', slot: 'MORNING', value: 200 },
    ]);

    const response = await reportRequest(
      user.token,
      'monthly',
      '2026-10-15',
    ).expect(200);
    expect(response.body.range).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
    });
    expect(response.body.count).toBe(2);
    expect(response.body.average).toBe(125);
  });

  test('monthly range crosses a year boundary', async () => {
    const user = await registerUser();
    await insertReadings(user.id, [
      { date: '2025-11-30', slot: 'MORNING', value: 90 },
      { date: '2025-12-01', slot: 'MORNING', value: 100 },
      { date: '2025-12-31', slot: 'AFTER_DINNER', value: 120 },
      { date: '2026-01-01', slot: 'MORNING', value: 200 },
    ]);

    const response = await reportRequest(
      user.token,
      'monthly',
      '2026-01-15',
    ).expect(200);
    expect(response.body.range).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
    expect(response.body.count).toBe(2);
  });

  test('monthly handles leap-day month end', async () => {
    const user = await registerUser();
    await insertReadings(user.id, [
      { date: '2024-01-31', slot: 'MORNING', value: 90 },
      { date: '2024-02-01', slot: 'MORNING', value: 100 },
      { date: '2024-02-29', slot: 'AFTER_DINNER', value: 120 },
      { date: '2024-03-01', slot: 'MORNING', value: 200 },
    ]);

    const response = await reportRequest(
      user.token,
      'monthly',
      '2024-03-10',
    ).expect(200);
    expect(response.body.range).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
    });
    expect(response.body.count).toBe(2);
  });

  test.each([
    [[100, 101, 101], 100.7],
    [[136, 137], 136.5],
    [[100, 101], 100.5],
  ])('rounds average values %j to %s', async (values, average) => {
    const user = await registerUser();
    const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH'];
    await insertReadings(
      user.id,
      values.map((value, index) => ({
        date: '2026-10-15',
        slot: slots[index],
        value,
      })),
    );

    const response = await reportRequest(
      user.token,
      'daily',
      '2026-10-15',
    ).expect(200);
    expect(response.body.average).toBe(average);
  });

  test('rejects invalid and future dates with exact messages', async () => {
    const user = await registerUser();
    const invalid = await reportRequest(
      user.token,
      'daily',
      '2026-02-30',
    ).expect(400);
    expect(invalid.body).toEqual({
      error: 'Please select a valid date.',
    });

    const futureDate = `${new Date().getUTCFullYear() + 1}-01-01`;
    const future = await reportRequest(
      user.token,
      'daily',
      futureDate,
    ).expect(400);
    expect(future.body).toEqual({ error: 'Date cannot be in the future.' });
  });

  test('requires authentication', async () => {
    await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .expect(401);
  });

  test('isolates reports between users', async () => {
    const userA = await registerUser('report-a@example.com');
    const userB = await registerUser('report-b@example.com');
    await insertReadings(userA.id, [
      { date: '2026-10-15', slot: 'MORNING', value: 100 },
      { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 200 },
    ]);
    await insertReadings(userB.id, [
      { date: '2026-10-15', slot: 'MORNING', value: 300 },
    ]);

    const reportA = await reportRequest(
      userA.token,
      'daily',
      '2026-10-15',
    ).expect(200);
    const reportB = await reportRequest(
      userB.token,
      'daily',
      '2026-10-15',
    ).expect(200);
    expect(reportA.body).toMatchObject({ count: 2, average: 150 });
    expect(reportB.body).toMatchObject({ count: 1, average: 300 });
    expect(reportB.body.readings).toHaveLength(1);
  });
});
