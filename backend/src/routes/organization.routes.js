import { Router } from 'express';
import * as ctrl from '../controllers/organization.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js'; // 👈 Import validator
import { updateOrganizationSchema } from '../validations/organization.validation.js'; // 👈 Import schema
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.use(requireAuth);

// 👇 Added validate() here!
router.put('/me', validate(updateOrganizationSchema), ctrl.updateOrganization);

router.post('/me/logo', upload.single('logo'), ctrl.uploadLogo);

export default router;
