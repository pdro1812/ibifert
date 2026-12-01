import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authRoutes }    from './routes/authRoutes';
import { analisesRoutes } from './routes/analisesRoutes';
import { adubacaoRoutes } from './routes/adubacaoRoutes';
import { fazendasRouter } from './routes/fazendasRoutes';
import { adminRoutes }    from './routes/adminRoutes';
import { feedbackRouter } from './routes/feedbackRoutes';
import { limitadorGeralApi } from './middlewares/rateLimit';
import { tratarErro } from './middlewares/erros';

// Configuração do Express separada do listen (server.ts) para os testes de
// rota usarem exatamente o mesmo app.
export const app = express();

// Não anuncia o framework (X-Powered-By: Express) — AUD-14. Os demais
// cabeçalhos de segurança (CSP, HSTS, X-Frame-Options...) vêm do nginx.
app.disable('x-powered-by');

// O backend fica atrás do nginx (rede interna do Docker). Confia no
// X-Forwarded-For só quando a conexão vem de endereço privado/loopback (o
// próprio nginx); quem acessar a porta 3000 direto não consegue forjar o IP.
// Sem isso, todos os clientes aparecem com o IP do nginx e o rate limit
// passa a ser global.
app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback, linklocal, uniquelocal');

// CORS_ORIGIN: lista de origens permitidas separadas por vírgula (ex.:
// "https://app.ibiferti.com,https://ibiferti.com"). Sem essa variável,
// mantém o comportamento atual (qualquer origem) até o domínio de
// produção ser definido.
const origensPermitidas = process.env.CORS_ORIGIN?.split(',').map((o) => o.trim());
app.use(cors(origensPermitidas ? { origin: origensPermitidas } : undefined));

app.use(express.json());
app.use('/api', limitadorGeralApi);

app.get('/', (_req, res) => {
  res.json({ message: 'Ibiferti Backend - Motor Agronômico rodando!' });
});

app.use('/api/auth',     authRoutes);
app.use('/api/analises', analisesRoutes);
app.use('/api/adubacao', adubacaoRoutes);
app.use('/api/fazendas', fazendasRouter);
app.use('/api/admin',    adminRoutes);
app.use('/api/feedback', feedbackRouter);

app.use(tratarErro);
