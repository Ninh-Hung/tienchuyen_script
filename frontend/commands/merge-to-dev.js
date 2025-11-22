const path = require('path');
const fs = require('fs-extra');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Changelog = require('../../shared/changelog');
const Logger = require('../../shared/logger');

async function mergeToDev(featureName) {
  const workspacePath = Utils.getWorkspacePath('fe');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-fe setup');
    process.exit(1);
  }

  Logger.header(`🔀 Merging feature/${featureName} → dev`);

  const merger = await Utils.getGitUser();
  Logger.info(`Merged by: ${merger}`);

  const gitHelper = new GitHelper(workspacePath);

  // Update dev branch
  const updateSpinner = Logger.spinner('Updating dev branch...');
  try {
    const git = gitHelper.getGit('dev');
    await git.pull('origin', 'dev');
    updateSpinner.succeed('Dev branch updated');
  } catch (error) {
    updateSpinner.fail('Failed to update dev branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Fetch feature branch
  const fetchSpinner = Logger.spinner('Fetching feature branch...');
  try {
    const git = gitHelper.getGit('dev');
    await git.fetch('origin', `feature/${featureName}`);
    fetchSpinner.succeed('Feature branch fetched');
  } catch (error) {
    fetchSpinner.fail('Failed to fetch feature branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Show what will be merged
  Logger.info('Changes to be merged:');
  try {
    const git = gitHelper.getGit('dev');
    const log = await git.log({
      from: 'HEAD',
      to: `origin/feature/${featureName}`
    });
    
    log.all.slice(0, 5).forEach(commit => {
      console.log(`  • ${commit.message} (${commit.author_name})`);
    });
    
    if (log.all.length > 5) {
      console.log(`  ... and ${log.all.length - 5} more commits`);
    }
  } catch (error) {
    // Ignore if can't show log
  }
  
  Logger.divider();

  // Confirm merge
  const response = await prompt({
    type: 'confirm',
    name: 'confirm',
    message: 'Proceed with merge?',
    initial: true
  });

  if (!response.confirm) {
    Logger.warning('Merge cancelled');
    process.exit(0);
  }

  // Merge
  const mergeSpinner = Logger.spinner('Merging...');
  try {
    const git = gitHelper.getGit('dev');
    await git.merge([
      `origin/feature/${featureName}`,
      '--no-ff',
      '-m',
      `Merge feature/${featureName} into dev`
    ]);
    mergeSpinner.succeed('Merge successful');
  } catch (error) {
    mergeSpinner.fail('Merge conflict detected!');
    Logger.error('Please resolve conflicts manually:');
    console.log(`  cd ${path.join(workspacePath, 'dev')}`);
    console.log(`  git status`);
    console.log(`  # Resolve conflicts`);
    console.log(`  git add .`);
    console.log(`  git commit`);
    console.log(`  git push origin dev`);
    process.exit(1);
  }

  // Update CHANGELOG
  const logSpinner = Logger.spinner('Updating CHANGELOG...');
  try {
    const changelog = new Changelog(workspacePath);
    await changelog.logFeatureMerged(featureName, merger);
    
    // Amend the merge commit to include CHANGELOG
    const git = gitHelper.getGit('dev');
    await git.add('CHANGELOG.md');
    await git.commit('', ['--amend', '--no-edit']);
    
    logSpinner.succeed('CHANGELOG updated');
  } catch (error) {
    logSpinner.warn('Failed to update CHANGELOG');
  }

  // Push to remote
  const pushSpinner = Logger.spinner('Pushing to GitHub...');
  try {
    const git = gitHelper.getGit('dev');
    await git.push('origin', 'dev');
    pushSpinner.succeed('Pushed to GitHub');
  } catch (error) {
    pushSpinner.fail('Failed to push');
    Logger.error(error.message);
    process.exit(1);
  }

  // Update API_CONFIG.md
  const apiConfigFile = path.join(workspacePath, 'API_CONFIG.md');
  if (fs.existsSync(apiConfigFile)) {
    let apiConfigContent = await fs.readFile(apiConfigFile, 'utf-8');
    apiConfigContent = apiConfigContent.replace(
      new RegExp(`\\| ${featureName} \\| ([^|]*) \\| ([^|]*) \\| Active \\|`),
      `| ${featureName} | $1 | $2 | ✅ Merged |`
    );
    await fs.writeFile(apiConfigFile, apiConfigContent);
  }

  Logger.divider();
  Logger.box(
    `✅ Feature merged to dev!

🧪 Test on dev environment:
  cd ${path.join(workspacePath, 'dev')}
  npm start`,
    { borderColor: 'green' }
  );

  // Ask to cleanup
  const cleanupResponse = await prompt({
    type: 'confirm',
    name: 'cleanup',
    message: 'Delete feature worktree?',
    initial: false
  });

  if (cleanupResponse.cleanup) {
    const cleanup = require('./cleanup');
    await cleanup(featureName);
  }
}

module.exports = mergeToDev;