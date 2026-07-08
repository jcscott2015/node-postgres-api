CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS oauth_clients (
    id VARCHAR(255) PRIMARY KEY,
    client_secret VARCHAR(255) NOT NULL,
    grants TEXT[] NOT NULL,
    redirect_uris TEXT[] NOT NULL
);

-- Insert your local test client directly into the table
INSERT INTO oauth_clients (id, client_secret, grants, redirect_uris)
VALUES ('demo-client-id', 'demo-client-secret', '{client_credentials,authorization_code}', '{http://localhost:3000/callback, http://localhost:5173/callback}')
ON CONFLICT (id) DO NOTHING;
