export function insertUserStatement(
  db: D1Database,
  id: string,
  displayName: string,
  createdAt: string,
): D1PreparedStatement {
  return db
    .prepare('INSERT INTO users (id, display_name, created_at) VALUES (?, ?, ?)')
    .bind(id, displayName, createdAt);
}

export function findHomeCurrency(db: D1Database, userId: string): Promise<string | null> {
  return db
    .prepare('SELECT home_currency FROM users WHERE id = ?')
    .bind(userId)
    .first<{ home_currency: string | null }>()
    .then((row) => row?.home_currency ?? null);
}

export function setHomeCurrencyStatement(
  db: D1Database,
  userId: string,
  homeCurrency: string | null,
): D1PreparedStatement {
  return db.prepare('UPDATE users SET home_currency = ? WHERE id = ?').bind(homeCurrency, userId);
}
