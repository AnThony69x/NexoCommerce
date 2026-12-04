SELECT format(
    'CREATE ROLE nexo_backend LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS',
    :'app_password'
)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'nexo_backend'
)
\gexec

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_roles
        WHERE rolname = 'nexo_backend'
          AND (rolcanlogin IS FALSE OR rolinherit IS FALSE OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
    ) THEN
        RAISE EXCEPTION 'El rol nexo_backend existente tiene atributos incompatibles';
    END IF;
END
$$;
