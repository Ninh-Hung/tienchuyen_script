# Command Reference

## Backend Commands (tc-be)

### Setup & Configuration
```bash
tc-be setup                      # Setup workspace lần đầu
tc-be setup --repo <url>         # Setup với custom repo URL
```

### Feature Management
```bash
tc-be feature <name>             # Tạo feature với auto port
tc-be feature <name> -p 8791     # Tạo feature với specific port
tc-be push <name>                # Push feature lên GitLab
tc-be cleanup <name>             # Xóa feature worktree
```

### Merge Workflow
```bash
tc-be merge-dev <name>           # Merge feature → dev
tc-be merge-stg                  # Merge dev → stg
tc-be merge-main                 # Merge stg → main (production)
```

### Information & Status
```bash
tc-be status                     # Show workspace status
tc-be st                         # Alias cho status
tc-be list                       # List all worktrees
tc-be ls                         # Alias cho list
tc-be changelog                  # Show CHANGELOG.md
tc-be log                        # Alias cho changelog
tc-be stats                      # Show statistics
tc-be sync                       # Sync all worktrees với remote
```

## Frontend Commands (tc-fe)

### Setup & Configuration
```bash
tc-fe setup                      # Setup workspace lần đầu
tc-fe setup --repo <url>         # Setup với custom repo URL
```

### Feature Management
```bash
tc-fe feature <name> -b 8790     # Tạo feature với backend port
tc-fe feature <name> --backend-port 8790  # Long form
tc-fe push <name>                # Push feature lên GitLab
tc-fe cleanup <name>             # Xóa feature worktree
```

### Merge Workflow
```bash
tc-fe merge-dev <name>           # Merge feature → dev
tc-fe merge-stg                  # Merge dev → stg
tc-fe merge-main                 # Merge stg → main (production)
```

### Information & Status
```bash
tc-fe status                     # Show workspace status
tc-fe st                         # Alias
tc-fe list                       # List all worktrees
tc-fe ls                         # Alias
tc-fe changelog                  # Show CHANGELOG.md
tc-fe log                        # Alias
tc-fe stats                      # Show statistics
tc-fe sync                       # Sync all worktrees
```

## Command Options

### Global Options (All commands)
```bash
--help, -h                       # Show help
--version, -V                    # Show version
```

## Workflow Examples

### Backend Complete Flow
```bash
# Day 1: Start new feature
tc-be feature authentication

# Development...
cd ~/tienchuyen-backend/feature-authentication
node dev.js
# ... code code code ...

# End of day: Push
tc-be push authentication

# Day 2: After review, merge
tc-be merge-dev authentication

# Test on dev
cd ~/tienchuyen-backend/dev
npx wrangler dev --port 8789

# After dev testing: Merge to staging
tc-be merge-stg

# Test on staging
cd ~/tienchuyen-backend/stg
npx wrangler dev --port 8788

# After staging testing: Merge to production
tc-be merge-main

# Cleanup
tc-be cleanup authentication
```

### Frontend Complete Flow
```bash
# Check backend port first (ask backend team)
# Assume backend feature runs on port 8790

# Start new feature
tc-fe feature authentication -b 8790

# Development...
cd ~/tienchuyen-frontend/feature-authentication

# Terminal 1: Metro
node dev.js

# Terminal 2: Simulator
node ios.js    # or node android.js

# Push
tc-fe push authentication

# Merge workflow (same as backend)
tc-fe merge-dev authentication
tc-fe merge-stg
tc-fe merge-main

# Cleanup
tc-fe cleanup authentication
```

## Tips & Best Practices

### Port Management (Backend)
```bash
# Check available ports
tc-be status

# View PORTS.md
cat ~/tienchuyen-backend/PORTS.md

# Always check before creating feature
tc-be list
```

### Sync Workflow
```bash
# Sync all worktrees before starting work
tc-be sync
tc-fe sync

# This pulls latest from remote for all branches
```

### Status Check
```bash
# Quick status check
tc-be st

# Shows:
# - All worktrees and their status
# - Port usage
# - Statistics
```

## Error Handling

### Merge Conflicts
```bash
# If merge fails with conflicts:
cd ~/tienchuyen-backend/dev  # or stg/main
git status
# Resolve conflicts manually
git add .
git commit
git push origin dev
```

### Uncommitted Changes
```bash
# Commands will warn about uncommitted changes
# Either commit or stash them:
git add .
git commit -m "WIP: ..."
# or
git stash
```

## Advanced Usage

### Custom Repo URLs
```bash
# Setup with different repo
tc-be setup --repo git@gitlab.com:other-org/backend.git
tc-fe setup --repo git@gitlab.com:other-org/frontend.git
```

### Force Cleanup
```bash
# If cleanup fails, manually:
cd ~/tienchuyen-backend/main
git worktree remove ../feature-name --force
git worktree prune
git branch -D feature/name
```

## Keyboard Shortcuts

Most prompts support:
- `↑/↓` - Navigate options
- `Enter` - Confirm
- `Ctrl+C` - Cancel operation
- `Space` - Toggle (for confirm prompts)