const path = require('path');
const fs = require('fs-extra');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function pushFeature(featureName) {
  const workspacePath = Utils.getWorkspacePath('fe');
  const featureWorktree = `feature-${featureName}`;
  const featureWorktreePath = path.join(workspacePath, featureWorktree);

  if (!fs.existsSync(featureWorktreePath)) {
    Logger.error('Feature worktree not found!');
    process.exit(1);
  }

  Logger.header(`📤 Pushing Feature: ${featureName}`);

  const gitHelper = new GitHelper(workspacePath);
  const git = gitHelper.getGit(featureWorktree);

  // Check status
  const status = await git.status();
  
  if (status.files.length === 0) {
    Logger.warning('No changes to commit');
    process.exit(0);
  }

  // Show changes
  Logger.info('Changes:');
  status.files.forEach(file => {
    console.log(`  ${file.working_dir === 'M' ? '📝' : '➕'} ${file.path}`);
  });
  Logger.divider();

  // Get commit message
  const response = await prompt({
    type: 'input',
    name: 'message',
    message: 'Commit message:',
    validate: (value) => value.length > 0 || 'Commit message is required'
  });

  // Commit
  const commitSpinner = Logger.spinner('Committing changes...');
  try {
    await git.add('.');
    await git.commit(response.message);
    commitSpinner.succeed('Changes committed');
  } catch (error) {
    commitSpinner.fail('Failed to commit');
    Logger.error(error.message);
    process.exit(1);
  }

  // Push
  const pushSpinner = Logger.spinner('Pushing to GitHub...');
  try {
    await git.push('origin', `feature/${featureName}`, ['--set-upstream']);
    pushSpinner.succeed('Pushed to GitHub');
  } catch (error) {
    pushSpinner.fail('Failed to push');
    Logger.error(error.message);
    process.exit(1);
  }

  Logger.divider();
  const prUrl = `https://github.com/Ninh-Hung/tienchuyenapp/compare/dev...feature/${featureName}`;
  
  Logger.box(
    `✅ Feature pushed to GitHub!

🔗 Create Pull Request:
${prUrl}`,
    { borderColor: 'green' }
  );
}

module.exports = pushFeature;