# Lib

## Shared aliases
- Share an alias by assigning its owner row to approved managers; inbound delivery and sent replies are stored as one per-member copy encrypted with each member's key, so sharing never exposes another user's private key.

## Admin actions
- Route privileged admin user changes through admin-users server functions that verify the admin role and write admin_audit_log, so every change is traceable.
