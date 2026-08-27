# Week 6 — Assignment 2: Seed & Typed Repository Queries

## Overview

This assignment rebuilds the Week 5 Task Management dataset and query set using **TypeORM with TypeScript**.

The implementation includes repository-based seeding, strongly typed query functions, TypeORM QueryBuilder usage, relationship handling, aggregation, and the optional challenge queries.

## Technologies

- TypeScript
- Node.js
- TypeORM
- PostgreSQL
- ts-node

## Assignment Structure

The main implementation is contained in:

- `src/seed.ts` — Database seed using TypeORM repositories
- `src/queries.ts` — Typed TypeORM repository queries
- `src/test-queries.ts` — Query execution and verification

## Seed Data

The seed creates the required Task Management data and includes the special cases required for testing.

Current seeded row counts:

| Table | Records |
|---|---:|
| users | 6 |
| projects | 3 |
| project_members | 8 |
| tasks | 16 |
| tags | 6 |
| task_tags | 26 |
| comments | 10 |

Special cases included:

- A project with zero tasks
- A user with zero assigned tasks
- A task with no assignee
- Tasks with overdue due dates
- Overdue tasks that are not completed
- A task with a NULL due date
- Tasks with zero comments

## Required Queries

The following typed functions are implemented:

### Q1 — Tasks by Project

`getTasksByProject(projectId: number): Promise<Task[]>`

Returns all tasks for a project ordered by due date ascending, with NULL due dates appearing last.

### Q2 — Tasks by Status

`countTasksByStatus(): Promise<{ status: string; count: number }[]>`

Groups tasks by status and returns numeric task counts using TypeORM QueryBuilder.

### Q3 — Users with Task Counts

`getUsersWithTaskCounts(): Promise<UserTaskCount[]>`

Returns every user with their assigned task count, including users with zero assigned tasks.

### Q4 — Tasks by Tag

`getTasksByTag(tagName: string): Promise<Task[]>`

Returns tasks associated with the specified tag using a parameterized QueryBuilder query.

### Q5 — Overdue Tasks

`getOverdueTasks(): Promise<Task[]>`

Returns tasks whose due date has passed and whose status is not `done`. The assignee relation is loaded for every returned task.

### Q6 — Top Completed Users

`getTopUsersByCompleted(limit: number): Promise<CompletedUserCount[]>`

Returns users ordered by the number of completed tasks in descending order and applies the requested limit.

## Optional Challenge — X1

The remaining Week 5 queries were also implemented:

- Q7 — Projects with no tasks
- Q8 — Average tags per task
- Q9 — Comments per task
- Q10 — Project members with project, user, and role information

These queries use typed QueryBuilder results and correctly handle zero-related records.

## Optional Challenge — X2

The seed is **idempotent**.

Running:

`npx ts-node src/seed.ts`

multiple times does not create duplicate records or produce unique constraint errors.

The database remains at the same row counts after repeated executions.

## Optional Challenge — X3

The complete seed process is wrapped in a TypeORM transaction.

All writes inside the transaction use the transaction manager. If an error occurs during the seed, the transaction rolls back so partial data is not left in the database.

Rollback behavior was tested by forcing an error and verifying that the database remained unchanged.

## Type Safety

The query module is implemented without `any`.

Raw PostgreSQL aggregate results are explicitly typed and converted from strings to numbers before being returned.

Example results include numeric values such as:

- Task counts
- Completed task counts
- Average tags per task
- Comment counts

This keeps the query layer fully compatible with TypeScript strict type checking.