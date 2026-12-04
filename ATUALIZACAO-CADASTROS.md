# Microger v0.3 — Espaço Cadastros

## O que mudou

- Terceiro template **Cadastros**, além de Academia e Financeiro.
- Registro de nome completo, contato e situação **Pago/Pendente**.
- Lista com busca, filtros, total geral, pagos e pendentes.
- Edição, alternância rápida do pagamento e exclusão mediante confirmação.
- Contatos e situações armazenados em `organizations/{orgId}/workspaces/{spaceId}/registrations` no Firestore.
- Regras de segurança: somente o proprietário da organização tem acesso; o modelo Cadastros somente lê/escreve dados de seu espaço.

**Importante:** este modelo não habilita o módulo Financeiro. Marcar como pago não cria uma entrada financeira e não registra valor, data ou comprovante. Os espaços Financeiro e Academia continuam funcionando sem alteração nos dados anteriores.

## Instalar a atualização no projeto existente

1. Faça backup ou commit do seu projeto Microger atual.
2. Extraia **microger-v0.3-atualizacao-cadastros.zip** sobre a pasta existente, mantendo a mesma estrutura de diretórios e substituindo os arquivos do ZIP.
3. Preserve seu `.env`, `node_modules` e qualquer modificação própria que não esteja no pacote. **Não substitua o projeto atual inteiro sem comparar mudanças se houver commits feitos por você.**
4. Abra o PowerShell na raiz do Microger (onde estão `package.json`, `firebase.json` e `firestore.rules`).
5. Publique primeiro as novas regras e depois o frontend:

```powershell
firebase deploy --only firestore:rules --project micro-ger
npm install
npm run build
firebase deploy --only hosting --project micro-ger
```

6. Abra `https://micro-ger.web.app` (ou seu domínio configurado), recarregue com `Ctrl + F5` e crie um espaço do tipo **Cadastros**.

## Enviar alterações ao GitHub

```powershell
git add .
git commit -m "feat: adicionar template de cadastros com controle de pagamento"
git push origin main
```

Se GitHub Actions já publicar o Hosting automaticamente, evite dois deploys simultâneos. O Firestore precisa receber as regras atualizadas *antes* de testar a criação de espaços ou dos registros.

## Firebase: segurança e tratamento de dados

- Não altere a pasta `financeCategories` e não elimine as regras anteriores.
- As regras novas só aceitam `fullName` (2–120 caracteres), `contact` (3–120 caracteres) e `paid` (booleano), além dos campos de auditoria.
- Apenas o proprietário da organização pode criar, consultar, alterar ou excluir pessoas cadastradas.
- Dados pessoais (nome e contato) exigem controle adequado de acesso, retenção e atendimento à LGPD no uso comercial.

## Verificações

`npm test` roda os testes de regras de negócio do JavaScript. O build deve ser verificado com `npm run build` na sua máquina. As regras do Firebase devem ser validadas pelo deploy ou Emulator antes da produção.
