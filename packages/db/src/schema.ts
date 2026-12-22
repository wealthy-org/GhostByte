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
];
