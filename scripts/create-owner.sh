#!/usr/bin/env bash
# scripts/create-owner.sh — Securely create the first owner account.
#
# Usage:
#   ./scripts/create-owner.sh
#
# This script prompts for an email and password interactively and creates
# an owner account directly in the database via Prisma. It must be run
# after the database is migrated and running.
#
# NEVER use this in development with demo accounts — use `bun run db:seed`
# instead.

set -euo pipefail

cd "$(dirname "$0")/.."

echo "=== Noctra — Secure Owner Provisioning ==="
echo ""
read -rp "Owner email: " EMAIL
read -rsp "Owner password (min 8 chars): " PASSWORD
echo ""
read -rsp "Confirm password: " PASSWORD2
echo ""

if [ "$PASSWORD" != "$PASSWORD2" ]; then
  echo "ERROR: Passwords do not match."
  exit 1
fi

if [ ${#PASSWORD} -lt 8 ]; then
  echo "ERROR: Password must be at least 8 characters."
  exit 1
fi

if [ -z "$EMAIL" ]; then
  echo "ERROR: Email is required."
  exit 1
fi

export OWNER_EMAIL="$EMAIL"
export OWNER_PASSWORD="$PASSWORD"

bun run -e "
const { PrismaClient, Role, UserStatus } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();
(async () => {
  const hash = bcrypt.hashSync(process.env.OWNER_PASSWORD, 12);
  const user = await prisma.user.upsert({
    where: { email: process.env.OWNER_EMAIL },
    update: { role: Role.owner, status: UserStatus.active, passwordHash: hash },
    create: {
      email: process.env.OWNER_EMAIL,
      name: 'Owner',
      role: Role.owner,
      status: UserStatus.active,
      passwordHash: hash,
    },
  });
  console.log('Owner account ready:', user.email, '(' + user.role + ')');
  await prisma.\$disconnect();
})();
"

unset OWNER_EMAIL OWNER_PASSWORD
echo "Done."
