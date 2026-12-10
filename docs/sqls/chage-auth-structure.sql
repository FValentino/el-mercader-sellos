
BEGIN;

-- ============================================================
-- 1. ADAPTAR PROFILES PARA AUTENTICACIÓN PROPIA
-- ============================================================

-- Eliminar la dependencia de Supabase Auth.
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Renombrar full_name a name.
ALTER TABLE public.profiles
  RENAME COLUMN full_name TO name;

-- Permitir generar IDs propios.
ALTER TABLE public.profiles
  ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- Hash de contraseña.
ALTER TABLE public.profiles
  ADD COLUMN password_hash text;

-- Versión de sesión para invalidar sesiones anteriores.
ALTER TABLE public.profiles
  ADD COLUMN session_version integer NOT NULL DEFAULT 1;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_session_version_check
  CHECK (session_version >= 1);

-- No permitir usuarios sin contraseña.
-- Esta migración requiere que profiles todavía esté vacía.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE password_hash IS NULL
  ) THEN
    RAISE EXCEPTION
      'Existen perfiles sin password_hash. Deben provisionarse antes de continuar.';
  END IF;
END;
$$;

ALTER TABLE public.profiles
  ALTER COLUMN password_hash SET NOT NULL;


-- ============================================================
-- 2. TOKENS DE RECUPERACIÓN DE CONTRASEÑA
-- ============================================================

CREATE TABLE public.password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id uuid NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,

  token_hash text NOT NULL UNIQUE,

  expires_at timestamptz NOT NULL,

  used_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT password_reset_tokens_hash_check
    CHECK (token_hash ~ '^[a-f0-9]{64}$'),

  CONSTRAINT password_reset_tokens_expiration_check
    CHECK (expires_at > created_at)
);

CREATE INDEX password_reset_tokens_user_idx
  ON public.password_reset_tokens (user_id);

CREATE INDEX password_reset_tokens_expiration_idx
  ON public.password_reset_tokens (expires_at);

-- Permite buscar tokens todavía utilizables.
CREATE INDEX password_reset_tokens_active_idx
  ON public.password_reset_tokens (user_id, expires_at)
  WHERE used_at IS NULL;


-- ============================================================
-- 3. RATE LIMITING
-- ============================================================

CREATE TABLE public.auth_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- EMAIL o IP.
  scope text NOT NULL,

  -- SHA-256 del identificador, nunca el email o IP en claro.
  key_hash text NOT NULL,

  attempts integer NOT NULL DEFAULT 0,

  window_started_at timestamptz NOT NULL DEFAULT now(),

  blocked_until timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),

  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT auth_rate_limits_scope_check
    CHECK (scope IN ('EMAIL', 'IP')),

  CONSTRAINT auth_rate_limits_key_hash_check
    CHECK (key_hash ~ '^[a-f0-9]{64}$'),

  CONSTRAINT auth_rate_limits_attempts_check
    CHECK (attempts >= 0),

  CONSTRAINT auth_rate_limits_unique
    UNIQUE (scope, key_hash)
);

CREATE INDEX auth_rate_limits_blocked_idx
  ON public.auth_rate_limits (blocked_until)
  WHERE blocked_until IS NOT NULL;

-- Actualizar updated_at automáticamente.
CREATE TRIGGER auth_rate_limits_set_updated_at
BEFORE UPDATE ON public.auth_rate_limits
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- ============================================================
-- 4. RLS
-- ============================================================

ALTER TABLE public.password_reset_tokens
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.auth_rate_limits
  ENABLE ROW LEVEL SECURITY;

-- Sin políticas públicas.
-- El acceso se realizará exclusivamente desde el backend
-- mediante la conexión PostgreSQL configurada en TypeORM.


-- ============================================================
-- 5. COMENTARIOS
-- ============================================================

COMMENT ON COLUMN public.profiles.password_hash IS
  'Hash bcrypt de la contraseña del usuario. Nunca almacenar texto plano.';

COMMENT ON COLUMN public.profiles.session_version IS
  'Versión de sesión. Incrementar para invalidar todas las sesiones existentes.';

COMMENT ON TABLE public.password_reset_tokens IS
  'Tokens SHA-256 de recuperación de contraseña de un solo uso.';

COMMENT ON TABLE public.auth_rate_limits IS
  'Contadores persistentes para limitar intentos de autenticación.';

COMMIT;
