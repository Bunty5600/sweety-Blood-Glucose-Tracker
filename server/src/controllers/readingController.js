const readingService = require('../services/readingService');
const { serializeReading } = require('../utils/serializers');
const { validateReadingInput } = require('../validators/readingValidators');

function validateInput(res, body) {
  const result = validateReadingInput(body);
  if (!result.ok) {
    return {
      error: res.status(result.status).json({ error: result.message }),
    };
  }

  return { data: result.data };
}

async function create(req, res, next) {
  const validation = validateInput(res, req.body);
  if (validation.error) {
    return validation.error;
  }

  try {
    const reading = await readingService.createReading(
      req.userId,
      validation.data,
    );
    return res.status(201).json({ reading: serializeReading(reading) });
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await readingService.listReadings(req.userId, req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

async function get(req, res, next) {
  try {
    const reading = await readingService.getReading(req.userId, req.params.id);
    return res.status(200).json({ reading: serializeReading(reading) });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  const validation = validateInput(res, req.body);
  if (validation.error) {
    return validation.error;
  }

  try {
    const reading = await readingService.updateReading(
      req.userId,
      req.params.id,
      validation.data,
    );
    return res.status(200).json({ reading: serializeReading(reading) });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    await readingService.deleteReading(req.userId, req.params.id);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, get, list, remove, update };
