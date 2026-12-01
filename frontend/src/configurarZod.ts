import { z } from 'zod';

// A CSP do nginx (frontend/nginx.conf) não permite eval. O zod 4 testa se o
// eval está liberado chamando Function('') — com a CSP isso falha (ele cai
// no modo sem compilação), mas cada teste registra uma violação de CSP no
// console. Com jitless ele nem tenta. A validação é a mesma.
// Importado antes de tudo em main.tsx.
z.config({ jitless: true });
