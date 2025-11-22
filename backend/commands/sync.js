const path = require('path');
const fs = require('fs-extra');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function sync() {
  const workspacePath = Utils.getWorkspacePath('be');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-be setup');
    process.exit(1);
  }

  Logger.header('🔄 Syncing All Worktrees');

  const gitHelper = new GitHelper(workspacePath);
  const worktrees = await gitHelper.listWorktrees();

  for (const wt of worktrees) {
    const branchName = wt.branch;
    if (!branchName) continue;

    Logger.info(`Syncing ${branchName}...`);
    
    const spinner = Logger.spinner(`Pulling ${branchName}`);
    try {
      const git = gitHelper.getGit(path.basename(wt.path));
      
      // Check for uncommitted changes
      const status = await git.status();
      if (!status.isClean()) {
        spinner.warn(`${branchName} has uncommitted changes, skipping`);
        continue;
      }

      // Pull latest
      await git.pull('origin', branchName);
      spinner.succeed(`${branchName} synced`);
    } catch (error) {
      spinner.fail(`Failed to sync ${branchName}`);
      Logger.error(error.message);
    }
  }

  Logger.divider();
  Logger.success('All worktrees synced!');
}

module.exports = sync;