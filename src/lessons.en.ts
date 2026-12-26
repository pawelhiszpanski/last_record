import { lessons } from './lessons'

const copy: Record<string, Omit<(typeof lessons)[string], 'example'>> = {
  '00': {
    title: 'Your First Query',
    intro: 'A database contains tables. A table has columns, such as title and publication year, and rows, such as one row per book. Let’s start with a library.',
    steps: ['SELECT determines which columns to show. Separate their names with commas. SELECT * shows every column.', 'FROM names the table to read. WHERE keeps only rows that meet a condition.', 'Put text in single quotes. Numbers do not need quotes. You can split a SQL query across several lines.'],
    result: 'This shows the title and year of every crime novel.',
  },
  '01': {
    title: 'Filter, Sort and Limit',
    intro: 'You can narrow a log to a specific period and select the most recent entry.',
    steps: ['AND requires both conditions to be true. >= includes the boundary, while < excludes it.', 'Dates stored as YYYY-MM-DD sort chronologically. For a column that also includes a time, use the same date and time format as the data.', 'ORDER BY sorts the result. ASC sorts ascending and DESC sorts descending. LIMIT 1 keeps the first row after sorting.'],
    result: 'This returns the latest January loan. If dates can tie, add a second sort column, such as the record ID.',
  },
  '02': {
    title: 'Join Two Tables',
    intro: 'One table might store an employee ID and another might store the name. JOIN brings both into the same result.',
    steps: ['JOIN adds a second table. ON specifies which columns link the rows.', 'A table alias, such as books b, lets you write b.title to show which table the column comes from.', 'NULL means a value is missing. IS NULL finds entries with no value. Parentheses group conditions linked by OR.'],
    result: 'This lists books still on loan on 10 January. The title comes from the catalogue and the dates come from the loan register.',
  },
  '03': {
    title: 'Count Rows by Group',
    intro: 'You can summarise a log by location, person or any other column.',
    steps: ['GROUP BY creates a group for each value in the chosen column.', 'COUNT(*) counts rows in each group.', 'WHERE filters individual rows before grouping. HAVING filters the resulting groups.'],
    result: 'This lists branches with at least three loans and shows the count for each branch.',
  },
  '04': {
    title: 'Compare Rows in the Same Table',
    intro: 'When a document’s history lives in one table, you can join that table to itself.',
    steps: ['Give each occurrence of the table a separate alias, such as old and fresh.', 'Use ON to match entries for the same item and choose which versions to compare.', 'The <> operator means “does not equal”.'],
    result: 'This returns pairs of consecutive prices for the same book where the price changed.',
  },
  '05': {
    title: 'Keep Rows Without a Match',
    intro: 'A connection may lead through several tables. Some rows are missing related records.',
    steps: ['Add a JOIN for each table you need.', 'LEFT JOIN keeps every row from the left side. If nothing matches, columns from the right side are NULL.', 'Put a condition on the optional table in ON if you still want to keep unmatched rows.'],
    result: 'This includes books without a loan since 1 January. Their loan date is NULL.',
  },
  '06': {
    title: 'Build a Query in Steps',
    intro: 'When a query gets long, name an intermediate result and use it in the next step.',
    steps: ['WITH name AS (…) defines an intermediate result for one query.', 'The final SELECT can read from that named result like a table.', 'A subquery that returns one value can provide a boundary in WHERE.'],
    result: 'This finds loans from the latest day, then counts them by branch.',
  },
  '07': {
    title: 'Build a Timeline',
    intro: 'Events can live in separate logs. UNION ALL stacks their rows in one result.',
    steps: ['Each SELECT must return the same number of columns in matching order.', 'Add a column with constant text to label each row’s source.', 'UNION ALL keeps repeated rows. The final ORDER BY sorts the combined result.'],
    result: 'This shows checkouts and returns in a single list sorted by day.',
  },
  '08': {
    title: 'Connect Results to Evidence',
    intro: 'First identify the document delivered to the recipient. Then follow the records that show where it came from.',
    steps: ['Start with a specific record ID and follow links between tables.', 'IN (value1, value2) filters rows for a list of identifiers.', 'Include identifiers next to descriptive fields so the original records can be located.'],
    result: 'This compares two loan entries and keeps the IDs needed to find them again in the register.',
  },
}

export const englishLessons = Object.fromEntries(Object.entries(copy).map(([id, lesson]) =>
  [id, { ...lesson, example: lessons[id].example
    .replace("'wydanie'", "'checkout'")
    .replace("'zwrot'", "'return'") }]))
