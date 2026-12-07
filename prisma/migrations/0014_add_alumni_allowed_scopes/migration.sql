ALTER TABLE "permissions"
ADD COLUMN IF NOT EXISTS "alumni_allowed_scopes"
"permission_scope"[]
NOT NULL
DEFAULT ARRAY[]::"permission_scope"[];
