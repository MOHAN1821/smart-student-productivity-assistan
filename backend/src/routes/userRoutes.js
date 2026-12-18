import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/userController.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { updateProfileRules } from '../validators/authValidators.js';

const router = Router();

router.use(protect);
router.route('/profile')
  .get(getProfile)
  .put(updateProfileRules, validate, updateProfile);

export default router;
