import { Router } from 'express';

import { transcribeVoice } from '../controllers/voiceController.js';
import { audioUpload } from '../middleware/upload.js';

export const voiceRoutes = Router();

voiceRoutes.post('/transcribe', audioUpload.single('audio'), transcribeVoice);
