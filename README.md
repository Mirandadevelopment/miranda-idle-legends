# Miranda Idle Legends

**Versão 1.1.0** · By **Allan Miranda (Mirandadeveloper)**, Magé, RJ, Brazil.

MMORPG idle de criaturas **100% original**, jogável direto no navegador, no PC e no celular. Sem download, sem instalação, sem conta. Seu time caça, evolui e coleta sozinho, até com você offline.

> Criaturas, nomes, arte e sistemas são originais de Mirandadeveloper. Este projeto não usa Pokémon nem material de terceiros.

## Jogar agora

- **GitHub Pages:** https://mirandadevelopment.github.io/miranda-idle-legends/
- **Local:** baixe o ZIP em Code > Download ZIP, extraia e abra `index.html` no navegador. Ou rode `python3 -m http.server 8000` na pasta e abra `http://localhost:8000`.

## O que tem no jogo

- **Mundo andável v1.1.0:** sprites anime originais em 8 direções, tiles vivos por bioma, cidades e rotas detalhadas, NPCs que passeiam, câmera suave com minimapa, WASD/setas, joystick, toque no mapa para andar, corrida e criatura seguindo sua trilha.
- **Caça idle:** selvagens surgem na rota, batalha em tempo real, golpes na hotbar de 10 slots (teclas 1 a 0) com recarga, crítico, tipos com vantagem e status. Escolha uma rota para a caçada offline, gerencie estamina e configure o assistente para capturar espécies novas/raras ou qualquer criatura e usar poções automaticamente.
- **Captura e coleção:** capture após derrotar, dezenas de espécies originais, 8 elementos, raridades, shiny, IV em 5 estrelas, bestiário e decks de coleção.
- **Evolução:** evolua na cidade com pedras de evolução e nível de treinador.
- **Progressão:** XP, level, moedas, gemas, inventário, loja, missões diárias, conquistas, passe, login de 7 dias e caçadas offline por rota com estamina e relatório de recompensas.
- **Desafios:** ginásios com insígnias, arena com ligas, torneios, dungeon, torre infinita, chefes e eventos.
- **Social simulado:** guilda, chat, mercado, rankings e PvP são simulados e rotulados no jogo, porque esta versão web não tem servidor multiplayer.
- **Extras:** pesca, profissões, casa, forja, held items, incubação, laboratório, roleta, VIP, skins, códigos e configurações.
- **Save:** automático no navegador (localStorage), com exportar, importar e resetar.

## Como jogar

1. Abra o jogo e escolha sua criatura inicial.
2. Ande pela cidade e entre numa rota de caça.
3. Seu time luta sozinho. Use os golpes da hotbar para acelerar.
4. Quando um selvagem cair, tente capturar com uma esfera.
5. Monte um time de 6, evolua, vença ginásios e suba na arena.
6. Feche o jogo tranquilo: ao voltar, a recompensa offline espera por você.

## API modular e PostgreSQL

A primeira base autoritativa já pode ser executada separadamente do cliente estático:

```sh
cp .env.example .env
docker run -d --name miranda-postgres \
  -e POSTGRES_DB=miranda -e POSTGRES_USER=miranda -e POSTGRES_PASSWORD=miranda \
  -p 5432:5432 postgres:17.7
npm ci
npm run migrate
npm run server
```

Endpoints ativos:

- `GET /health`
- `POST /api/v1/session/bootstrap`
- `POST /api/v1/idle/claim`
- `POST /api/v1/forge/fuse`
- `POST /api/v1/market/escrows`
- `POST /api/v1/market/escrows/:id/purchase`

O bootstrap exige `BOOTSTRAP_SECRET` por cabeçalho e deve ficar desativado fora de ambientes controlados. O serviço usa `SESSION_SECRET`, autenticação Bearer/HMAC, migration + seed PostgreSQL, transações, idempotência e relógio do servidor. Pagamentos ainda são interfaces sem provedor ativo.

No cliente, a seção **Mais > Servidor autoritativo** permite configurar a URL da API e um Bearer temporário em `sessionStorage`. O save local não contém o token. O modo autoritativo é opcional; sem URL configurada, o jogo continua funcionando com o save existente.

Tutorial completo, sistema por sistema: [docs/tutorial.md](docs/tutorial.md).

## Estrutura do projeto

```
index.html      tela do jogo
styles.css      visual premium responsivo
app.js          motor do jogo (mapa, batalha, sistemas, save)
src/domain/     modelos e regras puras TypeScript
src/application/ casos de uso e portas transacionais
src/server/     handler HTTP e validação de DTO
src/infrastructure/postgres/ contratos de integração PostgreSQL
db/migrations/  schema PostgreSQL versionado
docs/tutorial.md tutorial detalhado em português
docs/architecture.md limites e configuração da nova base
tests/          testes automatizados
.github/        CI, CodeQL e Dependabot
```

O cliente continua sem dependências de runtime/CDN. A nova base usa o compilador TypeScript em desenvolvimento e ainda não está conectada ao cliente nem implantada como API. Consulte [docs/architecture.md](docs/architecture.md).

## Segurança

- O cliente local continua salvando no navegador; a API servidor pode ser usada opcionalmente pelo campo de conexão em Mais.
- Não há login, pagamento ou saque ativos nesta versão.
- Workflows com permissões mínimas e actions pinadas por SHA completo.
- Achou uma falha? Veja [SECURITY.md](SECURITY.md).

## Versões

Histórico em [CHANGELOG.md](CHANGELOG.md). Releases em https://github.com/Mirandadevelopment/miranda-idle-legends/releases

## Licença

MIT. Veja [LICENSE](LICENSE).

Feito por **Allan Miranda (Mirandadeveloper)**. Sugestões e desafios são bem-vindos nas Issues.
