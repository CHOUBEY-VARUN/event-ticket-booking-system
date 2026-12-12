-- Up Migration
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_normalized CHECK (email <> '' AND email = lower(email) AND email !~ '[[:space:]]'),
  CONSTRAINT users_password_hash_nonblank CHECK (password_hash ~ '[^[:space:]]'),
  CONSTRAINT users_role_valid CHECK (role IN ('USER', 'ADMIN'))
);

-- Down Migration
DROP TABLE users;
