# Changelog

Todas as mudanças importantes do Miranda Idle Legends ficam aqui.
Formato baseado em Keep a Changelog, versionamento semântico.

## [Não lançado]

### Adicionado
- Base modular TypeScript strict para domínio, casos de uso, DTOs HTTP e contratos PostgreSQL.
- Runtime HTTP Node.js com health check, sessão HMAC temporária, bootstrap controlado e endpoints de idle/forja/market.
- Endpoints persistentes de crafting, guilda/GvG, PvP, rotações sazonais e códigos de criador.
- Repositórios PostgreSQL concretos para cursor offline, forja auditável e escrow com transações.
- Migration runner com seed idempotente e configuração Docker.
- Migration inicial para progresso offline, espécies/criaturas, forja auditável, ledger append-only, escrow, profissões, guildas/GvG, PvP, rotações, eventos e pagamentos desacoplados.
- Seed original de espécies iniciais e testes determinísticos para fórmulas e validações críticas.
- Workflow CI com typecheck e testes da nova base, preservando os testes do cliente atual.
- Provider sandbox de pagamento com webhook HMAC e publisher da outbox PostgreSQL.

## [1.1.0] - 2026-12-26

### Melhorado
- Andar pelos mapas refeito: sprites anime originais detalhados em 8 direções para treinador e NPCs, com cabelo, olhos, roupa, mochila, braços, pernas e sombra.
- Criaturas no mapa com corpo desenhado por código, cauda, asas/chifres/folhas por elemento, rosto, patas e salto ao seguir.
- Tiles vivos por bioma, grama alta e flores animadas, caminhos de pedra, água com margem e ondas, prédios com telhado, janelas, toldo, porta e placa, árvores, pedras, cercas, postes e placas de rota.
- Câmera suave com olhar à frente, minimapa, partículas de passo e ambiente.
- Movimento em 8 direções, corrida com Shift ou joystick no limite, toque no mapa para andar até o ponto e joystick com zona morta.
- NPCs passeiam com pausa e direção própria; criatura ativa segue a trilha real do treinador; selvagens vagam pela rota.

## [1.0.0] - 2026-12-25

### Adicionado
- Lançamento público da versão web jogável no navegador, PC e celular.
- Mundo andável com cidades, rotas, câmera que segue, colisão e joystick mobile.
- Caça idle em tempo real, hotbar de 10 golpes, captura, shiny e IV em 5 estrelas.
- Coleção de espécies originais, bestiário, decks, evolução com pedras na cidade.
- Ginásios, arena com ligas, torneios, dungeon, torre, chefes e eventos.
- Guilda, chat, mercado e rankings simulados e rotulados.
- Pesca, profissões, casa, forja, held items, incubação e laboratório.
- Farm offline de até 8 horas, save automático com exportar/importar/resetar.
- Tutorial detalhado em docs/tutorial.md.
- Segurança: workflows com permissões mínimas, actions pinadas por SHA, Dependabot, CodeQL e SECURITY.md.
