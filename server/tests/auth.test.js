const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/db');

const registerUser = (overrides = {}) =>
  request(app).post('/api/auth/register').send({
    name: 'Sweety User',
    email: 'sweety@example.com',
    password: 'secure-password',
    ...overrides,
  });

beforeEach(async () => {
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('authentication API', () => {
  test('registers a user without returning the password', async () => {
    const response = await registerUser().expect(201);

    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Sweety User',
      email: 'sweety@example.com',
    });
    expect(response.body.user).not.toHaveProperty('password');

    const storedUser = await prisma.user.findUnique({
      where: { email: 'sweety@example.com' },
    });

    expect(storedUser.password).not.toBe('secure-password');
    expect(storedUser.password.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare('secure-password', storedUser.password)).toBe(
      true,
    );
    expect(storedUser.email).toBe('sweety@example.com');
  });

  test('normalizes email and rejects duplicate addresses', async () => {
    await registerUser({ email: '  SWEETY@EXAMPLE.COM  ' }).expect(201);

    const duplicate = await registerUser({
      email: 'sweety@example.com',
    }).expect(409);

    expect(duplicate.body).toEqual({
      error: 'An account with this email already exists.',
    });
  });

  test('rejects short passwords with the exact validation message', async () => {
    const response = await registerUser({ password: 'short' }).expect(400);

    expect(response.body).toEqual({
      error: 'Password must be at least 8 characters.',
    });
  });

  test('rejects a missing name', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ email: 'sweety@example.com', password: 'secure-password' })
      .expect(400);

    expect(response.body).toEqual({ error: 'Name is required.' });
  });

  test('logs in with valid credentials', async () => {
    await registerUser().expect(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'SWEETY@example.com', password: 'secure-password' })
      .expect(200);

    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Sweety User',
      email: 'sweety@example.com',
    });
    expect(response.body.user).not.toHaveProperty('password');
  });

  test('returns the same unauthorized response for wrong and unknown credentials', async () => {
    await registerUser().expect(201);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sweety@example.com', password: 'wrong-password' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'unknown@example.com', password: 'wrong-password' })
      .expect(401);

    expect(wrongPassword.body).toEqual({
      error: 'Invalid email or password.',
    });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  test('protects the current-user endpoint', async () => {
    await request(app)
      .get('/api/auth/me')
      .expect(401)
      .expect({ error: 'Please log in to continue.' });

    await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer garbage')
      .expect(401)
      .expect({ error: 'Your session is invalid or expired.' });

    const registration = await registerUser().expect(201);
    const payload = jwt.verify(registration.body.token, process.env.JWT_SECRET);
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registration.body.token}`)
      .expect(200);

    expect(response.body.user).toEqual(registration.body.user);
    expect(payload.sub).toBe(registration.body.user.id);
  });
});
