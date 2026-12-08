# Trainer Work

Aplicação web para organizar trilhas de treinamento, acompanhar progresso, aplicar avaliações e orientar encaminhamentos da equipe. O frontend permanece em HTML, CSS e JavaScript; o backend Node.js utiliza PostgreSQL.

## Requisitos

- Node.js 22.13 ou superior.
- PostgreSQL 15 ou superior em execução.
- Acesso ao banco `trainerwork` e permissão para criar tabelas/índices.

## 1. Preparar o PostgreSQL

No pgAdmin 4:

1. Conecte ao servidor PostgreSQL local.
2. Clique com o botão direito em **Databases** e escolha **Create > Database**.
3. Crie um banco chamado `trainerwork`.
4. Mantenha o proprietário `postgres` (ou o usuário que utilizará na aplicação).

Use um banco vazio para a primeira migração. O script cria as tabelas e importa os registros do SQLite.

## 2. Configurar o projeto

Abra o terminal na pasta `trainerwork` e execute:

```powershell
Copy-Item .env.example .env
```

Edite o arquivo `.env` e informe a senha do usuário PostgreSQL:

```env
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=trainerwork
PGUSER=postgres
PGPASSWORD=sua_senha_do_postgres
TW_PORT=8090
TW_HOST=127.0.0.1
TW_DEMO_SEED=0
```

Não compartilhe o arquivo `.env` nem envie sua senha. O `.env` está listado no `.gitignore`.

Instale as dependências:

```powershell
npm install
```

## 3. Migrar os dados existentes do SQLite

O arquivo original `.trainerwork/trainerwork.sqlite` não é apagado nem alterado pelo processo de migração.

Execute:

```powershell
npm run db:migrate
```

O script importa/atualiza usuários, setores, treinamentos, avaliações, atribuições, progresso, dados gerais, sessões e eventos de segurança. Os hashes de senha existentes são preservados; não é necessário redefinir as senhas.

**Importante:** faça a migração para um banco PostgreSQL vazio. O script utiliza `ON CONFLICT` para atualizar registros com as mesmas chaves, mas não remove registros extras que já existam no PostgreSQL.

Ao final, o terminal informa a quantidade importada de cada tabela. Confira também no pgAdmin se as tabelas foram criadas.

## 4. Executar o TRAINER WORK

```powershell
npm start
```

Abra <http://127.0.0.1:8090/>. O endpoint <http://127.0.0.1:8090/api/health> deve informar `storage: postgresql`.

Para desenvolvimento com reinício automático:

```powershell
npm run dev
```

Se a porta 8090 estiver ocupada, execute:

```powershell
$env:TW_PORT = "8091"
npm start
```

## Configuração alternativa por URL

Em vez das variáveis `PG*`, é possível definir `TW_DATABASE_URL`:

```env
TW_DATABASE_URL=postgresql://postgres:SENHA@127.0.0.1:5432/trainerwork
```

Evite caracteres especiais sem codificação na senha quando utilizar uma URL de conexão.

## Executar com Docker Compose (opcional)

O Compose inicia seu próprio PostgreSQL em contêiner, separado da instalação local. Configure `.env` com `PGPASSWORD` forte e, se o banco estiver vazio, configure também `TW_BOOTSTRAP_ADMIN_EMAIL` e `TW_BOOTSTRAP_ADMIN_PASSWORD` (mínimo de 12 caracteres).

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

Acesse <http://127.0.0.1:8091/>. O PostgreSQL do Compose fica exposto em `127.0.0.1:5433` para evitar conflito com o PostgreSQL local na porta 5432. O volume `trainerwork-postgres` preserva os dados; `docker compose down -v` apaga o volume e os dados.

## Testes

Os testes de integração usam um banco PostgreSQL exclusivo. Configure `TW_TEST_DATABASE_URL` apontando para um banco de testes descartável antes de executar `npm test`. A suíte limpa as tabelas desse banco antes dos testes.

```powershell
$env:TW_TEST_DATABASE_URL = "postgresql://postgres:SENHA@127.0.0.1:5432/trainerwork_test"
npm test
```

Não aponte `TW_TEST_DATABASE_URL` para o banco de produção ou para o banco principal de trabalho.

## Segurança e operação

- A API valida sessão e perfil no servidor; as avaliações são corrigidas no servidor e os gabaritos não são enviados ao navegador.
- Senhas são armazenadas com hash scrypt; a migração mantém os hashes existentes.
- Credenciais são lidas do `.env`, que não deve ser versionado.
- Em produção, publique atrás de HTTPS e configure backups regulares do PostgreSQL.
- Vídeos e prévias de documentos são simulados nesta versão. O envio de arquivos depende da configuração de armazenamento externo.
- O indicador de atenção é uma simulação visual, não captura nem envia imagens e não influencia avaliações ou decisões.
