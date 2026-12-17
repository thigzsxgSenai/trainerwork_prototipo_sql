# TRAINER WORK

## 1. Sobre o projeto

O **TRAINER WORK** é uma plataforma web voltada ao gerenciamento de treinamentos empresariais. Seu objetivo é centralizar conteúdos de capacitação, facilitar o acesso dos colaboradores aos materiais e permitir que a empresa acompanhe o desenvolvimento e o desempenho dos funcionários.

A plataforma permite organizar treinamentos, disponibilizar materiais de aprendizagem e realizar avaliações, contribuindo para uma gestão mais eficiente da capacitação profissional.

## 2. Integrantes e responsabilidades

| Integrante | Responsabilidade |
|---|---|
| [Thiago da Silva Xavier Gomes] | [Idealização, Manutenção e Banco de dados local.] |
| [Diego Felipe Magalhães Donato] | [Manutenção.] |
| [Gabriel Guedes Vasconcelos Silva] | [Criação do sistema do site, Manutenção.] |
| [Luiz Carlos dos Santos de Santana] | [Manutenção.] | 
| [Vinícius Silva da Rocha Gomes] | [Manutenção e sistema de avaliação do site.] |

*Preencher com os nomes e as funções efetivamente desempenhadas por cada integrante.*

## 3. Tecnologias e ferramentas utilizadas

| Tecnologia/Ferramenta | Aplicação no projeto |
|---|---|
| HTML5 | Estruturação das páginas da plataforma. |
| CSS3 | Estilização e organização visual da interface. |
| JavaScript | Implementação das funcionalidades e interações. |
| Node.js | Execução do ambiente backend e da API. |
| PostgreSQL | Gerenciamento e armazenamento dos dados. |
| pgAdmin 4 | Administração e gerenciamento do banco de dados. |
| Git e GitHub | Controle de versão e hospedagem do código-fonte. |
| Visual Studio Code | Ambiente de desenvolvimento. |

## 4. Pré-requisitos

Antes de executar o projeto, é necessário instalar:

- **Node.js:** ambiente de execução JavaScript.
- **PostgreSQL:** sistema de gerenciamento de banco de dados.
- **pgAdmin 4:** ferramenta para administrar o PostgreSQL.
- **Git:** ferramenta para controle de versão.
- **Visual Studio Code:** editor de código recomendado.

## 5. Instalação e configuração

### 5.1. Clonar o repositório

Abra o terminal e execute:

```bash
git clone https://github.com/thigzsxgSenai/trainerwork_prototipo_sql.git
```

Entre na pasta do projeto:

```bash
cd trainerwork
```

### 5.2. Instalar as dependências

Execute o comando:

```bash
npm install
```

Esse comando instala as dependências definidas no arquivo `package.json`.

### 5.3. Configurar o banco de dados

1. Abra o PostgreSQL utilizando o pgAdmin 4.
2. Crie um banco de dados para o projeto, conforme a configuração utilizada pela aplicação.
3. Verifique os scripts SQL ou migrations disponibilizados no repositório.
4. Configure os dados de conexão no arquivo `.env`, seguindo o modelo disponibilizado em `.env.example`.

**Importante:** não compartilhe credenciais reais do banco de dados. Cada pessoa deve configurar sua própria conexão local.

### 5.4. Executar o projeto

Com as dependências instaladas e o banco de dados configurado, execute:

```bash
npm start
```

A aplicação será iniciada conforme a configuração definida no projeto.

Caso o frontend e o backend possuam comandos de inicialização separados, consulte os scripts disponíveis no `package.json`.

## 6. Estrutura do projeto

A organização dos arquivos deve seguir a estrutura efetivamente utilizada no repositório. Entre os principais componentes estão:

- `index.html`: página inicial da aplicação.
- `css/`: arquivos responsáveis pela estilização.
- `js/`: scripts e funcionalidades do frontend.
- `assets/`: imagens, ícones e demais recursos visuais.
- `server/`: implementação do backend e da API.
- `database/`: scripts e arquivos relacionados ao banco de dados.
- `package.json`: informações do projeto e dependências.
- `.env.example`: modelo de configuração das variáveis de ambiente.
- `README.md`: documentação principal.

## 7. Banco de dados

O TRAINER WORK utiliza o **PostgreSQL** para armazenar e gerenciar as informações da plataforma.

Entre as principais tabelas utilizadas estão:

- `users`: usuários cadastrados.
- `sectors`: setores da empresa.
- `trainings`: treinamentos disponíveis.
- `exams`: avaliações.
- `assignments`: atribuições de treinamentos.
- `progress`: acompanhamento do progresso.
- `sessions`: sessões de acesso.
- `security_events`: eventos de segurança.
- `app_data`: dados auxiliares da aplicação.

## 8. Controle de versão

O projeto utiliza Git e GitHub para controle de versão, organização do código-fonte e acompanhamento das alterações realizadas durante o desenvolvimento.

O repositório é privado e permite o compartilhamento do projeto com os colaboradores autorizados.

## 9. Considerações finais

O TRAINER WORK busca oferecer uma solução centralizada para o gerenciamento de treinamentos empresariais, facilitando a organização dos conteúdos, o acompanhamento dos colaboradores e a administração das atividades de capacitação.

Este documento apresenta as principais tecnologias, os requisitos e as orientações necessárias para configurar e executar o projeto em um ambiente local.
