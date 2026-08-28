# Assignment 3 — Advanced Queries & the N+1 Problem

## Overview

This assignment demonstrates advanced querying techniques with TypeORM and PostgreSQL, including:

* Offset-based pagination using `take` and `skip`
* Correct total-count pagination using `getManyAndCount()`
* Demonstration of the N+1 query problem
* Efficient relation loading using `leftJoinAndSelect`
* Pagination with a many-to-many relation
* Query-count comparison before and after fixing N+1
* Large dataset testing
* Comparison of TypeORM relation-loading strategies
* Cursor-based pagination

The required sections are:

* W1 — Pagination
* W2 — N+1 demonstration
* C1 — Joined relation loading
* C2 — N+1 query-count comparison
* C3 — Pagination with many-to-many tags

The optional challenge sections are:

* X1 — Larger dataset N+1 demonstration
* X2 — Relation-loading strategy comparison
* X3 — Cursor-based pagination

---

# W1 — Pagination with `take` and `skip`

## Requirement

Implement:

`listTasks({ page, pageSize })`

The function must return:

* `items` — tasks on the requested page
* `total` — total number of matching tasks
* `page` — requested page number

The important requirement is that `total` must represent the **full number of matching tasks**, not merely the number of tasks returned on the current page.

## Implementation

The function uses TypeORM:

* `take()`
* `skip()`
* `getManyAndCount()`

The query is ordered by task ID in ascending order.

The offset is calculated as:

`(page - 1) * pageSize`

`getManyAndCount()` returns both the requested page and the full matching count.

## Test

The test uses:

* Page size = `5`
* Page 1
* Page 2

## Results

The large test dataset currently contains:

`516 tasks`

Page 1 returns:

* IDs `20001` through `20005`
* `5` items
* Total = `516`

Page 2 returns:

* IDs `20006` through `20010`
* `5` items
* Total = `516`

The verification confirms:

* Page 1 contains 5 items
* Page 2 contains 5 items
* Page 1 differs from Page 2
* Both pages report the same full task count

The generated SQL uses:

`LIMIT 5 OFFSET 0`

for page 1 and:

`LIMIT 5 OFFSET 5`

for page 2.

## Verification

The test script explicitly checks:

* Page 1 and Page 2 contain different task IDs
* Both pages contain the expected number of items
* Both pages report the same full `total`
* The requested page numbers are correct

## W1 Conclusion

Pagination is implemented correctly using `take`, `skip`, and `getManyAndCount()`.

The returned `total` represents the complete number of matching tasks rather than the number of tasks on the current page.

With the current test dataset, the full task count is `516`.

---

# W2 — Demonstrating the N+1 Problem

## Requirement

Demonstrate the N+1 query problem by:

1. Loading the tasks.
2. Loading one relation separately for every task.
3. Observing the generated SQL queries through TypeORM logging.

## Query Logging

Query logging is enabled in `src/data-source.ts`:

`logging: true`

This makes the generated SQL queries visible in the terminal.

## Implementation

The function:

`listTasksNaive()`

first loads all tasks.

It then loops through every task and executes a separate query to load that task's project.

Conceptually, the process is:

`1 task-list query + N project queries`

Therefore:

`Total queries = 1 + N`

## Current Dataset

The large dataset used by the challenge contains:

`516 tasks`

The naive relation-loading pattern therefore scales as:

`1 + 516 = 517 queries`

The X1 output visibly demonstrates the pattern: one initial task query is followed by individual project queries such as:

`WHERE "Task"."id" IN ($1)`

for each task.

## Observed Behavior

The generated SQL clearly shows repeated project queries for individual task IDs:

* Task `20001`
* Task `20002`
* Task `20003`
* Task `20004`
* Task `20005`
* and so on

This confirms the N+1 pattern.

The initial query loads the tasks, while additional queries are issued to retrieve the project relation for individual tasks.

## W2 Conclusion

The implementation clearly demonstrates the N+1 problem.

For every additional task, another relation query can be executed.

This is inefficient because the number of database round trips grows linearly with the number of returned tasks.

The large dataset makes this behavior especially visible.

---

# C1 — Fixing the N+1 Problem

## Requirement

Load every task together with:

* Project
* Assignee
* Tags

using joins rather than executing separate relation queries for every task.

## Implementation

The function:

`listTasksWithRelations()`

uses:

`leftJoinAndSelect('task.project', 'project')`

`leftJoinAndSelect('task.assignee', 'assignee')`

`leftJoinAndSelect('task.tags', 'tag')`

All requested relations are loaded through the same QueryBuilder operation.

## Verification

The C1 test output confirms:

* `C1 measured SQL queries: 1`
* `Joined tasks loaded: 516`
* `Project, assignee, and tags populated: true`

The generated SQL contains joins involving:

* `tasks`
* `projects`
* `users`
* `task_tags`
* `tags`

The output also demonstrates that nullable assignees are handled correctly. For example, task `20004` has no assignee and is returned with a `null` assignee value.

The first ten returned tasks also show their populated project, assignee, and tags.

## Query Count

The joined implementation performs:

`1`

SQL query to retrieve the tasks together with the requested relations.

This avoids the repeated relation queries demonstrated by the naive implementation.

## C1 Conclusion

The N+1 relation-loading pattern has been replaced with join-based loading.

The project, assignee, and tags are retrieved together through one SQL statement instead of performing one relation query per task.

The test successfully loaded all `516` tasks with their requested relations using `1` measured SQL query.

---

# C2 — N+1 Query Count Comparison

## Requirement

Measure the query count before and after fixing the N+1 problem using the same dataset.

## Before — Naive Loading

Function:

`listTasksNaive()`

The naive approach follows:

`1 + N`

queries.

With the current dataset:

`N = 516`

Therefore the expected pattern is:

`1 + 516 = 517 queries`

The query breakdown is:

| Implementation    | Tasks | Query Pattern |
| ----------------- | ----: | ------------: |
| Naive N+1 loading |   516 |       `1 + N` |

## After — Joined Loading

Function:

`listTasksWithRelations()`

The task, project, assignee, and tags are loaded using joins.

The C1 measurement confirms:

`1 SQL query`

The comparison is therefore:

| Implementation          | Tasks | Query Count / Pattern |
| ----------------------- | ----: | --------------------: |
| Naive N+1 loading       |   516 |               `1 + N` |
| Joined relation loading |   516 |                   `1` |

For the current dataset, the naive approach scales to approximately:

`517 queries`

while the joined implementation uses:

`1 query`

## Test Verification

The test suite measures SQL activity through TypeORM logging/query counting.

The X1 large-dataset output visibly confirms the repeated relation-query pattern of the naive implementation.

The C1 output confirms:

`C1 measured SQL queries: 1`

and:

`Joined tasks loaded: 516`

## Explanation

The naive implementation performs:

`1 task query + N project queries`

The joined implementation performs:

`1 joined query`

As the number of tasks increases, the difference becomes increasingly significant.

## C2 Conclusion

The N+1 problem is successfully demonstrated and addressed.

The relation-loading strategy changes from a pattern of:

`1 + N`

to:

`1`

joined query for the tested relation-loading operation.

---

# C3 — Pagination with Many-to-Many Tags

## Requirement

Combine pagination with the many-to-many `tags` relation and verify that the total count remains the number of distinct tasks.

## Implementation

The function:

`listTasksWithTags({ page, pageSize })`

uses:

`leftJoinAndSelect('task.tags', 'tag')`

together with:

* `take()`
* `skip()`
* `getManyAndCount()`

## Why Distinct Tasks Matter

A many-to-many relation can multiply SQL rows.

For example, if one task has three tags, the SQL join can produce multiple joined rows for that task.

Therefore, counting raw joined rows could incorrectly produce a larger total.

TypeORM's pagination/count handling ensures that the returned task count represents distinct task entities.

## Test

The test uses:

* Page size = `5`
* Page 1
* Page 2

## Results

The current dataset contains:

`516 distinct tasks`

### Tagged Page 1

The first page contains:

|    ID | Title                | Tags              |
| ----: | -------------------- | ----------------- |
| 20001 | Create wireframes    | frontend, feature |
| 20002 | Build homepage       | frontend, urgent  |
| 20003 | Fix navigation bug   | frontend, bug     |
| 20004 | Review accessibility | frontend, feature |
| 20005 | Optimize images      | frontend          |

Page 1:

* Item count = `5`
* Total = `516`

### Tagged Page 2

The second page contains:

|    ID | Title                    | Tags              |
| ----: | ------------------------ | ----------------- |
| 20006 | Add contact form         | frontend, feature |
| 20007 | Update footer            | frontend          |
| 20008 | Write SEO metadata       | frontend, urgent  |
| 20009 | Design login screen      | frontend, feature |
| 20010 | Implement authentication | backend, feature  |

Page 2:

* Item count = `5`
* Total = `516`

The test output confirms:

* Tagged Page 1 total = `516`
* Tagged Page 2 total = `516`
* Tagged Page 1 item count = `5`
* Tagged Page 2 item count = `5`
* Tagged Page 1 differs from Page 2 = `true`
* Total is distinct task count = `516`

## Generated SQL

TypeORM performs pagination/count processing for the collection join.

The generated count query uses:

`COUNT(DISTINCT("task"."id"))`

This prevents multiple tag rows belonging to the same task from incorrectly increasing the total.

The pagination query also uses a distinct task-ID selection before retrieving the full task/tag rows.

## C3 Conclusion

Pagination continues to work correctly when the many-to-many `tags` relation is joined.

The returned `total` represents the number of distinct tasks rather than the number of SQL rows created by the many-to-many join.

The current test successfully returns two different five-item pages while maintaining a total of `516` distinct tasks.

---

# X1 — Larger Dataset N+1 Demonstration

## Requirement

Demonstrate that the N+1 problem becomes significantly more expensive when the dataset grows.

## Large Seed

The file:

`src/seed-large.ts`

generates:

`500`

additional challenge tasks.

The seed is designed to be repeatable and avoids creating duplicate X1 challenge tasks by checking existing titles first.

The generated tasks use:

* Existing users
* Existing projects
* Existing tags
* Different statuses
* Different priorities
* Two tags per generated task

## Dataset

The original dataset contains:

`16 base tasks`

The large seed adds:

`500 X1 challenge tasks`

Therefore, the final dataset used by the tests contains:

`516 total tasks`

The test script measures the actual task count dynamically.

## Naive Loading

The naive implementation follows:

`1 + N`

queries.

With:

`N = 516`

the corresponding query pattern is:

`1 + 516 = 517`

queries.

The actual X1 output demonstrates the repeated relation queries for individual task IDs, beginning with task IDs `20001`, `20002`, `20003`, and continuing through the large dataset.

## Joined Loading

The joined implementation loads the requested relations through a single joined query.

The C1 measurement confirms:

`1 SQL query`

for loading all `516` tasks with project, assignee, and tags.

## Comparison

| Implementation          | Tasks |   Query Pattern |
| ----------------------- | ----: | --------------: |
| Naive N+1 loading       |   516 | `1 + N` ≈ `517` |
| Joined relation loading |   516 |             `1` |

## Why This Matters

With a small dataset, the N+1 problem may appear manageable.

With hundreds of tasks, the number of database round trips grows rapidly.

The large dataset makes the scalability problem clear:

`1 + N`

versus:

`1`

## X1 Conclusion

The larger seed makes the N+1 problem clearly visible.

The naive implementation scales with the number of returned tasks, while the joined implementation avoids one relation query per task.

The current challenge dataset contains `516` tasks, making the difference between the two approaches significant.

---

# X2 — Relation Loading Strategy Comparison

## Requirement

Compare different approaches for loading related data and explain when each approach is appropriate.

The implementation represents the following approaches:

1. `leftJoinAndSelect`
2. `relations` option
3. Relation-count loading using a SQL count expression

---

## X2-A — `leftJoinAndSelect`

The function:

`listTasksWithRelationsJoin()`

uses QueryBuilder and:

`leftJoinAndSelect()`

to load:

* Project
* Assignee
* Tags

### Characteristics

This approach provides explicit control over:

* Joins
* Filtering
* Ordering
* Selected relations
* QueryBuilder conditions

### When to Use

Use `leftJoinAndSelect` when:

* Complete related entities are required
* Multiple relations must be loaded
* Related fields are involved in filtering
* Related fields are involved in ordering
* More control over generated SQL is needed

---

## X2-B — `relations` Option

The function:

`listTasksWithRelationsOption()`

uses:

`repository.find()`

with:

`relations: { project: true, assignee: true, tags: true }`

### Characteristics

This is a simpler repository-based relation-loading approach.

It is easier to read when the query does not require complicated QueryBuilder conditions.

### When to Use

Use the `relations` option when:

* The query is straightforward
* Complete related entities are required
* No complicated join conditions are needed
* Simplicity and readability are preferred

---

## X2-C — Relation Count

The intended optional challenge API is:

`loadRelationCountAndMap`

However, the installed TypeORM API in this project does not expose that method.

Therefore, the implementation uses a correlated SQL `COUNT` subquery instead.

The function is:

`listTasksWithCommentCounts()`

The query calculates the number of comments for each task without loading all `Comment` entities.

Conceptually, the SQL follows:

`SELECT COUNT(comment.id) FROM comments comment WHERE comment.task_id = task.id`

The resulting value is mapped to:

`commentCount`

for each returned task.

### When to Use

A relation-count approach is appropriate when:

* Only the number of related records is needed
* Loading complete related entities would be unnecessary
* The application needs values such as comment count, member count, or tag count

## X2 Comparison

| Strategy            | Main Purpose                                   | Appropriate Use                              |
| ------------------- | ---------------------------------------------- | -------------------------------------------- |
| `leftJoinAndSelect` | Load complete relations through explicit joins | Complex relation queries and precise control |
| `relations` option  | Simple relation loading                        | Straightforward repository queries           |
| Correlated `COUNT`  | Calculate relation counts                      | When only counts are required                |

## X2 Conclusion

Different relation-loading strategies solve different problems.

`leftJoinAndSelect` provides explicit QueryBuilder control.

The `relations` option provides a simpler repository-based API.

A count expression is useful when only the number of related records is required and loading the full relation would be unnecessary.

---

# X3 — Cursor-Based Pagination

## Requirement

Implement cursor-based pagination where the caller provides the ID of the last task seen instead of using an offset.

## Implementation

The function is:

`listTasksByCursor()`

It accepts:

* `lastId`
* `pageSize`

The first request can use:

`lastId = null`

Subsequent requests use the previous page's last task ID.

The query follows the pattern:

`WHERE task.id > :lastId`

with:

`ORDER BY task.id ASC`

and TypeORM's:

`take(pageSize)`

The first page does not require a cursor condition.

## Cursor Result

The function returns:

* `items`
* `nextCursor`

`nextCursor` is the ID of the last task returned in the current page.

If no more tasks are available:

`nextCursor = null`

## Example

The first page starts without a cursor.

If the last task returned has ID:

`20500`

the next query uses:

`WHERE task.id > 20500`

The next page therefore starts after task `20500`.

## Why Cursor Pagination

Offset pagination requires the database to skip rows before returning the requested page.

For example:

`OFFSET 50000`

can require the database to process a large number of preceding rows before returning the requested page.

Cursor pagination instead uses the last known ID:

`WHERE id > :lastId`

This makes sequential traversal more suitable for large datasets and avoids a growing offset.

## X3 Conclusion

Cursor-based pagination provides an alternative to deep offset pagination by using the last-seen task ID as the cursor.

The core query pattern is:

`WHERE id > :lastId ORDER BY id ASC LIMIT :pageSize`

This allows sequential traversal without relying on `OFFSET`.