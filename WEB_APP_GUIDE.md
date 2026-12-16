# Next Todo App のしくみ

この資料では、このプロジェクトが「どんなWebアプリか」と「画面を開いてからデータが保存されるまで」を、Next.jsを学び始めた人向けに説明します。説明はREADMEの記述ではなく、現在のソースコードと `prisma/schema.prisma` を基準にしています。

## 1. アプリの概要

Next Todo App は、パスキーでユーザーを識別し、自分専用のタスクを作成・編集・削除するアプリです。タスクにはタイトル、説明、期限、状態があります。タスクとユーザー、パスキー、ログインセッションは Prisma 経由でSQLiteに保存されます。

画面は主に2つです。

- `/login`：パスキーでログインする、または表示名を入力して新規登録する画面
- `/`：ログイン中のユーザーのタスク一覧と追加フォームを表示する画面

ログインには WebAuthn（パスキー）のチャレンジと署名検証を使います。ログイン後はランダムなセッショントークンをHTTP-only Cookieに置き、DBにはトークンそのものではなくハッシュを保存します。

## 2. 全体像

```mermaid
flowchart TD
  B[ブラウザー]
  N[Next.js アプリケーション]
  P[Server Components / Server Actions / Route Handler]
  A[認証処理: WebAuthn・Cookie]
  PR[Prisma]
  DB[(SQLite: prisma/dev.db)]
  AUTH[ブラウザー/端末のパスキー認証器]

  B --> N --> P
  P --> A
  P --> PR --> DB
  B <-->|チャレンジと署名| AUTH
  A --> PR
```

ブラウザーは画面を表示してボタン操作を受け持ちます。ユーザー確認、DBアクセス、セッション確認などの信頼が必要な処理はサーバー側で行います。PrismaはアプリのTypeScriptコードとDBの間をつなぎます。

## 3. Next.jsの基本用語をこのアプリに当てはめる

### App RouterとURL

このプロジェクトは `src/app` 以下のファイル配置からURLを作る **App Router** を使います。

| ファイル | URL・役割 |
|---|---|
| `src/app/page.tsx` | `/` のタスク一覧ページ |
| `src/app/login/page.tsx` | `/login` のログイン・登録ページ |
| `src/app/layout.tsx` | ページ共通のHTML、フォント、ヘッダー |
| `src/app/api/auth/[...nextauth]/route.ts` | `/api/auth/...` のPOST APIをまとめて処理 |

`page.tsx` はページ、`layout.tsx` はその配下で共有する外枠です。`[...nextauth]` は可変長のURL部分を受け取る catch-all Route Handler で、このコードでは受け取ったパスによって登録・認証・ログアウトを振り分けます。

### Server ComponentとClient Component

App Routerでは、特に指定しないコンポーネントは原則サーバーで実行される **Server Component** です。`src/app/page.tsx` はその例で、サーバー側でログインユーザーとタスクを取得し、HTMLを作って返します。

ファイル先頭に `'use client'` があるものは **Client Component** です。ブラウザー上で状態やイベントを扱います。

- `src/app/login/page.tsx`：フォーム状態、クリック、パスキーAPI呼び出し
- `src/components/AddTodoForm.tsx`：フォームの開閉、送信中状態
- `src/components/TodoItem.tsx`：編集状態、削除確認、クリックイベント
- `src/components/Header.tsx`：ログアウトボタン

Client Componentからでもサーバー処理は呼べます。このアプリでは、タスク更新に Server Action、パスキー認証に Route Handler を使い分けています。

### Server ActionとRoute Handler

- **Server Action** はサーバー上で実行する関数です。`src/app/actions/todo.ts` の `'use server'` が宣言する `getTodos`、`createTodo`、`updateTodo`、`deleteTodo` が該当します。
- **Route Handler** はURLに対するHTTP処理です。`src/app/api/auth/[...nextauth]/route.ts` の `POST` がパスキー認証・登録・ログアウトのAPIリクエストを処理します。

どちらもサーバー側で実行されますが、呼び出し方が異なります。フォームや編集UIから型付き関数のように呼ぶ処理はServer Action、ブラウザーのWebAuthnフローのように明示的なHTTPリクエストが必要な処理はRoute Handlerになっています。

## 4. 画面表示からタスク取得まで

`/` にアクセスしたときの順番です。

1. Next.jsが `src/app/page.tsx` の `Home` をサーバーで実行します。
2. `getCurrentUser()` がCookieのセッショントークンを読み、ハッシュ化してDBのSessionを探します。
3. セッションがなければ `/login` へリダイレクトします。
4. ログイン済みなら `getTodos()` を実行します。
5. `getTodos()` はもう一度ユーザーを確認してから、`userId` が一致するTodoだけを作成日時の降順で読みます。
6. `Home` が `AddTodoForm` と各 `TodoItem` をHTMLとして組み立てて返します。

```mermaid
sequenceDiagram
  participant U as ブラウザー
  participant N as page.tsx (サーバー)
  participant A as auth.ts / todo.ts
  participant D as Prisma・SQLite
  U->>N: GET /
  N->>A: getCurrentUser()
  A->>D: セッションとユーザーを検索
  D-->>A: ユーザー / セッションなし
  A-->>N: ユーザー情報
  alt ログイン済み
    N->>A: getTodos()
    A->>D: このuserIdのTodoを検索
    D-->>N: タスク一覧
    N-->>U: 一覧ページを表示
  else 未ログイン
    N-->>U: /loginへリダイレクト
  end
```

## 5. パスキー登録とログイン

パスキー処理は、ブラウザー側とサーバー側が連携します。秘密鍵をサーバーへ送るのではなく、認証器がチャレンジに応じた署名を返し、サーバーが保存済み公開鍵で検証します。

### 新規登録

1. ユーザーが表示名を入力して登録を押します。
2. ブラウザーが `/api/auth/passkey/register/options` に表示名をPOSTします。
3. サーバーが登録オプション（チャレンジを含む）を作り、短時間有効な署名付き状態Cookieに登録情報を保存します。
4. `@simplewebauthn/browser` の `startRegistration` がOS・ブラウザーの認証器を使ってパスキーを作成します。
5. 返された公開情報と署名を `/api/auth/passkey/register/verify` にPOSTします。
6. サーバーがチャレンジ、接続元、RP ID、ユーザー検証を確認します。
7. 検証成功時にUserとPasskeyをDBに作成し、セッションを作ります。
8. ブラウザーは `/` に移動します。

### ログイン

1. ブラウザーが `/api/auth/passkey/authenticate/options` を呼び、サーバーからチャレンジを受け取ります。
2. ブラウザーが `startAuthentication` を呼び、認証器に本人確認を求めます。
3. 認証器が返した署名を `/api/auth/passkey/authenticate/verify` に送ります。
4. サーバーはPasskeyをDBから取得し、保存された公開鍵・カウンターとチャレンジ等を使って署名を検証します。
5. 成功したらカウンターと最終使用日時を更新し、セッションを作ります。
6. ブラウザーは `/` に移動します。

セッションCookieは `httpOnly`、`sameSite: 'lax'` で、productionでは `secure` になります。有効期間は30日です。パスキー処理中の状態Cookieは5分有効です。サーバー設定の既定値は `src/lib/passkey.ts` にあり、RP名・RP ID・originは環境変数で上書きできます。

## 6. タスクの追加・編集・削除

### 追加

1. `AddTodoForm` のボタンで入力フォームを開きます。
2. `<form action={handleSubmit}>` が入力値から `FormData` を作ります。
3. `handleSubmit` がサーバー関数 `createTodo(formData)` を呼びます。
4. `createTodo` はサーバーでログインユーザーを特定し、入力値を読み、`prisma.todo.create` でTodoを保存します。
5. 保存後 `revalidatePath('/')` でトップページを再取得対象にし、一覧が新しい内容で表示されます。

### 編集・削除

`TodoItem` はClient Componentです。編集ボタンを押すと入力欄に切り替わり、保存時に `updateTodo(id, data)` を呼びます。削除ボタンでは確認ダイアログの後に `deleteTodo(id)` を呼びます。両方ともサーバー側でログインユーザーを確認し、対象Todoの `id` と `userId` が一致することを確認してからDBを更新・削除します。成功後はトップページを再検証します。

この `userId` 条件が、別のユーザーのタスクを操作できないようにするための重要なサーバー側チェックです。画面にボタンを表示するだけではアクセス制御になりません。

## 7. データの形

定義元は `prisma/schema.prisma` です。

| モデル | 主な項目 | 関係 |
|---|---|---|
| `User` | ID、表示名、作成・更新日時 | Passkey、Session、Todoを複数持つ |
| `Passkey` | 認証器ID、公開鍵、カウンター、端末情報 | 1人のUserに属する |
| `Session` | トークンのハッシュ、有効期限 | 1人のUserに属する |
| `Todo` | タイトル、説明、期限、状態、作成日時 | 1人のUserに属する |

`@relation` はテーブル同士の関係、`@@index` は検索を速くするための索引です。ユーザー削除時には関連するデータも削除する `onDelete: Cascade` が設定されています。Todoの状態は文字列で、コード上は `NOT_STARTED`、`IN_PROGRESS`、`COMPLETED` を使っています。

## 8. ファイルを読む順番

機能の全体像をつかむには、次の順で読むと追いやすいです。

1. `package.json` — Next.jsやPrismaなど、使っているライブラリーと実行コマンド
2. `src/app/layout.tsx` — 全ページの共通外枠
3. `src/app/page.tsx` — メインページとログイン確認
4. `src/components/AddTodoForm.tsx`、`TodoItem.tsx` — ブラウザー上の操作
5. `src/app/actions/todo.ts` — タスク操作のサーバー処理
6. `src/lib/auth.ts` — Cookie・セッション・現在のユーザー
7. `src/app/api/auth/[...nextauth]/route.ts` — パスキーAPI
8. `prisma/schema.prisma` — DBに保存するデータの定義
9. `src/lib/prisma.ts` — Prisma Clientの共有インスタンス

## 9. ローカルで動かす

`package.json` に定義された主なコマンドは次の通りです。

```bash
npm install
npx prisma migrate dev
npm run dev
```

`prisma migrate dev` でコミット済みのmigrationをローカルSQLiteデータベースに適用してから、`http://localhost:3000` を開きます。Prismaのインストール後処理では `prisma generate` が実行され、アプリから使うDBクライアントが生成されます。現在の `schema.prisma` は `file:./dev.db` を参照するSQLite設定です。パスキーはブラウザーとRP ID・originの組み合わせに依存するため、ローカル以外で動かす場合はホスト名に合わせた設定が必要です。

## 10. 読むときに知っておきたい現状と注意点

- READMEにはSupabase/PostgreSQLと書かれていますが、現在の `prisma/schema.prisma` はSQLiteの `prisma/dev.db` を指定しています。デプロイ時の実際のDB接続先や環境変数は、コードだけでは確定できません。
- READMEに記載された公開URLが現在も稼働しているか、またその環境がこのSQLite設定を使っているかは、このリポジトリからは確認できません。
- パスキー設定の既定値は `localhost` 向けです。productionでは `PASSKEY_SECRET` の設定が必須で、実際のドメインに合わせて `PASSKEY_RP_ID` と `PASSKEY_ORIGIN` も確認する必要があります。
- `getCurrentUser()` は期限切れセッションを未ログインとして扱いますが、期限切れレコードをその場で削除する処理は見当たりません。
- いくつかの画面テキストやエラーメッセージは、ソース上で文字化けして見えます。日本語ラベルを変更するときは、ファイルの文字コードと保存内容も確認してください。

これらは現在のコードから読み取れる構成上の事実です。実際の本番環境・デプロイ設定はVercel等の管理画面や環境変数の設定を別途確認してください。
