const { z } = require('zod');

const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required.' })
    .trim()
    .min(1, 'Name is required.'),
  email: z
    .string({ error: 'Please enter a valid email.' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email.'),
  password: z
    .string({ error: 'Password must be at least 8 characters.' })
    .min(8, 'Password must be at least 8 characters.'),
});

const loginSchema = z.object({
  email: z
    .string({ error: 'Email is required.' })
    .trim()
    .min(1, 'Email is required.')
    .toLowerCase()
    .email('Please enter a valid email.'),
  password: z
    .string({ error: 'Password is required.' })
    .min(1, 'Password is required.'),
});

module.exports = { registerSchema, loginSchema };
