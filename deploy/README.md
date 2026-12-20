# Implantação na VPS Hostinger

O projeto executa frontend, backend e PostgreSQL em containers Docker. O Nginx do host termina o HTTPS para `ticlassroom.professor-anderson.com` e encaminha a aplicação para `127.0.0.1:3035`.

## Arquitetura

O serviço `postgres` fica somente na rede Docker e usa o volume persistente `postgres_data`. O backend Spring Boot acessa o banco pelo hostname Docker `postgres` na porta 5432. O frontend Nginx é publicado localmente em `127.0.0.1:3035` e encaminha `/api` e `/ws` para o backend.

## Preparação

Instale Docker, o plugin Docker Compose e Nginx na VPS. Copie o `.env` fornecido para a raiz do projeto, mantenha `chmod 600` e confira os valores de produção.

```bash
cp .env /caminho/do/projeto/.env
chmod 600 .env
nano .env
docker compose up -d --build

docker compose ps
docker compose logs -f backend
```

Não publique as portas 5432 ou 8080 na internet. O Compose mantém PostgreSQL, backend e Ollama restritos ao ambiente Docker/loopback e publica o frontend localmente em `127.0.0.1:3035`.

## Nginx e TLS

Copie `deploy/nginx-devops-classroom.conf` para `/etc/nginx/sites-available/ticlassroom.professor-anderson.com.conf`, crie o link simbólico e valide a configuração.

```bash
sudo ln -s /etc/nginx/sites-available/ticlassroom.professor-anderson.com.conf /etc/nginx/sites-enabled/ticlassroom.professor-anderson.com.conf
sudo nginx -t
sudo systemctl reload nginx
```

Depois, emita o certificado TLS com Certbot para o domínio e recarregue o Nginx. O proxy `/api` preserva o prefixo usado pelos controllers Spring. O proxy `/ws` mantém os headers `Upgrade` e `Connection` necessários ao SockJS/STOMP.

## Diagnóstico

```bash
docker compose ps
docker compose logs --tail=200 postgres
docker compose logs --tail=200 backend
docker compose logs --tail=100 frontend
curl -I http://127.0.0.1:3035/
curl -i http://127.0.0.1:3035/api/auth/login
sudo nginx -t
sudo ss -lntp | grep -E ':80|:443|:3035'
```

Se o backend não iniciar, verifique primeiro se o serviço `postgres` está `healthy` e se `DB_NAME`, `DB_USER` e `DB_PASSWORD` no `.env` estão corretos. Em uma instalação nova, o banco é criado automaticamente. Não remova o volume `postgres_data` em uma instalação com dados sem possuir backup.
