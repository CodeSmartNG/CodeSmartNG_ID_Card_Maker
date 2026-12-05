import { Router } from 'express';
import * as ctrl from '../controllers/organization.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateOrganizationSchema } from '../validations/organization.validation.js';
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.use(requireAuth);

// 👇 THIS is the critical fix — validates before reaching the controller
router.put('/me', validate(updateOrganizationSchema), ctrl.updateOrganization);

router.post('/me/logo', upload.single('logo'), ctrl.uploadLogo);

export default router;
