# Arquitetura modular do jogo

## Limites atuais

`index.html`, `styles.css` e `app.js` continuam sendo o cliente estático existente. A nova base em `src/` não é carregada pelo navegador nem altera o save local. A API é uma função Fetch injetável; ainda não há servidor implantado, adaptador PostgreSQL concreto, autenticação de sessão ou provedor de pagamento configurado.

## Módulos

- `src/domain`: modelos imutáveis, transições e fórmulas puras. Não importa UI, SQL ou relógio global.
- `src/application`: casos de uso e portas de transação, autenticação, relógio e persistência.
- `src/application/events.ts`: contratos discriminados dos eventos de domínio e da outbox transacional.
- `src/server`: roteamento HTTP, schemas/validação de DTO em `dto.ts` e associação do jogador à identidade autenticada.
- `src/infrastructure/postgres`: contratos de conexão e wrapper transacional. A integração concreta com um driver/pool fica atrás de `PgPool`.
- `db/migrations` e `db/seeds`: schema PostgreSQL versionado para criaturas, forja, ledger append-only, reserva de mercado, guildas/GvG, profissões, rotações/pity, PvP, eventos sazonais e pagamento; seed inicial de espécies originais para desenvolvimento.
- `tests/domain.test.mjs`: testes com RNG seedado para as regras críticas.

## Regras de confiança

- O cliente não fornece identidade, horário de progresso offline, taxa de recompensa, seed de RNG, probabilidades da forja ou saldo final.
- `ServerOfflineClaimService` lê o cursor bloqueado da persistência e usa `Clock` injetado pelo servidor; a transação deve atualizar cursor, recompensas e log de idempotência atomicamente.
- Forja e compra de escrow exigem transação e locks da persistência. Os locks de idempotência devem serializar chamadas repetidas por jogador/escopo/chave; a seed da forja vem de uma fonte criptograficamente segura do servidor e é persistida para auditoria/replay.
- O ledger é append-only por contrato. A role de runtime do banco deve ter somente `INSERT` e `SELECT` na tabela `currency_ledger`.
- Providers financeiros ficam atrás de `PaymentProviderAdapter`. O provider sandbox valida webhooks HMAC e não cria cobrança real.
- Eventos de domínio devem ser gravados em `domain_outbox` na mesma transação da mudança de estado; um worker separado pode publicá-los com entrega pelo menos uma vez e consumidores idempotentes.
- `PaymentProviderAdapter` apenas define a fronteira. Webhooks devem ser autenticados e deduplicados antes de alterar intents; não há integração financeira ativa neste scaffold.

## Endpoints definidos

- `POST /api/v1/idle/claim`
- `POST /api/v1/forge/fuse`
- `POST /api/v1/market/escrows`
- `POST /api/v1/market/escrows/:id/purchase`
- `POST /api/v1/crafting/craft`
- `POST /api/v1/guilds/:guildId/gvg/:eventId/signup`
- `POST /api/v1/guilds/:guildId/gvg/:eventId/score`
- `POST /api/v1/pvp/matches/:matchId/command`
- `POST /api/v1/rotations/:rotationId/enter`
- `POST /api/v1/seasonal/codes/redeem`

`createGameApi` recebe `authenticate` e serviços já configurados. A implementação de `authenticate` deve validar uma sessão assinada no servidor; não aceite `playerId` enviado no JSON.
Os três serviços que os handlers recebem devem ser construídos na composição da aplicação e implementados com repositórios transacionais antes de expor tráfego público; este repositório ainda não inclui servidor HTTP executável ou driver PostgreSQL.

## Verificação local

```sh
npm ci
npm test
npm run test:legacy
```

`npm test` executa o typecheck estrito e os testes unitários seedados. `npm run test:legacy` mantém as verificações do cliente atual. A migration deve ser aplicada por um runner versionado dentro de uma transação, em ambiente PostgreSQL, antes de conectar repositórios.

## Runtime PostgreSQL

```sh
docker run -d --name miranda-postgres \
  -e POSTGRES_DB=miranda -e POSTGRES_USER=miranda -e POSTGRES_PASSWORD=miranda \
  -p 5432:5432 postgres:17.7
npm ci
npm run migrate
DATABASE_URL=postgresql://miranda:miranda@127.0.0.1:5432/miranda \
SESSION_SECRET=replace-with-at-least-32-random-characters \
BOOTSTRAP_SECRET=replace-with-a-long-random-bootstrap-secret \
npm run server
```

`/health` valida a conexão. O bootstrap cria o jogador só quando a chamada envia o segredo configurado no cabeçalho `X-Bootstrap-Secret` e retorna um Bearer temporário. Em produção, substitua o bootstrap por um provider de identidade real e remova a rota.

## Próximas etapas

1. Concretizar `TransactionManager` e repositórios PostgreSQL, com lock otimista/pessimista, execução das migrations e testes de integração.
2. Conectar autenticação e os handlers de API à infraestrutura, incluindo rate limit e limites de payload por rota.
3. Completar regras de rotação/endgame, crafting, guilda/GvG, matchmaking e comandos PvP.
4. Implementar ledger e escrow persistentes; só depois integrar um provider sandbox, verificação de webhook, idempotência e política de KYC/compliance.
5. Migrar o cliente gradualmente para DTOs/API sem quebrar compatibilidade dos saves existentes.
