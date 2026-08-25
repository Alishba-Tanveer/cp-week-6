# Week 6 - Assignment 1 Notes

## X2 - Task Indexes

Added the following indexes to the `tasks` table:

- `idx_tasks_project_id` on `tasks(project_id)`
- `idx_tasks_assignee_id` on `tasks(assignee_id)`
- `idx_tasks_status` on `tasks(status)`
- `idx_tasks_project_status` on `tasks(project_id, status)`

The indexes were created through the TypeORM migration:

`1787658676279-AddTaskIndexes.ts`

The migration was successfully executed against the `week6_assign1` database.

## X3 - Query Plans and Performance

Ran `ANALYZE tasks` and used `EXPLAIN ANALYZE` to inspect queries filtering by:

- `project_id`
- `assignee_id`
- `status`
- `project_id` and `status`

The actual `tasks` table is currently empty, so PostgreSQL selected sequential scans. This is expected because an index is not beneficial for a very small or empty table.

A temporary `perf_test_tasks` table was created with 20,000 rows to demonstrate index behavior.

Indexes were created on:

- `perf_test_tasks(project_id)`
- `perf_test_tasks(status)`

After running `ANALYZE`, the status query used:

- `Bitmap Heap Scan`
- `Bitmap Index Scan`
- `idx_perf_tasks_status`

The query returned 6,667 rows with an execution time of approximately 2.690 ms.

The performance table was dropped after testing.

## Migration Verification

The database contains two executed TypeORM migrations:

1. `InitialTaskManagementSchema1787656398948`
2. `AddTaskIndexes1787658676279`

The schema contains the required tables, enum types, foreign keys, and task indexes.
