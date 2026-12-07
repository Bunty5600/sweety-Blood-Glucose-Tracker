const reportService = require('../services/reportService');

async function getReport(req, res, next, type) {
  try {
    const report = await reportService.getReport(
      req.userId,
      type,
      req.query.date,
    );
    return res.status(200).json(report);
  } catch (error) {
    return next(error);
  }
}

function daily(req, res, next) {
  return getReport(req, res, next, 'daily');
}

function monthToDate(req, res, next) {
  return getReport(req, res, next, 'month-to-date');
}

function monthly(req, res, next) {
  return getReport(req, res, next, 'monthly');
}

module.exports = { daily, monthToDate, monthly };
