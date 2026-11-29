# Portal Admin — Rossum

Área única do administrador para todos os SaaS (marca Rossum; antes ABianchi Tech): `https://app.rossum.com.br/saas/admin`.
Um login só; no menu do topo aparece cada nicho (Barbearias, Clínicas, Massagistas e os próximos) com os clientes, contratos e prazos de acesso.

| Pasta | O que é |
|---|---|
| `api/` | Laravel 13: login dos administradores e repasse para a área de administrador de cada produto |
| `web/` | Angular 22: telas do portal (início, e as telas de cada produto em `src/app/paginas/<produto>/`) |
| `servidor/` | `index.php` e `.htaccess` da pasta pública na HostGator (enviados pela publicação automática) |

## Onde paramos

- **13/11/2026 — primeira versão.** Portal com login próprio, tela inicial (números de cada produto e lista
  "Pedem atenção" com vencendo, carência, bloqueados e suspensos de todos os produtos) e a Barbearia completa
  (lista, nova barbearia com contrato, detalhe, renovar, suspender, reativar, nova senha do dono, baixar contrato).
  Nenhuma mudança no sistema da Barbearia. Testes: 12 da API e 3 do painel.
- Testado de ponta a ponta no PC, com a Barbearia local: cadastro com contrato anexado, senha provisória do dono,
  download do contrato e erros de validação vindos da Barbearia.

- **13/11/2026 — no ar** em `https://app.rossum.com.br/saas/admin`, publicado pelo GitHub Actions
  (repositório `AdrianoBianchiCros/saas-admin`). A primeira publicação revelou que o workflow da Barbearia supunha o
  sistema já instalado; aqui ele cria `bootstrap/cache` e `storage` e tolera o `artisan` ausente na primeira vez.

- **13/11/2026 — verificação em duas etapas** (mesmo funcionamento do MiniCRM). Em "Minha conta" (link no topo),
  o administrador ativa lendo o QR code no Google Authenticator, Microsoft Authenticator ou Authy e confirmando um
  código. Depois disso o login pede senha e o código de 6 dígitos (5 minutos e 5 tentativas por login; o mesmo
  código não entra duas vezes). Desativar pede a senha. A chave fica criptografada no banco com o `APP_KEY`
  (trocar o `APP_KEY` invalida as chaves: aí cada um desliga e ativa de novo). QR code gerado no próprio portal,
  sem biblioteca externa, conferido com um leitor de QR. Testes: 18 da API e 5 do painel.
- **Celular perdido:** no Terminal do cPanel,
  `cd /home4/adri0667/saas/admin && /opt/cpanel/ea-php83/root/usr/bin/php artisan admin:desligar-duas-etapas SEU@EMAIL`;
  entra só com e-mail e senha e ativa de novo.

- **27/11/2026 — plano Divulgação.** Na "Vigência do contrato" do cadastro e da renovação aparece **"Divulgação
  (parceria, sem mensalidade)"** (a opção vem da API de cada sistema): esconde forma de pagamento, mensalidade e taxa,
  explica a parceria e o botão vira "Ver termo de parceria (PDF)". Listas e detalhe mostram a etiqueta "Divulgação";
  o histórico mostra "desde dd/mm, sem vencimento". As regras (sem vencimento, sem faturas, termo de parceria) ficam
  nos sistemas. Testes: 19 da API e 8 do painel.

- **27/11/2026 — marca Rossum no topo.** O topo do portal mostra "Administração · Rossum" com o logo de
  rossum.com.br (`web/public/logo-rossum.png`) no lugar do "A"; o nome vem de `core/plataforma.ts` (também na tela
  de login). No app autenticador, as verificações em duas etapas ativadas daqui em diante aparecem como
  "Rossum Admin" (as já ativadas continuam funcionando com o nome antigo).

- **27/11/2026 — endereço pelo CEP no cadastro.** Ao completar os 8 números do CEP, o portal busca no **ViaCEP**
  (serviço público, chamado pelo navegador, como em Configurações dos sistemas) e preenche logradouro, bairro,
  cidade e UF, levando o cursor ao número. Serve quando o CNPJ não é informado (CPF) ou quando o CEP é trocado; o
  endereço que veio da busca do CNPJ não é sobrescrito. CEP inexistente ou ViaCEP fora do ar: aviso abaixo do campo.

- **27/11/2026 — modo escuro e ícone da Rossum.** Botão de lua/sol no topo, ao lado de "Minha conta": o padrão é
  claro e a escolha fica salva no navegador (`portal.tema`, `TemaService`; o `index.html` aplica antes de desenhar
  a página). As cores do escuro são o bloco `:root[data-tema='escuro']` de `styles.scss`, o mesmo da Barbearia.
  Ícone da aba igual ao de rossum.com.br (`favicon.ico`, `favicon-32.png` e `apple-touch-icon.png` em `web/public`).

- **27/11/2026 — cadastro completo, igual ao dos sistemas.** O portal ganhou o que a área de administrador dos
  sistemas tem desde 23/11: **busca pelo CNPJ** (Receita Federal, OpenCNPJ) preenchendo dados da empresa e endereço,
  **taxa de instalação**, **"Ver contrato (PDF)"** antes de cadastrar e contrato gerado e guardado quando não há anexo,
  "Gerar contrato (PDF)" no detalhe, dados da Receita no detalhe, **próxima fatura com "Confirmar recebimento e
  renovar"** (Pix informado pelo dono, também sinalizado na lista) e **"Excluir"** (tira do ar e guarda os dados).
  Campos com os nomes atuais ("Vigência do contrato", "Mensalidade"). Testado no PC pelo portal na Massagista:
  prévia do contrato, cadastro, detalhe com fatura, contrato gerado e exclusão (a busca de CNPJ só funciona na
  HostGator: o PHP do PC não tem os certificados).

- **27/11/2026 — Massagistas no portal e telas genéricas por nicho.** As telas da Barbearia viraram telas de
  **qualquer produto** (`web/src/app/paginas/produto/`, rotas `/:produto`, `/:produto/novo` e `/:produto/:id`): o menu
  do topo e os textos vêm de `api/config/produtos.php` (nome no menu, caminho da API e como o nicho chama o cliente,
  com a concordância: "Nova barbearia" / "Novo espaço"). Entrou o nicho **Massagistas** (`/massagista`, clientes =
  espaços, API `.../saas/massagista/api/admin/espacos`). O Início soma os clientes de todos os nichos. Domínio trocado
  para `app.rossum.com.br`. Testado no PC com a Barbearia e a Massagista locais (lista dos dois, cadastro, detalhe,
  suspender e reativar de um espaço pelo portal). Testes: 19 da API e 6 do painel.
  **Falta no servidor:** conta de serviço na Massagista e as linhas `MASSAGISTA_*` no `.env` do portal; trocar
  `BARBEARIA_URL` para o domínio novo (veja "Incluir um nicho novo").

- **29/11/2026 — Início com botões no lugar dos links.** Cada sistema do Início ganhou um cabeçalho com o nome,
  a contagem ("3 barbearias cadastradas") e o botão **"Ver barbearias →"** / **"Ver espaços →"**, no lugar do link
  azul. O "Abrir" da lista "Pedem atenção" virou botão pequeno de contorno. Testes do painel: 8.

- **29/11/2026 — "Esqueci a senha" no portal.** Link abaixo da senha na tela de login → `/esqueci-senha` (informa o
  e-mail) → e-mail com o link `/redefinir-senha?token=…&email=…` → nova senha → volta ao login com "Senha alterada".
  Mesmo comportamento da Barbearia: responde igual exista ou não o e-mail, só envia para administrador ativo, pede
  para aguardar 1 min entre pedidos, responde 503 se o servidor de e-mail recusar (erro no `laravel.log`), link vale
  60 min e uma vez só, e a troca encerra as sessões abertas (a verificação em duas etapas continua valendo no login).
  Tabela nova `password_reset_tokens` (a publicação roda a migration). O link usa `PAINEL_URL` ou, sem ele, o
  `APP_URL`. Entrou também o `php artisan email:testar SEU@EMAIL`. Testes: 23 da API e 8 do painel.
  **Falta no servidor:** as linhas `MAIL_*` no `.env` do portal (as mesmas da Barbearia, que já funcionam).

- **29/11/2026 — trocar o e-mail de acesso e cadastrar administradores pelo portal.** Em **Minha conta**, seção
  "Dados de acesso": troca o nome e o e-mail de login, confirmando com a senha atual (`PUT /api/auth/conta`; e-mail
  repetido é recusado). Item **Administradores** no menu do topo (`/administradores`): lista com e-mail, duas etapas,
  situação e data de cadastro; **"Novo administrador"** com nome, e-mail e senha inicial (já entra na hora); e
  **Desativar/Reativar** (desativar encerra as sessões dele; ninguém desativa a si mesmo). API em
  `AdministradorController` (`GET/POST /api/administradores`, `PATCH /api/administradores/{id}`). O `admin:criar`
  continua valendo pelo terminal. Testes: 27 da API e 9 do painel.

- **29/11/2026 — "Reenviar e-mail de cobrança" no detalhe do cliente.** Ao lado de "Confirmar recebimento e
  renovar" (só quando o dono tem e-mail). O portal busca o detalhe do cliente no produto e envia pelo próprio e-mail
  dele o mesmo aviso dos automáticos, agora com o **valor da fatura** em aberto; funciona em qualquer dia (inclusive
  vencido e bloqueado, com o texto certo). Recusa plano Divulgação e cliente sem vencimento; fica no registro de
  ações (`.../reenviar-cobranca`). API: `POST /api/cobrancas/{produto}/{id}`. Testes: 34 da API e 10 do painel.

- **29/11/2026 — avisos de vencimento centralizados no portal e cron único.** O comando `avisos:vencimento` lê a
  lista de clientes de **todos os produtos** (pela API de administrador de cada um) e manda e-mail ao dono quando
  faltam **15, 7, 3 e 1 dia(s), no dia e no dia seguinte** (dias em `config/vencimento.php`), com o botão "Ver minhas
  faturas" (`{url do produto}/painel/assinatura`). Pula cliente desativado, do plano Divulgação ou sem e-mail do dono.
  Roda de hora em hora das 9h às 20h; a tabela `avisos_vencimento` garante que cada aviso sai **uma vez só** e, se o
  e-mail ou um produto falhar, tenta de novo na hora seguinte. Um SaaS novo em `config/produtos.php` entra sozinho.
  A Barbearia e a Massagista deixaram de agendar o `assinaturas:avisos` (evita e-mail duplicado). Testes: 31 da API.

- **29/11/2026 — ordem do menu.** Início, Administradores e depois os sistemas em ordem alfabética (Barbearias,
  Massagistas…): um nicho novo em `api/config/produtos.php` entra sozinho no lugar certo, em qualquer posição do
  arquivo. Testes do painel: 10.

- **29/11/2026 — nicho Clínicas.** Bloco `clinica` em `api/config/produtos.php` (`/saas/clinica`, clientes = clínicas,
  API `.../saas/clinica/api/admin/clinicas`) e as linhas `CLINICA_*` no `.env.example`. No servidor, a primeira
  publicação da Clínica cria a conta de serviço e grava `CLINICA_URL`, `CLINICA_ADMIN_EMAIL` e `CLINICA_ADMIN_SENHA`
  no `.env` do portal sozinha (passo "Ligar ao Portal Admin" do `publicar.yml` da Clínica).

## O que falta

- ⬜ Criar o seu administrador no servidor (`admin:criar`, passo 6 abaixo) e testar a Barbearia pelo portal no navegador.
- ⬜ Trocar o cron do cPanel pela linha única (seção "Cron único") e conferir com `php artisan schedule:list`.
- ⬜ Colocar as linhas `MAIL_*` no `.env` do portal e testar o "Esqueci a senha" (`email:testar` antes).
- ⬜ Deixar o repositório `saas-admin` privado (está público).
- ⬜ Desativar o `/painel/admin` antigo da Barbearia (redirecionar para o portal) quando o portal estiver no ar.
- ⬜ Tela para ver o registro de ações (`registros`): hoje só fica gravado no banco.

## Cron único (todos os SaaS)

Um cron só no cPanel (Cron Jobs › **Uma vez por minuto**, `* * * * *`) roda o agendador de **todas** as pastas de
`/home4/adri0667/saas/` (portal, Barbearia, Massagista e qualquer SaaS novo, sem mexer no cPanel), cada uma em paralelo:

```
for d in /home4/adri0667/saas/*/; do [ -f "${d}artisan" ] && (cd "$d" && /opt/cpanel/ea-php83/root/usr/bin/php artisan schedule:run > /dev/null 2>&1 &); done
```

- **Portal:** avisos de vencimento da mensalidade de todos os produtos (`avisos:vencimento`, de hora em hora, 9h–20h).
- **Cada produto:** lembretes de WhatsApp (5 em 5 min) e a fila de e-mails (`queue:work`, todo minuto).
- Conferir: `cd /home4/adri0667/saas/admin && php artisan schedule:list` (e o mesmo em cada pasta).
- Testar os avisos na hora: `php artisan avisos:vencimento` na pasta do portal (responde quantos enviou).

## Como funciona

```
Navegador ──► /saas/admin/api/produtos/barbearia/barbearias ──► Portal (confere o login do administrador)
                                                                  │  entra com a conta de serviço
                                                                  ▼
                                    /saas/barbearia/api/admin/barbearias  (API que a Barbearia já tem)
```

- Os **dados ficam em cada produto** (banco e regras de prazo e bloqueio da Barbearia continuam na Barbearia).
  O portal guarda só os administradores, o token das contas de serviço (em cache) e o registro de ações.
- **Conta de serviço:** em cada produto existe um administrador criado para o portal (`php artisan admin:criar` no
  produto). O e-mail e a senha dela ficam no `.env` do portal. O portal entra com ela, guarda o token e entra de novo
  sozinho quando o token expira.
- No produto, as ações aparecem como feitas pela conta de serviço ("Registrado por" na Barbearia). Quem foi de fato
  fica na tabela `registros` do portal (administrador, produto, ação e resultado).
- O portal só repassa para `/api/admin/...` do produto e nunca para `auth/` (o login do produto é só dele).

### Incluir um nicho novo (ex.: Dentista)

Não precisa mexer nas telas: elas são as mesmas para todos os nichos.

1. No sistema novo: ter a API de administrador em `/api/admin/...` (mesmo modelo da Barbearia e da Massagista) e criar
   a conta de serviço no servidor: `php artisan admin:criar portal@rossum.com.br "Portal Admin"` (anote a senha).
2. `api/config/produtos.php`: copiar um bloco e ajustar `nome` (o que aparece no menu), `recurso` e `item` (caminho
   da lista na API e chave do cliente no JSON) e `cliente` (singular, plural e se é palavra feminina), lendo
   `DENTISTA_URL`, `DENTISTA_ADMIN_EMAIL`, `DENTISTA_ADMIN_SENHA` do `.env`. A partir da Clínica, o passo 3 é feito pela
   primeira publicação do sistema novo (passo "Ligar ao Portal Admin" do `publicar.yml` dele).
3. No `.env` do portal no servidor, as três linhas e depois `config:clear && config:cache`. Produto sem `url` não
   aparece no menu.

**Massagista (fazer uma vez no servidor):**
```
cd /home4/adri0667/saas/massagista && /opt/cpanel/ea-php83/root/usr/bin/php artisan admin:criar portal@rossum.com.br "Portal Admin"
```
No `.env` do portal (`/home4/adri0667/saas/admin/.env`):
```
BARBEARIA_URL=https://app.rossum.com.br/saas/barbearia
MASSAGISTA_URL=https://app.rossum.com.br/saas/massagista
MASSAGISTA_ADMIN_EMAIL=portal@rossum.com.br
MASSAGISTA_ADMIN_SENHA='a senha do comando acima'
```
e `cd /home4/adri0667/saas/admin && /opt/cpanel/ea-php83/root/usr/bin/php artisan config:clear && /opt/cpanel/ea-php83/root/usr/bin/php artisan config:cache`.

## Rodar no PC

```powershell
# API do portal (porta 8001)
cd api
composer.ps1 install
copy .env.example .env      # BARBEARIA_URL=http://localhost:8000 e a conta de serviço da Barbearia local
php artisan key:generate
php artisan migrate --seed  # administrador admin@demo.test / demo1234
php artisan serve --port=8001

# Barbearia (porta 8000), na pasta dela: php artisan serve
# Na Barbearia local a conta de serviço pode ser o admin@demo.test / demo1234 dela.

# Painel do portal (porta 4201)
cd web
npm ci
npx ng serve                # http://localhost:4201
```

Testes: `cd api; php artisan test` e `cd web; npx ng test --watch=false`.

## Publicação (HostGator)

| Endereço | O que é |
|---|---|
| `app.rossum.com.br/saas/admin` | Telas do portal (Angular) |
| `app.rossum.com.br/saas/admin/api` | API do portal |
| `app.rossum.com.br/saas/admin/up` | Conferência de que está no ar |

| Pasta no servidor (`/home4/adri0667`) | Conteúdo |
|---|---|
| `saas/admin` | Laravel (código, `vendor`, `.env`), fora da pasta pública |
| `app.rossum.com.br/saas/admin` | Painel compilado + `servidor/index.php` + `servidor/.htaccess` |

O `.htaccess` manda `/api` e `/up` para o Laravel e o resto para o painel. Não precisa de link `storage`
(o portal não guarda arquivos: o contrato vai direto para a Barbearia) nem de cron (não há tarefas agendadas nem fila).

### Publicação automática (GitHub Actions)

`.github/workflows/publicar.yml` é o mesmo da Barbearia, com os caminhos de `/saas/admin`: a cada push na `main` roda os
testes, monta o Laravel e o painel, põe em manutenção, envia por rsync, roda as migrations e confere `/up`.
Enquanto a variável `PUBLICAR_AUTOMATICO` não for `true`, o push só roda os testes.

**Secrets do repositório** (Settings › Secrets and variables › Actions), **os mesmos valores da Barbearia**:
`SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_KEY`, `SSH_KNOWN_HOSTS`. **Variable:** `PUBLICAR_AUTOMATICO` = `true`.
O workflow usa o environment `producao` (é criado sozinho na primeira execução).

### Primeira instalação no servidor (uma vez)

1. **Banco MySQL** (cPanel › Bancos de dados MySQL): criar `adri0667_admin` e dar ao usuário `adri0667_abianchi`
   todos os privilégios nele.
2. **Pastas:** criar `/home4/adri0667/saas/admin` e `/home4/adri0667/app.rossum.com.br/saas/admin`.
3. **Conta de serviço na Barbearia** (Terminal do cPanel ou SSH), anotando a senha que digitar:
   ```
   cd /home4/adri0667/saas/barbearia && /opt/cpanel/ea-php83/root/usr/bin/php artisan admin:criar portal@rossum.com.br "Portal Admin"
   ```
4. **`.env`** em `/home4/adri0667/saas/admin` (a partir do `api/.env.example`):
   - `APP_NAME="Portal Admin"`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://app.rossum.com.br/saas/admin`;
   - `APP_KEY`: gerar no PC com `php artisan key:generate --show` e colar;
   - `DB_CONNECTION=mysql`, `DB_HOST=localhost`, `DB_DATABASE=adri0667_admin`, `DB_USERNAME=adri0667_abianchi`,
     `DB_PASSWORD="..."` (**entre aspas**, lição da Barbearia);
   - `FRONTEND_URL=https://app.rossum.com.br`;
   - e-mail do "Esqueci a senha" (mesmos valores da Barbearia): `MAIL_MAILER=smtp`, `MAIL_HOST=smtp.titan.email`,
     `MAIL_PORT=465`, `MAIL_SCHEME=smtps`, `MAIL_USERNAME` e `MAIL_FROM_ADDRESS` = `nao-responda@rossum.com.br`,
     `MAIL_PASSWORD='...'` (**senha de app** do Titan, entre aspas simples), `MAIL_FROM_NAME="Rossum"`;
   - `BARBEARIA_URL=https://app.rossum.com.br/saas/barbearia`, `BARBEARIA_ADMIN_EMAIL=portal@rossum.com.br`,
     `BARBEARIA_ADMIN_SENHA='...'` (a senha do passo 3, entre aspas simples).
5. **Primeira publicação:** rodar à mão em Actions › Publicar na HostGator › Run workflow. Ela envia o código, o
   `index.php` e o `.htaccess` e roda as migrations.
6. **Seu administrador no portal** (Terminal do cPanel ou SSH; a senha é pedida sem aparecer):
   ```
   cd /home4/adri0667/saas/admin && /opt/cpanel/ea-php83/root/usr/bin/php artisan admin:criar SEU@EMAIL "Seu Nome"
   ```
7. **Conferir:** `https://app.rossum.com.br/saas/admin/up` mostra "Application up"; entrar em
   `https://app.rossum.com.br/saas/admin` e abrir Barbearia.

PHP 8.3 e HTTPS já valem para todo o subdomínio `app` (configurados na Barbearia).
Se o GitHub "não conseguiu abrir conexão", é o firewall da HostGator: Re-run ou esperar 30–60 min.
Depois de mudar o `.env` no servidor, rodar `config:clear` e `config:cache`.
