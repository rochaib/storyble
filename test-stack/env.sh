# Environment for running Storyble against the local test stack.
# Source it after test-stack/up.sh:   . test-stack/env.sh
# Every value is a local dummy. None of them work anywhere else.

export NEON_LOCAL_PROXY=localhost:4444
# The host part is ignored: the driver goes through NEON_LOCAL_PROXY.
export DATABASE_URL=postgresql://postgres:local@localhost:5432/storyble
export TEST_DATABASE_URL=$DATABASE_URL
export UPSTASH_REDIS_REST_URL=http://localhost:8079
export UPSTASH_REDIS_REST_TOKEN=local-test-token
export ADMIN_JWT_SECRET=local-admin-jwt-secret-not-for-production
# bcrypt hash of the local admin password "local-admin".
export ADMIN_PASSWORD_HASH='$2b$10$WaLY261SpUxvZIH8QYZam.ANCxbVMosb8z7R58wpUy3UBO5fIUgua'
export CRON_SECRET=local-cron-secret
