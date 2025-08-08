# Prisma

We use prisma as the database ORM layer. For now it persists to sqlite but we can upgrade to postgresql in one line when project gets larger.

You define the data model in `prisma/schema.prisma` and it saves the db under `prisma/sqlite.db`. When you make a change to the schema, you should run:
1. `npx prisma format` (format the schema file)
2. `npx prisma db push` (apply changes to db)
3. `npx prisma generate client`

If running for the first time, seed the db with 
- `npm run prisma:seed`