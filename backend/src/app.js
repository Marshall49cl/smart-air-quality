import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { gererErreurs, routeInconnue } from './middleware/errors.js';
import { routes } from './routes/index.js';

export const app = express();
app.use(helmet()); // en-têtes de sécurité
app.use(cors({ origin: env.origines })); // seul notre site peut appeler l'API depuis un navigateur
app.use(express.json({ limit: '50kb' }));
app.use('/api', routes);
app.use(routeInconnue);
app.use(gererErreurs);
