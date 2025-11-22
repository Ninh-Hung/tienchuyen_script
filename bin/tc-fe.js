#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const packageJson = require('../package.json');

// Commands
const setup = require('../frontend/commands/setup');
const createFeature = require('../frontend/commands/create-feature');
const pushFeature = require('../frontend/commands/push-feature');
const mergeToDev = require('../frontend/commands/merge-to-dev');
const mergeToStg = require('../frontend/commands/merge-to-stg');
const mergeToMain = require('../frontend/commands/merge-to-main');
const cleanup = require('../frontend/commands/cleanup');
const status = require('../frontend/commands/status');
const sync = require('../frontend/commands/sync');

const program = new Command();

program
  .name('tc-fe')
  .description('Tien Chuyen Frontend - Git Worktree Management')
  .version(packageJson.version);

// Setup command
program
  .command('setup')
  .description('Setup frontend workspace (first time only)')
  .option('-r, --repo <url>', 'Git repository URL')
  .action(setup);

// Create feature command
program
  .command('feature <name>')
  .description('Create a new feature branch and worktree')
  .option('-b, --backend-port <number>', 'Backend port', parseInt)
  .action(createFeature);

// Push feature command
program
  .command('push <name>')
  .description('Push feature to GitHub')
  .action(pushFeature);

// Merge commands
program
  .command('merge-dev <name>')
  .description('Merge feature to dev branch')
  .action(mergeToDev);

program
  .command('merge-stg')
  .description('Merge dev to staging branch')
  .action(mergeToStg);

program
  .command('merge-main')
  .description('Merge staging to main branch')
  .action(mergeToMain);

// Cleanup command
program
  .command('cleanup <name>')
  .description('Delete feature worktree')
  .action(cleanup);

// Status command
program
  .command('status')
  .alias('st')
  .description('Show workspace status')
  .action(status);

// Sync command
program
  .command('sync')
  .description('Sync all worktrees with remote')
  .action(sync);

// List worktrees
program
  .command('list')
  .alias('ls')
  .description('List all worktrees')
  .action(async () => {
    const Utils = require('../shared/utils');
    const GitHelper = require('../shared/git');
    const Logger = require('../shared/logger');
    
    const workspacePath = Utils.getWorkspacePath('fe');
    const gitHelper = new GitHelper(workspacePath);
    
    try {
      const worktrees = await gitHelper.listWorktrees();
      
      Logger.header('📋 Frontend Worktrees');
      worktrees.forEach(wt => {
        const icon = wt.branch ? (wt.branch.startsWith('feature') ? '🌿' : '📱') : '📁';
        console.log(`  ${icon} ${chalk.cyan(wt.branch || 'detached')} ${chalk.gray('→')} ${wt.path}`);
      });
    } catch (error) {
      Logger.error('Failed to list worktrees');
      Logger.error(error.message);
    }
  });

// Show changelog
program
  .command('changelog')
  .alias('log')
  .description('Show development changelog')
  .action(async () => {
    const path = require('path');
    const fs = require('fs-extra');
    const Utils = require('../shared/utils');
    const Logger = require('../shared/logger');
    
    const workspacePath = Utils.getWorkspacePath('fe');
    const changelogPath = path.join(workspacePath, 'dev', 'CHANGELOG.md');
    
    if (await fs.pathExists(changelogPath)) {
      const content = await fs.readFile(changelogPath, 'utf-8');
      console.log(content);
    } else {
      Logger.warning('CHANGELOG.md not found');
      Logger.info('Run tc-fe feature <name> to create your first feature');
    }
  });

// Stats command
program
  .command('stats')
  .description('Show changelog statistics')
  .action(async () => {
    const Utils = require('../shared/utils');
    const Changelog = require('../shared/changelog');
    const Logger = require('../shared/logger');
    const chalk = require('chalk');
    
    const workspacePath = Utils.getWorkspacePath('fe');
    const changelog = new Changelog(workspacePath);
    
    try {
      const stats = await changelog.getStats();
      
      Logger.header('📊 Frontend Statistics');
      console.log(`  Total Features: ${chalk.cyan(stats.total)}`);
      console.log(`  Merged: ${chalk.green(stats.merged)}`);
      console.log(`  In Progress: ${chalk.yellow(stats.inProgress)}`);
      
      if (stats.total > 0) {
        const mergeRate = ((stats.merged / stats.total) * 100).toFixed(1);
        console.log(`  Merge Rate: ${chalk.blue(mergeRate + '%')}`);
      }
    } catch (error) {
      Logger.warning('Could not load statistics');
      Logger.info('Create features first with: tc-fe feature <name>');
    }
  });

program.parse();