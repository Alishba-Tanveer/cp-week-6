# Week 6 — TypeORM, Migrations & Typed Queries

## Overview

Week 6 focuses on rebuilding the Week 5 Task Management PostgreSQL database using TypeScript and TypeORM.

The week covers:

- TypeORM entities and relationships
- PostgreSQL integration
- Environment-based database configuration
- Database migrations
- Typed repository queries
- QueryBuilder
- Seed data
- Pagination
- The N+1 query problem
- Query logging and performance comparison

## Assignments

### Assignment 1 — Entities & Migration

- Configure TypeORM with PostgreSQL.
- Configure the DataSource using environment variables.
- Keep `synchronize` disabled.
- Create all required TypeORM entities.
- Model entity relationships.
- Implement enum columns.
- Implement the `ProjectMember` composite primary key.
- Configure the `Task`–`Tag` many-to-many relationship.
- Generate and inspect the database migration.
- Run and revert the migration successfully.

### Assignment 2 — Seed & Typed Repository Queries

- Rebuild the Week 5 seed data using TypeORM repositories.
- Meet the required minimum data volumes.
- Include required special cases for testing.
- Implement typed versions of the Week 5 queries.
- Use QueryBuilder for aggregation queries.
- Preserve users with zero tasks.
- Load required relations.
- Avoid `any`.
- Verify the project with TypeScript type checking.

### Assignment 3 — Advanced Queries & N+1 Problem

- Implement pagination using `take` and `skip`.
- Return both paginated tasks and the full matching count.
- Demonstrate the N+1 query problem.
- Enable TypeORM query logging.
- Record the query count before the fix.
- Fix the N+1 problem using joins.
- Load project, assignee, and tags efficiently.
- Record the query count after the fix.
- Document the results in `NOTES.md`.