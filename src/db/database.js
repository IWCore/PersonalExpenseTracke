
// 1. Initialize database
export async function initDatabase(db) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

// 2. Add a new expense
export async function addExpense(db, title, amount, category) {
  const date = new Date().toISOString().split("T")[0];

  const result = await db.runAsync(
    `INSERT INTO expenses (title, amount, category, date)
     VALUES (?, ?, ?, ?)`,
    title,
    amount,
    category,
    date
  );

  return result.lastInsertRowId;
}

// 3. Get expenses with search and category filter
export async function getFilteredExpenses(
  db,
  selectedFilter,
  searchQuery
) {
  let query = `SELECT * FROM expenses WHERE title LIKE ?`;
  const params = [`%${searchQuery}%`];

  if (selectedFilter !== "All") {
    query += ` AND category = ?`;
    params.push(selectedFilter);
  }

  query += ` ORDER BY id DESC`;

  return await db.getAllAsync(query, ...params);
}

// 4. Update an expense
export async function updateExpense(
  db,
  id,
  title,
  amount,
  category
) {
  await db.runAsync(
    `UPDATE expenses
     SET title = ?, amount = ?, category = ?
     WHERE id = ?`,
    title,
    amount,
    category,
    id
  );
}

// 5. Delete an expense
export async function deleteExpense(db, id) {
  await db.runAsync(
    `DELETE FROM expenses WHERE id = ?`,
    id
  );
}

// 6. Calculate total expenses
export async function getFilteredTotal(
  db,
  selectedFilter,
  searchQuery
) {
  let query = `
    SELECT SUM(amount) AS total
    FROM expenses
    WHERE title LIKE ?
  `;

  const params = [`%${searchQuery}%`];

  if (selectedFilter !== "All") {
    query += ` AND category = ?`;
    params.push(selectedFilter);
  }

  const result = await db.getFirstAsync(query, ...params);

  return result?.total ?? 0;
}
