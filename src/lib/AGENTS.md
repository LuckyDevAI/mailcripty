# Lib

## Shared aliases
- Share an alias by assigning its owner row to approved managers; inbound delivery and sent replies are stored as one per-member copy encrypted with each member's key, so sharing never exposes another user's private key.
- Internal shared-alias delivery discovers exact-address public keys and atomically stores browser-encrypted copies after revalidating membership, keys and sender; inbox-only peer rows avoid duplicate Sent items and carry their own attachments and schedule.

## Admin actions
- Route privileged admin user changes through admin-users server functions that verify the admin role and write admin_audit_log, so every change is traceable.

## Encrypted chat
- Chat text is browser-encrypted (one AES key wrapped for both parties); peers resolve only via start_chat RPC so Chat ID contacts never see emails.
