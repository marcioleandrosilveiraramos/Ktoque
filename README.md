# KTOQUE — Escolinha de Futebol

Aplicativo independente do Mr-personal.

## Tecnologias
- Vite + JavaScript
- Supabase Auth e banco de dados
- Edge Function `username-login`

## Supabase
Projeto: `lvqwczqhcgphudjexhfv` (sa-east-1).

A autenticação usa o Supabase Auth por trás de um nome de usuário. O nome é normalizado para minúsculas e sem acentos e associado ao identificador interno `<usuario>@login.ktoque.app`. A senha nunca é armazenada nesta aplicação.

## Primeiro acesso
O perfil possui `must_change_password`. Quando verdadeiro, a tela exige a troca da senha antes de abrir o painel.

## Desenvolvimento
```sh
npm install
npm run dev
npm run build
```

## Situação
A base de login e a estrutura visual inicial foram preparadas. Antes de liberar para usuários, ainda é necessário criar a conta administrativa inicial e os usuários no Supabase Auth, definir o processo seguro de redefinição de senha e concluir os módulos de gestão. O site Cloudflare publicado não é alterado por este repositório.
