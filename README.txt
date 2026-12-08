# TRAINER WORK
## Guia de instalação e configuração do banco de dados PostgreSQL

### 1. Sobre o projeto

O TRAINER WORK é uma plataforma de gerenciamento de treinamentos empresariais. Seu banco de dados utiliza PostgreSQL, responsável por armazenar informações de usuários, setores, treinamentos, avaliações, atribuições e progresso dos funcionários.

### 2. Requisitos necessários

Antes de iniciar a instalação, certifique-se de possuir:

- Windows 10 ou superior;
- PostgreSQL 15 ou superior;
- pgAdmin 4;
- Node.js 22.13 ou superior;
- Projeto TRAINER WORK disponibilizado em arquivo ZIP;
- Arquivo de backup do banco de dados (`.backup`), quando houver.

### 3. Instalação do PostgreSQL

1. Acesse o site oficial: https://www.postgresql.org/download/windows/
2. Baixe o instalador para Windows.
3. Execute o instalador.
4. Durante a instalação, mantenha selecionados PostgreSQL Server e pgAdmin 4.
5. Defina uma senha para o usuário principal `postgres`.
6. Mantenha a porta padrão `5432`.
7. Finalize a instalação.

**Importante:** guarde a senha definida durante a instalação, pois ela será necessária para conectar o sistema ao banco de dados.

### 4. Configuração inicial no pgAdmin 4

1. Abra o pgAdmin 4.
2. Expanda a opção Servers.
3. Conecte-se ao servidor PostgreSQL instalado.
4. Informe a senha do usuário `postgres`.
5. Clique com o botão direito em Databases.
6. Selecione Create → Database.
7. Informe o nome:

`trainerwork`

8. Mantenha o proprietário como `postgres`.
9. Clique em Save.

O banco de dados estará criado e pronto para receber as tabelas.

### 5. Restaurar o banco de dados

Caso tenha recebido o arquivo `trainerwork.backup`:

1. No pgAdmin, clique com o botão direito no banco `trainerwork`.
2. Selecione Restore.
3. Em Filename, selecione o arquivo `trainerwork.backup`.
4. Em Format, selecione Custom or tar, conforme o formato do arquivo.
5. Mantenha as opções de restauração padrão.
6. Clique em Restore.
7. Aguarde a conclusão.

Após a restauração, atualize a árvore de navegação do pgAdmin e verifique as tabelas em:

Databases → trainerwork → Schemas → public → Tables.

**Atenção:** utilize um banco vazio para a primeira restauração. Não restaure sobre um banco que já contenha os mesmos dados.

### 6. Configuração do projeto TRAINER WORK

Extraia o arquivo ZIP do projeto e abra a pasta principal no Visual Studio Code.

Abra o terminal integrado e execute:

```powershell
Copy-Item .env.example .env
```

Abra o arquivo `.env` e configure as credenciais do PostgreSQL:

```env
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=trainerwork
PGUSER=postgres
PGPASSWORD=sua_senha

TW_PORT=8090
TW_HOST=127.0.0.1
TW_DEMO_SEED=0
```

Substitua `sua_senha` pela senha definida durante a instalação do PostgreSQL.

Não compartilhe o arquivo `.env`, pois ele contém credenciais de acesso.

### 7. Instalação das dependências

No terminal, dentro da pasta principal do projeto, execute:

```bash
npm install
```

Esse comando instalará as dependências necessárias para executar o backend Node.js e conectar ao PostgreSQL.

### 8. Executar o sistema

Para iniciar o TRAINER WORK, execute:

```bash
npm start
```

Após iniciar o servidor, abra o navegador e acesse:

http://127.0.0.1:8090/

### 9. Verificar a conexão com o banco de dados

Para verificar se a aplicação está conectada corretamente ao PostgreSQL, acesse:

http://127.0.0.1:8090/api/health

O resultado esperado é semelhante a:

```json
{
  "ok": true,
  "storage": "postgresql",
  "demoMode": false
}
```

Se aparecer `"storage": "postgresql"`, a conexão com o banco foi estabelecida.

### 10. Verificar as tabelas

No pgAdmin 4, acesse:

Databases → trainerwork → Schemas → public → Tables.

O banco deverá conter as seguintes tabelas:

- users
- sectors
- trainings
- exams
- assignments
- progress
- sessions
- security_events
- app_data

### 11. Importação alternativa dos dados SQLite

Caso não exista um arquivo `.backup`, mas o projeto contenha o banco SQLite original, é possível utilizar o script de migração incluído no projeto.

Com o PostgreSQL configurado e o banco `trainerwork` criado, execute:

```bash
npm run db:migrate
```

Esse procedimento importa os registros do SQLite para o PostgreSQL, preservando os hashes das senhas e mantendo o arquivo SQLite original.

Utilize essa alternativa somente quando estiver realizando uma migração a partir do banco SQLite original. Não é necessário executá-la quando já tiver restaurado o arquivo `.backup`.

### 12. Segurança e recomendações

- Não compartilhe senhas ou arquivos `.env`.
- Mantenha cópias de segurança periódicas do banco.
- Não exclua o banco original SQLite sem confirmar a integridade da migração.
- Evite executar scripts de migração repetidamente sem verificar o estado do banco.
- Utilize credenciais individuais e senhas seguras.
- Antes de atualizações do projeto, faça um backup do PostgreSQL.

### 13. Documentação oficial

- PostgreSQL: https://www.postgresql.org/docs/
- pgAdmin 4: https://www.pgadmin.org/docs/
- Node.js: https://nodejs.org/
- node-postgres: https://node-postgres.com/

---

**TRAINER WORK**

Plataforma de gerenciamento de treinamentos empresariais.

Tecnologias utilizadas: HTML, CSS, JavaScript, Node.js e PostgreSQL.