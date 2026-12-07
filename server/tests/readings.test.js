const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/db');
const { createReading } = require('../src/services/readingService');

const registerUser = async (email = 'readings@example.com') => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Reading User', email, password: 'secure-password' })
    .expect(201);

  return { id: response.body.user.id, token: response.body.token };
};

const readingInput = (overrides = {}) => ({
  date: '2026-01-10',
  slot: 'MORNING',
  value: 120,
  ...overrides,
});

const createReadingRequest = (token, input = readingInput()) =>
  request(app).post('/api/readings').set('Authorization', `Bearer ${token}`).send(input);

const createStoredReading = async (token, input = readingInput()) => {
  const response = await createReadingRequest(token, input).expect(201);
  return response.body.reading;
};

beforeEach(async () => {
  await prisma.reading.deleteMany();
  await prisma.user.deleteMany();
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('readings API', () => {
  test('creates a reading without exposing its userId', async () => {
    const user = await registerUser();
    const response = await createReadingRequest(user.token).expect(201);

    expect(response.body.reading).toMatchObject({
      date: '2026-01-10',
      slot: 'MORNING',
      slotLabel: 'Morning (fasting)',
      value: 120,
    });
    expect(response.body.reading).not.toHaveProperty('userId');
  });

  test.each([
    [{ date: '2026-01-10', slot: 'MORNING' }, 'Please enter a glucose value.'],
    [{ ...readingInput(), value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ ...readingInput(), value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ ...readingInput(), value: 120.5 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ ...readingInput(), value: 'abc' }, 'Value must be between 40 and 600 mg/dl.'],
  ])('rejects invalid input with the exact message', async (input, message) => {
    const user = await registerUser();
    const response = await createReadingRequest(user.token, input).expect(400);

    expect(response.body).toEqual({ error: message });
  });

  test('rejects future dates', async () => {
    const user = await registerUser();
    const futureDate = `${new Date().getUTCFullYear() + 1}-01-01`;
    const response = await createReadingRequest(
      user.token,
      readingInput({ date: futureDate }),
    ).expect(400);

    expect(response.body).toEqual({ error: 'Date cannot be in the future.' });
  });

  test('rejects a duplicate slot with its exact label', async () => {
    const user = await registerUser();
    const input = readingInput({ slot: 'AFTER_LUNCH' });
    await createReadingRequest(user.token, input).expect(201);

    const response = await createReadingRequest(user.token, input).expect(409);
    expect(response.body).toEqual({
      error: 'You already have an After lunch reading for this date.',
    });
  });

  test('allows the same slot on a different date', async () => {
    const user = await registerUser();
    await createReadingRequest(user.token).expect(201);
    await createReadingRequest(
      user.token,
      readingInput({ date: '2026-01-11' }),
    ).expect(201);
  });

  test('checks the four-reading daily limit after duplicate detection', async () => {
    const user = await registerUser();
    for (const slot of [
      'MORNING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]) {
      await createReadingRequest(user.token, readingInput({ slot })).expect(201);
    }

    const fifthReading = await createReadingRequest(
      user.token,
      readingInput({ slot: 'MORNING' }),
    ).expect(409);
    expect(fifthReading.body.error).toBe(
      'You already have a Morning (fasting) reading for this date.',
    );

    jest.spyOn(prisma.reading, 'findFirst').mockResolvedValue(null);
    jest.spyOn(prisma.reading, 'count').mockResolvedValue(4);
    await expect(
      createReading(user.id, {
        date: '2026-01-10',
        slot: 'MORNING',
        value: 120,
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'You can add only 4 readings per day.',
    });
  });

  test('requires authentication on every readings route', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    await request(app).post('/api/readings').send(readingInput()).expect(401);
    await request(app).get('/api/readings').expect(401);
    await request(app).get(`/api/readings/${id}`).expect(401);
    await request(app).put(`/api/readings/${id}`).send(readingInput()).expect(401);
    await request(app).delete(`/api/readings/${id}`).expect(401);
  });

  test('paginates and orders readings by date newest first', async () => {
    const user = await registerUser();
    await createReadingRequest(user.token).expect(201);
    await createReadingRequest(
      user.token,
      readingInput({ date: '2026-01-11' }),
    ).expect(201);
    await createReadingRequest(
      user.token,
      readingInput({ date: '2026-01-12' }),
    ).expect(201);

    const page = await request(app)
      .get('/api/readings?page=2&limit=2')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(page.body).toMatchObject({
      page: 2,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    expect(page.body.data).toHaveLength(1);
    expect(page.body.data[0].date).toBe('2026-01-10');

    const list = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(list.body.data.map((reading) => reading.date)).toEqual([
      '2026-01-12',
      '2026-01-11',
      '2026-01-10',
    ]);
  });

  test('rejects invalid pagination values', async () => {
    const user = await registerUser();
    const response = await request(app)
      .get('/api/readings?page=0')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(400);

    expect(response.body).toEqual({ error: 'Invalid pagination values.' });
  });

  test('gets, updates, and deletes an owned reading', async () => {
    const user = await registerUser();
    const created = await createStoredReading(user.token);

    const fetched = await request(app)
      .get(`/api/readings/${created.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(fetched.body.reading.id).toBe(created.id);

    const updated = await request(app)
      .put(`/api/readings/${created.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(readingInput({ value: 135 }))
      .expect(200);
    expect(updated.body.reading.value).toBe(135);

    await request(app)
      .delete(`/api/readings/${created.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .expect(204);
    const missing = await request(app)
      .get(`/api/readings/${created.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .expect(404);
    expect(missing.body).toEqual({ error: 'Reading not found.' });
  });

  test('allows keeping its own slot but rejects another reading slot', async () => {
    const user = await registerUser();
    const reading = await createStoredReading(user.token);
    await createStoredReading(
      user.token,
      readingInput({ slot: 'AFTER_BREAKFAST' }),
    );

    await request(app)
      .put(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(readingInput({ value: 130 }))
      .expect(200);

    const duplicate = await request(app)
      .put(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(readingInput({ slot: 'AFTER_BREAKFAST' }))
      .expect(409);
    expect(duplicate.body.error).toBe(
      'You already have an After breakfast reading for this date.',
    );
  });

  test('rejects updating a reading to a future date', async () => {
    const user = await registerUser();
    const reading = await createStoredReading(user.token);
    const futureDate = `${new Date().getUTCFullYear() + 1}-01-01`;

    const response = await request(app)
      .put(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(readingInput({ date: futureDate }))
      .expect(400);
    expect(response.body).toEqual({ error: 'Date cannot be in the future.' });
  });

  test('isolates readings between users for all operations', async () => {
    const userA = await registerUser('user-a@example.com');
    const userB = await registerUser('user-b@example.com');
    const reading = await createStoredReading(userA.token);

    await request(app)
      .get(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(404);
    await request(app)
      .put(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send(readingInput({ value: 140 }))
      .expect(404);
    await request(app)
      .delete(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(404);

    const userBList = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(200);
    expect(userBList.body.data).toEqual([]);

    const userAReading = await request(app)
      .get(`/api/readings/${reading.id}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .expect(200);
    expect(userAReading.body.reading.id).toBe(reading.id);
  });

  test('returns not found for an invalid UUID', async () => {
    const user = await registerUser();
    const response = await request(app)
      .get('/api/readings/not-a-uuid')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(404);

    expect(response.body).toEqual({ error: 'Reading not found.' });
  });

  test('returns a client error for malformed JSON', async () => {
    const user = await registerUser();
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);

    expect(response.body).toEqual({ error: 'Invalid JSON body.' });
  });
});
