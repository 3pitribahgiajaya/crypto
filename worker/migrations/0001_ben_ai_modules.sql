-- BEN AI Free Stack: Cloudflare D1 schema
-- Non-destructive: creates new BEN-prefixed tables; does not alter existing trading tables.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS ben_crm_leads (
 id INTEGER PRIMARY KEY AUTOINCREMENT, company_name TEXT NOT NULL,
 contact_name TEXT, email TEXT, phone TEXT, waste_type TEXT, region TEXT,
 status TEXT NOT NULL DEFAULT 'NEW', created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ben_crm_status ON ben_crm_leads(status);
CREATE TABLE IF NOT EXISTS ben_affiliate_drafts (
 id INTEGER PRIMARY KEY AUTOINCREMENT, product_name TEXT NOT NULL,
 product_url TEXT, caption TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','APPROVED','PUBLISHED','REJECTED')),
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ben_affiliate_status ON ben_affiliate_drafts(status);
CREATE TABLE IF NOT EXISTS ben_trade_intents (
 id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT NOT NULL,
 side TEXT NOT NULL CHECK(side IN ('BUY','SELL')), amount REAL NOT NULL CHECK(amount>0),
 note TEXT, status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ben_video_jobs (
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, prompt TEXT NOT NULL,
 format TEXT NOT NULL DEFAULT 'portrait', status TEXT NOT NULL DEFAULT 'DRAFT',
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ben_audit_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL,
 entity_type TEXT, entity_id TEXT, detail TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
);
