# Week 6 — Assignment 1: TypeORM Task Management Schema

## Overview

This assignment implements the Task Management database from Week 5 using **TypeORM, PostgreSQL, TypeScript, and database migrations**.

The assignment covers:

* TypeORM entity configuration
* PostgreSQL database connection
* Environment variable configuration
* Initial database migration
* Foreign keys and relationships
* Enum types
* Many-to-many relationships
* Database indexes
* Migration execution and rollback
* Query performance testing with `EXPLAIN ANALYZE`

## Database

Database name: `week6_assign1`

The application connects to PostgreSQL using environment variables.

The actual `.env` file is excluded from Git using `.gitignore`.

## Database Schema

The initial migration creates the following tables:

1. `users`
2. `projects`
3. `tasks`
4. `tags`
5. `task_tags`
6. `project_members`
7. `comments`
8. `migrations`

### Relationships

* A user can own multiple projects.
* A project contains multiple tasks.
* A task can have an optional assignee.
* A task can have multiple tags.
* A tag can belong to multiple tasks.
* A task can have multiple comments.
* A user can write multiple comments.
* Users can belong to projects through `project_members`.

## Enum Types

### Task Status

* `todo`
* `in_progress`
* `done`

### Project Member Role

* `owner`
* `admin`
* `member`
* `viewer`

## Foreign Key Behavior

The migration defines the following delete behavior:

* Deleting a project cascades to its tasks.
* Deleting a task cascades to its comments.
* Deleting a task cascades to its task-tag relationships.
* Deleting a user sets `assignee_id` to `NULL` for assigned tasks.
* Deleting a user is restricted when they own a project.
* Deleting a user is restricted when they are the author of comments.
* Deleting a project cascades to project memberships.
* Deleting a user cascades to project memberships.

## Initial Migration

Migration:

`1787656398948-InitialTaskManagementSchema.ts`

The migration creates the complete Task Management schema, including:

* Tables
* Primary keys
* Unique constraints
* PostgreSQL enum types
* Foreign keys
* Cascade/restrict/set-null behavior
* Join table indexes

The migration was successfully executed against PostgreSQL.

## Index Migration

Migration:

`1787658676279-AddTaskIndexes.ts`

The following indexes were added to the `tasks` table:

* `idx_tasks_project_status`
* `idx_tasks_status`
* `idx_tasks_assignee_id`
* `idx_tasks_project_id`

These indexes support common filtering and lookup operations involving projects, statuses, and assignees.

## Migration Commands

Install dependencies:

`npm install`

Run TypeScript type checking:

`npm run typecheck`

Build the project:

`npm run build`

Generate a migration:

`npm run migration:generate -- -d src/data-source.ts migrations/MigrationName`

Run migrations:

`npm run migration:run -- -d src/data-source.ts`

Revert the latest migration:

`npm run migration:revert -- -d src/data-source.ts`

## Verification

Both migrations were successfully executed.

The migration table confirmed:

* `InitialTaskManagementSchema1787656398948`
* `AddTaskIndexes1787658676279`

The database contains the expected tables:

* `comments`
* `migrations`
* `project_members`
* `projects`
* `tags`
* `task_tags`
* `tasks`
* `users`

The PostgreSQL enum types were also verified:

* `project_members_role_enum`
* `tasks_status_enum`

## Index Verification

Indexes were verified using PostgreSQL.

The following indexes were confirmed on the `tasks` table:

* `idx_tasks_assignee_id`
* `idx_tasks_project_id`
* `idx_tasks_project_status`
* `idx_tasks_status`

## Query Performance Testing

`ANALYZE` and `EXPLAIN ANALYZE` were used to inspect query execution plans.

Queries were tested for:

* Filtering by `project_id`
* Filtering by `project_id` and `status`
* Filtering by `assignee_id`
* Filtering by `status`

The current `tasks` table contains very little data, so PostgreSQL selected sequential scans. This is expected because an index is not necessarily faster than a sequential scan on a very small table.

## Performance Test With 20,000 Rows

A temporary performance table was created and populated with **20,000 test tasks**.

Indexes were created on:

* `project_id`
* `status`

After running `ANALYZE`, `EXPLAIN ANALYZE` was used again.

For the `status = 'done'` query, PostgreSQL used:

* Bitmap Heap Scan
* Bitmap Index Scan
* `idx_perf_tasks_status`

This demonstrates that indexes can become beneficial when the table contains a larger amount of data.

The temporary performance table was removed after testing.

## TypeScript Validation

TypeScript type checking completed successfully using:

`npm run typecheck`

No TypeScript errors were reported.

The project also has a build command configured:

`npm run build`

## Migration Rollback

Migration rollback was tested successfully.

The initial migration was reverted, removing:

* Tables
* Foreign keys
* Indexes
* Enum types
* Migration record

The migration was then executed again successfully.

This verifies that both the `up()` and `down()` migration paths work correctly.

## Security

Database credentials are stored in `.env` and are not committed to Git.

`.env.example` contains only placeholder configuration.

No database password or other secret credentials are included in the repository.

## Assignment Status

* [x] TypeScript project configured
* [x] TypeORM configured
* [x] PostgreSQL connection configured
* [x] Environment variables configured
* [x] `.env` excluded from Git
* [x] Initial TypeORM migration created
* [x] Required tables created
* [x] Primary keys configured
* [x] Unique constraints configured
* [x] PostgreSQL enums configured
* [x] Foreign keys configured
* [x] Cascade/restrict/set-null behavior configured
* [x] Many-to-many `task_tags` relationship configured
* [x] Initial migration executed successfully
* [x] Migration rollback tested
* [x] Migration re-run successfully
* [x] Task indexes created
* [x] Index migration generated
* [x] Index migration executed successfully
* [x] Indexes verified in PostgreSQL
* [x] `ANALYZE` executed
* [x] `EXPLAIN ANALYZE` queries tested
* [x] 20,000-row performance test completed
* [x] Index usage verified on larger dataset
* [x] Temporary performance data removed
* [x] TypeScript type checking passed
* [x] Project build configured

## Conclusion

Assignment 1 successfully implements the Week 5 Task Management database using TypeORM and PostgreSQL.

The schema, relationships, constraints, migrations, indexes, rollback behavior, and query performance have all been implemented and verified successfully. The performance testing also demonstrates how PostgreSQL query planning can change as the amount of data increases and how appropriate indexes can improve query execution.