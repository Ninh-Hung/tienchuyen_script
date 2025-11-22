const path = require('path');
const fs = require('fs-extra');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function cleanup(featureName) {
  const workspacePath = Utils.getWorkspacePath('fe');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-fe setup');
    process.exit(1);
  }

  Logger.header(`🧹 Cleaning up feature: ${featureName}`);

  const featureWorktree = `feature-${featureName}`;
  const featureWorktreePath = path.join(workspacePath, featureWorktree);
  const gitHelper = new GitHelper(workspacePath);

  // Check if worktree exists
  if (!fs.existsSync(featureWorktreePath)) {
    Logger.warning('Feature worktree not found');
  } else {
    // Check for uncommitted changes
    const spinner = Logger.spinner('Checking for uncommitted changes...');
    try {
      const git = gitHelper.getGit(featureWorktree);
      const status = await git.status();
      
      if (!status.isClean()) {
        spinner.warn('Worktree has uncommitted changes');
        Logger.warning('Uncommitted files:');
        status.files.forEach(file => {
          console.log(`  • ${file.path}`);
        });
        
        const response = await prompt({
          type: 'confirm',
          name: 'force',
          message: 'Delete anyway? (changes will be lost)',
          initial: false
        });
        
        if (!response.force) {
          Logger.warning('Cleanup cancelled');
          process.exit(0);
        }
      } else {
        spinner.succeed('No uncommitted changes');
      }
    } catch (error) {
      spinner.warn('Could not check status');
    }

    // Remove worktree
    const removeSpinner = Logger.spinner('Removing worktree...');
    try {
      await gitHelper.removeWorktree(featureWorktree);
      removeSpinner.succeed('Worktree removed');
    } catch (error) {
      removeSpinner.fail('Failed to remove worktree');
      Logger.error(error.message);
    }
  }

  // Delete local branch
  const branchSpinner = Logger.spinner('Deleting local branch...');
  try {
    const git = gitHelper.getGit('main');
    const branches = await git.branchLocal();
    
    if (branches.all.includes(`feature/${featureName}`)) {
      await git.deleteLocalBranch(`feature/${featureName}`, true);
      branchSpinner.succeed('Local branch deleted');
    } else {
      branchSpinner.info('Local branch not found');
    }
  } catch (error) {
    branchSpinner.warn('Failed to delete local branch');
  }

  // Ask about remote branch
  const remoteResponse = await prompt({
    type: 'confirm',
    name: 'deleteRemote',
    message: 'Delete remote branch?',
    initial: false
  });

  if (remoteResponse.deleteRemote) {
    const remoteSpinner = Logger.spinner('Deleting remote branch...');
    try {
      const git = gitHelper.getGit('main');
      await git.push('origin', `feature/${featureName}`, ['--delete']);
      remoteSpinner.succeed('Remote branch deleted');
    } catch (error) {
      remoteSpinner.warn('Failed to delete remote branch (may not exist)');
    }
  }

  // Prune worktrees
  const pruneSpinner = Logger.spinner('Pruning worktrees...');
  try {
    await gitHelper.pruneWorktrees();
    pruneSpinner.succeed('Worktrees pruned');
  } catch (error) {
    pruneSpinner.warn('Failed to prune');
  }

  // Update API_CONFIG.md - remove feature
  const apiConfigFile = path.join(workspacePath, 'API_CONFIG.md');
  if (fs.existsSync(apiConfigFile)) {
    let apiConfigContent = await fs.readFile(apiConfigFile, 'utf-8');
    const lines = apiConfigContent.split('\n');
    const filteredLines = lines.filter(line => !line.includes(`| ${featureName} |`));
    await fs.writeFile(apiConfigFile, filteredLines.join('\n'));
  }

  Logger.divider();
  Logger.success('Cleanup complete!');
}

module.exports = cleanup;