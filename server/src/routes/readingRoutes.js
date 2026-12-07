const express = require('express');
const readingController = require('../controllers/readingController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.post('/', readingController.create);
router.get('/', readingController.list);
router.get('/:id', readingController.get);
router.put('/:id', readingController.update);
router.delete('/:id', readingController.remove);

module.exports = router;
