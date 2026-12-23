/** Applied automatically on first use. Every statement is safe to run again. */
export const SCHEMA = [
  `create table if not exists launches (
    factory text not null,
    id text not null,
    block_number bigint not null,
    data jsonb not null,
    primary key (factory, id)
  )`,
  `create index if not exists launches_block on launches (factory, block_number desc)`,
  `create table if not exists index_cursors (
    factory text primary key,
    block_number bigint not null
  )`,
  `create table if not exists scan_reports (
    id text primary key,
    report jsonb not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists auth_nonces (
    wallet text primary key,
    message text not null,
    expires bigint not null
  )`,
  `create table if not exists link_codes (
    code text primary key,
    wallet text not null,
    expires bigint not null
  )`,
  `alter table link_codes add column if not exists chat_id text`,
  `create table if not exists telegram_offset (
    id integer primary key,
    next_update bigint not null
  )`,
  `create table if not exists telegram_links (
    wallet text primary key,
    chat_id text not null,
    linked_at bigint not null
  )`,
  `create table if not exists progress (
    wallet text not null,
    kind text not null,
    ref text not null,
    primary key (wallet, kind, ref)
  )`,
  `create table if not exists rate_hits (
    key text primary key,
    count integer not null,
    reset bigint not null
  )`,
  `create table if not exists watches (
    wallet text not null,
    token text not null,
    name text not null,
    snapshot jsonb not null,
    checked_at bigint not null default 0,
    primary key (wallet, token)
  )`,
];
