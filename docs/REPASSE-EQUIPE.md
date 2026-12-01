# WashFlow — repasse à equipe (30/11/2026)

Branch de trabalho: `feat/entrega-70-telegram`. A main é a referência anterior. Não alterar o upstream original.

## Execução local (PowerShell)
```powershell
git clone -b feat/entrega-70-telegram https://github.com/Ruan-dev-back/WashFlow-SOLID.git
cd WashFlow-SOLID\backend
Copy-Item .env.example .env
npm ci
npm test
npm run dev
```
Em outro terminal, na raiz do projeto:
```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run build
npm run dev
```
Frontend: http://localhost:5173; API: http://localhost:3000/api. SQLite local por padrão. Logins de demonstração exclusivamente locais: `recepcao / recepcao123` e `gerente / gerente123`.

## Estado
RF01–RF07 e RF09–RF10 implementados em código; RF08 possui integração Telegram, pendente de homologação real. Há testes backend e workflow CI; não foram reexecutados neste repasse. Consulte [guia de entrega](entrega-70-porcento.md) e [SOLID](solid-refactor.md).

## Checklist de finalização
- [ ] Instalação limpa, testes backend e build frontend.
- [ ] Teste ponta a ponta: login, recepção, fila, status, relatórios, administração de serviços e permissões.
- [ ] Telegram: configurar token e username em backend/.env (nunca commitar); vincular dois clientes por /start e validar isolamento dos avisos, falha e retentativa.
- [ ] Proteger registro de entrada por transação e restrição de unicidade concorrente para atendimentos ativos; testar rollback e concorrência.
- [ ] Validar ordem da fila, desempate e capacidade física de atendimento.
- [ ] Testar PostgreSQL, desempenho p95 de 500 ms, usabilidade e disponibilidade; não declarar metas comprovadas sem evidência.
- [ ] Revisar credenciais de demonstração, JWT, privacidade e histórico Git antes de uso real; usar dados fictícios.
- [ ] Atualizar README, C4 e requisitos para refletir Telegram em vez de WhatsApp/SMS, mediante aceite acadêmico.
- [ ] Revisar alterações por pull request e integrar à main após homologação.

## Colaboração
Repositório público permite leitura e clone, mas não concede escrita. Convidar colegas como colaboradores ou trabalhar por forks e pull requests. Criar branches individuais a partir da branch de entrega. Não incluir tokens, arquivos .env ou bancos reais.
