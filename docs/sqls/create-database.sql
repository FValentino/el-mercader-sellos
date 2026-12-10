-- ============================================================
-- Sistema de Gestión de Sellos
-- PostgreSQL / Supabase
-- Fuente: Database Design — Sistema de Gestión de Sellos
-- ============================================================
-- Ejecutar en Supabase SQL Editor con un usuario con permisos DDL.
-- Este script crea objetos en public. No modifica auth.* ni storage.*.
-- Las credenciales siguen siendo responsabilidad de Supabase Auth.
--
-- IMPORTANTE:
-- 1. Revisar la moneda por defecto (el documento indica GTQ, pendiente
--    de confirmación con el cliente).
-- 2. Las políticas RLS detalladas deben implementarse y probarse según
--    los servicios/roles definitivos. Este script habilita RLS, pero no
--    inventa políticas incompletas.
-- 3. La autorización principal debe permanecer en los servicios backend.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ------------------------------------------------------------
-- 1. ENUMS
-- ------------------------------------------------------------

CREATE TYPE public.user_role AS ENUM (
  'ADMIN',
  'WORKSHOP_OPERATOR',
  'ALLY_POINT'
);

CREATE TYPE public.order_status AS ENUM (
  'DRAFT',
  'PENDING_PAYMENT',
  'RECEIPT_REJECTED',
  'PAID_IN_PRODUCTION',
  'FINISHED',
  'SHIPPED',
  'CANCELLED'
);

CREATE TYPE public.asset_kind AS ENUM (
  'LOGO',
  'SAMPLE_PHOTO',
  'REFERENCE_PDF',
  'DYNAMIC_FONT',
  'RECEIPT',
  'DESIGN_PREVIEW'
);

CREATE TYPE public.receipt_status AS ENUM (
  'PENDING',
  'APPROVED',
  'REJECTED'
);

CREATE TYPE public.dispatch_day AS ENUM (
  'WEDNESDAY',
  'FRIDAY'
);

CREATE TYPE public.dispatch_status AS ENUM (
  'DRAFT',
  'CONFIRMED',
  'COMPLETED'
);

-- ------------------------------------------------------------
-- 2. TABLAS
-- ------------------------------------------------------------

-- 2.1 Puntos Aliados
CREATE TABLE public.libraries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  municipality text NOT NULL,
  address text,
  contact_name text,
  contact_phone text,
  commission_rate numeric(5,2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT libraries_commission_rate_check
    CHECK (commission_rate >= 0 AND commission_rate <= 100)
);

CREATE INDEX libraries_is_active_idx ON public.libraries (is_active);
CREATE INDEX libraries_municipality_idx ON public.libraries (municipality);

-- 2.2 Perfiles de aplicación: el ID corresponde a auth.users.id
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role public.user_role NOT NULL,
  library_id uuid REFERENCES public.libraries(id),
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_role_library_check CHECK (
    (role = 'ALLY_POINT' AND library_id IS NOT NULL)
    OR
    (role IN ('ADMIN', 'WORKSHOP_OPERATOR') AND library_id IS NULL)
  )
);

CREATE INDEX profiles_role_idx ON public.profiles (role);
CREATE INDEX profiles_library_id_idx ON public.profiles (library_id);

-- 2.3 Catálogo de tipos, formas y medidas
CREATE TABLE public.seal_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.seal_shapes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.seal_measures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  width_mm numeric(6,2) NOT NULL,
  height_mm numeric(6,2) NOT NULL,
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seal_measures_dimensions_unique UNIQUE (width_mm, height_mm),
  CONSTRAINT seal_measures_width_positive CHECK (width_mm > 0),
  CONSTRAINT seal_measures_height_positive CHECK (height_mm > 0)
);

-- 2.4 Modelo concreto de sello
CREATE TABLE public.seal_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seal_type_id uuid NOT NULL REFERENCES public.seal_types(id),
  seal_shape_id uuid NOT NULL REFERENCES public.seal_shapes(id),
  seal_measure_id uuid NOT NULL REFERENCES public.seal_measures(id),
  name text NOT NULL,
  suggested_price numeric(12,2),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seal_models_combination_unique
    UNIQUE (seal_type_id, seal_shape_id, seal_measure_id),
  CONSTRAINT seal_models_suggested_price_nonnegative
    CHECK (suggested_price IS NULL OR suggested_price >= 0)
);

CREATE INDEX seal_models_type_idx ON public.seal_models (seal_type_id);
CREATE INDEX seal_models_shape_idx ON public.seal_models (seal_shape_id);
CREATE INDEX seal_models_measure_idx ON public.seal_models (seal_measure_id);

-- 2.5 Plantillas de diseño por modelo
CREATE TABLE public.design_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seal_model_id uuid NOT NULL REFERENCES public.seal_models(id),
  name text NOT NULL,
  layout_json jsonb NOT NULL,
  has_date_block boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT design_templates_model_version_unique
    UNIQUE (seal_model_id, version),
  CONSTRAINT design_templates_version_positive CHECK (version > 0),
  CONSTRAINT design_templates_layout_object
    CHECK (jsonb_typeof(layout_json) = 'object')
);

CREATE INDEX design_templates_model_idx
  ON public.design_templates (seal_model_id);

-- 2.6 Catálogo de fuentes precargadas
CREATE TABLE public.fonts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  family text NOT NULL,
  r2_key text NOT NULL,
  license_type text,
  is_preloaded boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.7 Pedidos
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  library_id uuid NOT NULL REFERENCES public.libraries(id),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  status public.order_status NOT NULL DEFAULT 'DRAFT',
  quantity integer NOT NULL DEFAULT 1,
  currency char(3) NOT NULL DEFAULT 'GTQ',
  seal_model_id uuid NOT NULL REFERENCES public.seal_models(id),
  unit_sale_price numeric(12,2) NOT NULL DEFAULT 0,
  sale_price numeric(12,2) NOT NULL DEFAULT 0,
  shipping_amount numeric(12,2) NOT NULL DEFAULT 0,
  shipping_notes text,
  commission_rate numeric(5,2) NOT NULL DEFAULT 0,
  commission_base numeric(12,2) NOT NULL DEFAULT 0,
  commission_amount numeric(12,2) NOT NULL DEFAULT 0,
  net_to_workshop numeric(12,2) NOT NULL DEFAULT 0,
  customer_name text,
  notes text,
  current_design_version_id uuid,
  approved_design_version_id uuid,
  submitted_at timestamptz,
  paid_at timestamptz,
  finished_at timestamptz,
  finished_by uuid REFERENCES public.profiles(id),
  shipped_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_quantity_positive CHECK (quantity > 0),
  CONSTRAINT orders_currency_length CHECK (char_length(currency) = 3),
  CONSTRAINT orders_unit_sale_price_nonnegative CHECK (unit_sale_price >= 0),
  CONSTRAINT orders_sale_price_nonnegative CHECK (sale_price >= 0),
  CONSTRAINT orders_shipping_amount_nonnegative CHECK (shipping_amount >= 0),
  CONSTRAINT orders_commission_rate_check
    CHECK (commission_rate >= 0 AND commission_rate <= 100),
  CONSTRAINT orders_commission_base_nonnegative CHECK (commission_base >= 0),
  CONSTRAINT orders_commission_amount_nonnegative CHECK (commission_amount >= 0),
  CONSTRAINT orders_net_to_workshop_nonnegative CHECK (net_to_workshop >= 0)
);

CREATE INDEX orders_status_idx ON public.orders (status);
CREATE INDEX orders_library_id_idx ON public.orders (library_id);
CREATE INDEX orders_created_at_idx ON public.orders (created_at);
CREATE INDEX orders_order_number_idx ON public.orders (order_number);

CREATE INDEX orders_open_work_idx
  ON public.orders (status)
  WHERE status IN (
    'PENDING_PAYMENT',
    'RECEIPT_REJECTED',
    'PAID_IN_PRODUCTION',
    'FINISHED'
  );

-- 2.8 Archivos privados: en DB solo se guarda la clave de R2 y metadata
CREATE TABLE public.order_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  kind public.asset_kind NOT NULL,
  r2_key text NOT NULL,
  file_name text,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_assets_size_nonnegative
    CHECK (size_bytes IS NULL OR size_bytes >= 0)
);

CREATE INDEX order_assets_order_kind_idx
  ON public.order_assets (order_id, kind);

-- 2.9 Versiones inmutables de bocetos
CREATE TABLE public.design_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id),
  version_number integer NOT NULL,
  seal_model_id uuid NOT NULL REFERENCES public.seal_models(id),
  template_id uuid REFERENCES public.design_templates(id),
  font_id uuid REFERENCES public.fonts(id),
  dynamic_font_asset_id uuid REFERENCES public.order_assets(id),
  layout_json jsonb NOT NULL,
  preview_image_key text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT design_versions_order_version_unique
    UNIQUE (order_id, version_number),
  CONSTRAINT design_versions_number_positive CHECK (version_number > 0),
  CONSTRAINT design_versions_layout_object
    CHECK (jsonb_typeof(layout_json) = 'object')
);

CREATE INDEX design_versions_order_idx
  ON public.design_versions (order_id);

-- Las FK se agregan después de crear design_versions para resolver
-- la referencia circular entre orders y design_versions.
ALTER TABLE public.orders
  ADD CONSTRAINT orders_current_design_version_fk
  FOREIGN KEY (current_design_version_id)
  REFERENCES public.design_versions(id);

ALTER TABLE public.orders
  ADD CONSTRAINT orders_approved_design_version_fk
  FOREIGN KEY (approved_design_version_id)
  REFERENCES public.design_versions(id);

-- 2.10 Aprobaciones de boceto
CREATE TABLE public.design_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id),
  design_version_id uuid NOT NULL UNIQUE REFERENCES public.design_versions(id),
  approved_by uuid NOT NULL REFERENCES public.profiles(id),
  client_name text NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT now(),
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX design_approvals_order_idx
  ON public.design_approvals (order_id);

-- 2.11 Comprobantes de pago
CREATE TABLE public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id),
  asset_id uuid NOT NULL REFERENCES public.order_assets(id),
  amount numeric(12,2),
  status public.receipt_status NOT NULL DEFAULT 'PENDING',
  rejection_reason text,
  submitted_by uuid NOT NULL REFERENCES public.profiles(id),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_receipts_amount_nonnegative
    CHECK (amount IS NULL OR amount >= 0)
);

CREATE INDEX payment_receipts_order_status_idx
  ON public.payment_receipts (order_id, status);

-- 2.12 Despachos
CREATE TABLE public.dispatches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_day public.dispatch_day NOT NULL,
  scheduled_date date NOT NULL,
  cutoff_at timestamptz NOT NULL,
  status public.dispatch_status NOT NULL DEFAULT 'DRAFT',
  route_sheet_key text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX dispatches_scheduled_date_idx
  ON public.dispatches (scheduled_date);

CREATE TABLE public.dispatch_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id uuid NOT NULL REFERENCES public.dispatches(id),
  library_id uuid NOT NULL REFERENCES public.libraries(id),
  library_name_snapshot text NOT NULL,
  municipality_snapshot text NOT NULL,
  guide_number text,
  package_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX dispatch_packages_dispatch_idx
  ON public.dispatch_packages (dispatch_id);

CREATE INDEX dispatch_packages_library_idx
  ON public.dispatch_packages (library_id);

CREATE TABLE public.dispatch_package_orders (
  package_id uuid NOT NULL REFERENCES public.dispatch_packages(id),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id),
  PRIMARY KEY (package_id, order_id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2.13 Historial de estados de pedidos
CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id),
  from_status public.order_status,
  to_status public.order_status NOT NULL,
  changed_by uuid REFERENCES public.profiles(id),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX order_status_history_order_created_idx
  ON public.order_status_history (order_id, created_at);

-- 2.14 Configuración general
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- 3. TRIGGER updated_at
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'libraries',
    'profiles',
    'seal_types',
    'seal_shapes',
    'seal_measures',
    'seal_models',
    'design_templates',
    'fonts',
    'orders',
    'order_assets',
    'design_approvals',
    'payment_receipts',
    'dispatches',
    'dispatch_packages'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      table_name || '_set_updated_at',
      table_name
    );
  END LOOP;
END;
$$;

-- ------------------------------------------------------------
-- 4. CONFIGURACIÓN INICIAL
-- ------------------------------------------------------------

INSERT INTO public.app_settings (key, value, description)
VALUES
  ('currency', '"GTQ"'::jsonb, 'Moneda predeterminada. Confirmar con el cliente.'),
  ('default_commission_rate', '0'::jsonb, 'Porcentaje de comisión predeterminado.'),
  ('dispatch.wednesday_cutoff', 'null'::jsonb, 'Hora de corte para despacho del miércoles. Configurar.'),
  ('dispatch.friday_cutoff', 'null'::jsonb, 'Hora de corte para despacho del viernes. Configurar.')
ON CONFLICT (key) DO NOTHING;

-- ------------------------------------------------------------
-- 5. RLS: habilitada en todas las tablas de dominio
-- ------------------------------------------------------------
-- No se crean políticas permisivas genéricas. Con RLS habilitada y sin
-- policies, los roles cliente (anon/authenticated) no obtienen acceso
-- directo. El backend debe usar el acceso server-side previsto y aplicar
-- autorización explícita por rol y library_id.
--
-- Si se utiliza una conexión PostgreSQL privilegiada desde TypeORM,
-- recordar que los roles BYPASSRLS/superuser pueden omitir RLS. Por eso
-- las comprobaciones de autorización en los servicios son obligatorias.

ALTER TABLE public.libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seal_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seal_shapes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seal_measures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seal_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fonts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_package_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- 6. NOTAS DE IMPLEMENTACIÓN PENDIENTES
-- ------------------------------------------------------------
-- * Crear las policies RLS específicas para ADMIN, WORKSHOP_OPERATOR
--   y ALLY_POINT, si se habilita acceso directo con roles Supabase.
-- * Validar en servicios que payment_receipts.asset_id pertenezca al
--   mismo order_id y que order_assets.kind = 'RECEIPT'.
-- * Validar que design_approvals.order_id coincida con el pedido de
--   design_version_id y que approved_by tenga rol ALLY_POINT.
-- * Validar que current/approved_design_version_id pertenezcan al mismo
--   pedido. El criterio de envío exige que ambas versiones coincidan.
-- * Aplicar reglas de cálculo monetario en el servicio de pedidos y
--   persistir snapshots. No usar floating point para importes.
-- * La inmutabilidad de design_versions debe reforzarse en servicios
--   (no UPDATE/DELETE) y cubrirse con pruebas.
-- * La transición de estados, la auditoría y el cambio a SHIPPED al
--   registrar guía deben ejecutarse transaccionalmente.
-- * Confirmar la moneda GTQ y definir los valores/horarios de corte.
