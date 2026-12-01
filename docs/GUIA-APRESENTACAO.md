# WashFlow — instalação e apresentação
Disciplina Projeto e Arquitetura de Software. Equipe: Ruan Fernandes Raulino, João Gabriel Floriano, Elias Candido e Alan Daniel.

## Instalação Windows
Instale Git e Node.js 22 LTS. Abra PowerShell:
```powershell
git clone -b feat/finalizacao-washflow https://github.com/Ruan-dev-back/WashFlow-SOLID.git
cd WashFlow-SOLID\backend
Copy-Item .env.example .env
npm ci
npm test
npm run dev
```
Em outro terminal, na raiz WashFlow-SOLID:
```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run build
npm run dev
```
Abra http://localhost:5173. API: http://localhost:3000/api. SQLite cria banco local e seed automaticamente. Não é necessário Docker. Use dados fictícios e apenas credenciais de demonstração: recepcao / recepcao123; gerente / gerente123.

## Demonstração
1. Login recepcao; cadastrar Ana, ABC1234, Gol, telefone 47999990001, lavagem simples (30 min).
2. Registrar Bruno, XYZ1234, Onix, 47999990002, lavagem completa (60 min). Previsões iniciais ~30 e ~90 min.
3. Tentar repetir placa ativa: deve retornar 409. Segunda posição não pode iniciar antes da primeira.
4. Avançar primeiro veículo: aguardando -> em lavagem -> secagem -> finalizado. Segundo passa à primeira posição. Tempo médio real na demonstração pode ser 0 minuto.
5. Login gerente; abrir Relatórios, verificar histórico e notificações, entrar em Administração -> Tipos de lavagem e cadastrar/editar um serviço. Funcionário não pode acessar administração.
6. Se Telegram real configurado, gerar link de vínculo para cada cliente, abrir /start em dois chats privados e verificar destinatários individualmente. Sem bot, avisos ficam pendentes; fila continua operando.

## Arquitetura e regras
SPA Vue 3/Vite, REST Express/Node.js, ORM Sequelize, SQLite local e PostgreSQL como alvo. JWT autentica, BCrypt protege senhas armazenadas, controle de perfis autoriza. Rotas/validadores -> controllers -> services -> ports/repositories -> models/banco. Composition root injeta dependências. SRP separa serviços; OCP permite política de status substituível; LSP/ISP permitem fakes e contratos pequenos; DIP desacopla casos de uso da infraestrutura.
Fila é consulta de atendimentos não finalizados, ordenada por entrada e ID; não é tabela. O executor transacional impede corrida entre mutações do pátio; índice único parcial protege placa ativa via veículo. Notificação persistida e processada por worker com retentativas; falha externa não bloqueia finalização.

## Evidências e limites
Confira Actions e execute npm test e npm run build. CI inclui cenário de concorrência, rollback e FIFO em SQLite e PostgreSQL dedicado. Não usar banco real para testes destrutivos. Não afirmar envio real sem testar bot, nem disponibilidade 99,9%, p95 < 500 ms ou usabilidade de 30 s sem medir. MVP é monolítico, de uma empresa e uma instância de worker, não SaaS multiempresa. Consulte docs/solid-refactor.md e diagramas C4/UML. Diagramas históricos devem ser contextualizados quanto ao Telegram.
