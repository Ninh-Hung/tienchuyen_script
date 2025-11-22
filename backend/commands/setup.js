const path = require('path');
const fs = require('fs-extra');
const { execSync } = require('child_process');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function setup(options) {
  const repoUrl = options.repo || 'git@github.com-ninhhung.ciec:Ninh-Hung/tienchuyenbe.git';
  const workspacePath = Utils.getWorkspacePath('be', options.path);

  Logger.header('🚀 Setting up Backend Workspace');
  Logger.info(`Workspace location: ${workspacePath}`);

  // Check prerequisites
  Logger.info('Checking prerequisites...');
  if (!Utils.commandExists('git')) {
    Logger.error('Git is not installed!');
    process.exit(1);
  }
  if (!Utils.commandExists('pnpm')) {
    Logger.error('pnpm is not installed!');
    Logger.info('Install it with: npm install -g pnpm');
    process.exit(1);
  }

  // Create workspace directory
  Utils.ensureDir(workspacePath);
  Logger.success(`Workspace directory ready: ${workspacePath}`);

  // Clone main repo
  const mainPath = path.join(workspacePath, 'main');
  if (!fs.existsSync(mainPath)) {
    const spinner = Logger.spinner('Cloning repository...');
    try {
      execSync(`git clone ${repoUrl} "${mainPath}"`, { stdio: 'pipe' });
      spinner.succeed('Repository cloned');
    } catch (error) {
      spinner.fail('Failed to clone repository');
      Logger.error(error.message);
      process.exit(1);
    }
  } else {
    Logger.warning('Main worktree already exists');
  }

  const gitHelper = new GitHelper(workspacePath);

  // Create dev and stg branches
  for (const branch of ['dev', 'stg']) {
    const spinner = Logger.spinner(`Checking ${branch} branch...`);
    
    try {
      const exists = await gitHelper.remoteBranchExists(branch);
      if (!exists) {
        const git = gitHelper.getGit('main');
        await git.checkoutLocalBranch(branch);
        await git.push('origin', branch, ['--set-upstream']);
        await git.checkout('main');
        spinner.succeed(`Created ${branch} branch`);
      } else {
        spinner.succeed(`${branch} branch exists`);
      }
    } catch (error) {
      spinner.fail(`Failed to check/create ${branch} branch`);
      Logger.error(error.message);
    }
  }

  // Create worktrees và install dependencies TUẦN TỰ
  for (const branch of ['dev', 'stg']) {
    const worktreePath = path.join(workspacePath, branch);
    
    if (!fs.existsSync(worktreePath)) {
      // Create worktree
      let spinner = Logger.spinner(`Creating ${branch} worktree...`);
      try {
        await gitHelper.addWorktree(branch, branch);
        spinner.succeed(`Created ${branch} worktree`);
      } catch (error) {
        spinner.fail(`Failed to create ${branch} worktree`);
        Logger.error(error.message);
        continue; // Skip install nếu tạo worktree fail
      }
      
      // Install dependencies with pnpm
      spinner = Logger.spinner(`Installing dependencies for ${branch}...`);
      try {
        execSync('pnpm install', { 
          cwd: worktreePath, 
          stdio: 'pipe',
          env: { ...process.env, FORCE_COLOR: '0' }
        });
        spinner.succeed(`Installed dependencies for ${branch}`);
      } catch (error) {
        spinner.fail(`Failed to install dependencies for ${branch}`);
        Logger.error(error.message);
      }
    } else {
      Logger.success(`${branch} worktree exists`);
      
      // Kiểm tra xem đã install chưa
      const nodeModulesPath = path.join(worktreePath, 'node_modules');
      if (!fs.existsSync(nodeModulesPath)) {
        const spinner = Logger.spinner(`Installing dependencies for ${branch}...`);
        try {
          execSync('pnpm install', { 
            cwd: worktreePath, 
            stdio: 'pipe',
            env: { ...process.env, FORCE_COLOR: '0' }
          });
          spinner.succeed(`Installed dependencies for ${branch}`);
        } catch (error) {
          spinner.fail(`Failed to install dependencies for ${branch}`);
          Logger.error(error.message);
        }
      } else {
        Logger.success(`${branch} dependencies already installed`);
      }
    }
  }

  // Install dependencies for main
  const nodeModulesMain = path.join(mainPath, 'node_modules');
  if (!fs.existsSync(nodeModulesMain)) {
    const spinner = Logger.spinner('Installing dependencies for main...');
    try {
      execSync('pnpm install', { 
        cwd: mainPath, 
        stdio: 'pipe',
        env: { ...process.env, FORCE_COLOR: '0' }
      });
      spinner.succeed('Installed dependencies for main');
    } catch (error) {
      spinner.fail('Failed to install dependencies for main');
      Logger.error(error.message);
    }
  } else {
    Logger.success('Main dependencies already installed');
  }

  // Copy scripts
  const scriptsDir = path.join(workspacePath, 'scripts');
  Utils.ensureDir(scriptsDir);
  
  // Create PORTS.md
  const portsFile = path.join(workspacePath, 'PORTS.md');
  if (!fs.existsSync(portsFile)) {
    const portsContent = `# Backend Port Configuration

## Environments
- **Main (Production)**: 8787
- **Staging**: 8788
- **Dev**: 8789

## Features
| Feature | Port | Developer | Status | Created |
|---------|------|-----------|--------|---------|

## Next Available Port: 8790

## Notes
- Hỏi team trước khi dùng port để tránh conflict
- Update table này khi tạo feature mới
`;
    await fs.writeFile(portsFile, portsContent);
    Logger.success('Created PORTS.md');
  }

  // Create pnpm-workspace.yaml (nếu chưa có)
  const workspaceFile = path.join(workspacePath, 'pnpm-workspace.yaml');
  if (!fs.existsSync(workspaceFile)) {
    const workspaceContent = `packages:
  - 'main'
  - 'dev'
  - 'stg'
`;
    await fs.writeFile(workspaceFile, workspaceContent);
    Logger.success('Created pnpm-workspace.yaml');
  }

  Logger.divider();
  Logger.box(
    `✅ Backend workspace setup complete!

📂 Location: ${workspacePath}

🔗 Repository: ${repoUrl}

📦 Package Manager: pnpm

📁 Structure:
  ${workspacePath}/
  ├── main/     (production branch)
  ├── stg/      (staging branch)
  ├── dev/      (development branch)
  ├── PORTS.md  (port configuration)
  └── pnpm-workspace.yaml

🚀 Next steps:
  cd ${workspacePath}
  tc-be --help
  tc-be feature <name>`,
    { borderColor: 'green' }
  );
  
  // Đảm bảo process exit sạch sẽ
  process.exit(0);
}

module.exports = setup;