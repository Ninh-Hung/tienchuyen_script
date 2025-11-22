# Changelog

All notable changes to tienchuyen-scripts will be documented here.

## [1.0.0] - 2024-01-20

### Added
- Initial release
- Backend CLI (`tc-be`)
- Frontend CLI (`tc-fe`)
- Cross-platform support (Windows, macOS, Linux)
- Interactive prompts
- Automatic CHANGELOG generation
- Port management for backend
- API config management for frontend
- Merge workflow (feature → dev → stg → main)
- Status and statistics commands
- Sync command for all worktrees

### Features
- `setup` - Initialize workspace
- `feature` - Create feature branch
- `push` - Push to GitLab
- `merge-dev` - Merge to development
- `merge-stg` - Merge to staging
- `merge-main` - Merge to production
- `cleanup` - Remove feature worktree
- `status` - Show workspace status
- `list` - List worktrees
- `changelog` - Show changelog
- `stats` - Show statistics
- `sync` - Sync all worktrees

## [Unreleased]

### Planned
- Web dashboard for monitoring
- Slack notifications
- GitLab CI integration
- Automatic deployment triggers
- Team analytics

---

## Version History

- **1.0.0** (2024-01-20) - Initial release