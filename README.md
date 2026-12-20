# TODO Management App

## Overview

This is a local TODO management application that allows users to create, update, and delete tasks.
Authentication uses passkeys (WebAuthn), and data is stored in a local SQLite database.

## App URL

- todo app：https://next-todo-app1974.vercel.app/

## Features

- Passkey authentication (register / login / logout)
- Create, update, delete TODOs
- User-specific task management

## use tech

<!-- Badges -->
<table>
  <tr>
    <td>License</td>
    <td>Env</td>
    <td>Lang・Framework</td>
    <td>DB</td>
    <td>Editor</td>
  </tr>
  <tr>
    <td>
      <a href="./LICENSE">
        <img src="http://img.shields.io/badge/license-MIT-blue.svg?style=flat">
      </a>
    </td>
    <td>
      <img src="https://img.shields.io/badge/-Vercel-000000?style=flat&logo=vercel">
      <img src="https://img.shields.io/badge/-Supabase-008000?style=flat&logo=supabase">
      <br>
    </td>
    <td>
      <img src="https://img.shields.io/badge/-Next.js-000000?style=flat&logo=next.js">
      <img src="https://img.shields.io/badge/-Node.js-555.svg?logo=nodedotjs&style=flat">
      <img src="https://img.shields.io/badge/-CSS3-1572B6.svg?logo=css3&style=flat">
      <br>
      <img src="https://img.shields.io/badge/-JavaScript-276DC3.svg?logo=javascript&style=flat">
      <img src="https://img.shields.io/badge/-TypeScript-555.svg?logo=typescript&style=flat">
      <img src="https://img.shields.io/badge/-React-555.svg?logo=react&style=flat">
      <br>
    </td>
    <td>
      <img src="https://img.shields.io/badge/-PostgreSQL-555.svg?logo=postgresql&style=flat">
    </td>
    <td>
      <img src="https://img.shields.io/badge/-Visual%20Studio%20Code-007ACC.svg?logo=visual-studio-code&style=flat">
    </td>
  </tr>
</table>

## Backend / Infrastructure

- Hosting：Vercel
- BaaS：Supabase
    - PostgreSQL




## Getting Started

Install the dependencies and start the development server:

```bash
npm install
npx prisma migrate dev
npm run dev
```

`prisma migrate dev` applies the committed database migrations to the local SQLite database. Run it again after pulling changes that add new migrations.

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
