const path = require('path');
const fs = require('fs-extra');
const { table } = require('table');
const chalk = require('chalk');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Changelog = require('../../shared/changelog');
const Logger = require('../../shared/logger');

async function status() {
  const workspacePath = Utils.getWorkspacePath('fe');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-fe setup');
    process.exit(1);
  }

  Logger.header('📊 Frontend Workspace Status');

  const gitHelper = new GitHelper(workspacePath);
  
  // List worktrees
  Logger.info('Worktrees:');
  const worktrees = await gitHelper.listWorktrees();
  
  const worktreeData = [
    [chalk.bold('Branch'), chalk.bold('Path'), chalk.bold('Status')]
  ];
  
  for (const wt of worktrees) {
    const git = gitHelper.getGit(path.basename(wt.path));
    const status = await git.status();
    const statusText = status.isClean() ? chalk.green('Clean') : chalk.yellow(`${status.files.length} changes`);
    
    worktreeData.push([
      wt.branch || 'detached',
      path.basename(wt.path),
      statusText
    ]);
  }
  
  console.log(table(worktreeData));

  // Show API config
  Logger.divider();
  Logger.info('Backend Connections:');
  
  const apiConfigFile = path.join(workspacePath, 'API_CONFIG.md');
  if (fs.existsSync(apiConfigFile)) {
    const apiConfigContent = await fs.readFile(apiConfigFile, 'utf-8');
    const featureLines = apiConfigContent
      .split('\n')
      .filter(line => line.match(/^\| [a-zA-Z]/))
      .slice(1); // Skip header
    
    if (featureLines.length > 0) {
      const apiData = [
        [chalk.bold('Feature'), chalk.bold('Backend Port'), chalk.bold('Developer'), chalk.bold('Status')]
      ];
      
      featureLines.forEach(line => {
        const parts = line.split('|').map(p => p.trim()).filter(p => p);
        if (parts.length >= 4) {
          const status = parts[3] === 'Active' ? chalk.yellow('🚧 Active') : chalk.green('✅ Merged');
          apiData.push([parts[0], parts[1], parts[2], status]);
        }
      });
      
      console.log(table(apiData));
    } else {
      console.log(chalk.gray('  No features yet'));
    }
  }

  // Show changelog stats
  Logger.divider();
  Logger.info('Statistics:');
  
  try {
    const changelog = new Changelog(workspacePath);
    const stats = await changelog.getStats();
    
    console.log(`  Total Features: ${chalk.cyan(stats.total)}`);
    console.log(`  Merged: ${chalk.green(stats.merged)}`);
    console.log(`  In Progress: ${chalk.yellow(stats.inProgress)}`);
  } catch (error) {
    console.log(chalk.gray('  No changelog data'));
  }
}

module.exports = status;