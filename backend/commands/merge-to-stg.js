const path = require('path');
const fs = require('fs-extra');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function mergeToStg() {
  const workspacePath = Utils.getWorkspacePath('be');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-be setup');
    process.exit(1);
  }

  Logger.header('🔀 Merging dev → stg');

  const merger = await Utils.getGitUser();
  Logger.info(`Merged by: ${merger}`);

  const gitHelper = new GitHelper(workspacePath);

  // Check if dev is clean
  const devSpinner = Logger.spinner('Checking dev branch...');
  try {
    const git = gitHelper.getGit('dev');
    const status = await git.status();
    
    if (!status.isClean()) {
      devSpinner.fail('Dev branch has uncommitted changes');
      Logger.error('Please commit or stash changes in dev branch first');
      process.exit(1);
    }
    
    devSpinner.succeed('Dev branch is clean');
  } catch (error) {
    devSpinner.fail('Failed to check dev branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Update stg branch
  const updateSpinner = Logger.spinner('Updating stg branch...');
  try {
    const git = gitHelper.getGit('stg');
    await git.pull('origin', 'stg');
    updateSpinner.succeed('Stg branch updated');
  } catch (error) {
    updateSpinner.fail('Failed to update stg branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Fetch dev
  const fetchSpinner = Logger.spinner('Fetching dev branch...');
  try {
    const git = gitHelper.getGit('stg');
    await git.fetch('origin', 'dev');
    fetchSpinner.succeed('Dev branch fetched');
  } catch (error) {
    fetchSpinner.fail('Failed to fetch dev branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Show what will be merged
  Logger.info('Changes to be merged:');
  try {
    const git = gitHelper.getGit('stg');
    const log = await git.log({
      from: 'HEAD',
      to: 'origin/dev'
    });
    
    log.all.slice(0, 10).forEach(commit => {
      console.log(`  • ${commit.message} (${commit.author_name})`);
    });
    
    if (log.all.length > 10) {
      console.log(`  ... and ${log.all.length - 10} more commits`);
    }
  } catch (error) {
    // Ignore if can't show log
  }
  
  Logger.divider();

  // Confirm merge
  const response = await prompt({
    type: 'confirm',
    name: 'confirm',
    message: 'Proceed with merge to staging?',
    initial: true
  });

  if (!response.confirm) {
    Logger.warning('Merge cancelled');
    process.exit(0);
  }

  // Merge
  const mergeSpinner = Logger.spinner('Merging...');
  try {
    const git = gitHelper.getGit('stg');
    await git.merge([
      'origin/dev',
      '--no-ff',
      '-m',
      'Merge dev into stg for testing'
    ]);
    mergeSpinner.succeed('Merge successful');
  } catch (error) {
    mergeSpinner.fail('Merge conflict detected!');
    Logger.error('Please resolve conflicts manually:');
    console.log(`  cd ${path.join(workspacePath, 'stg')}`);
    console.log(`  git status`);
    console.log(`  # Resolve conflicts`);
    console.log(`  git add .`);
    console.log(`  git commit`);
    console.log(`  git push origin stg`);
    process.exit(1);
  }

  // Push to remote
  const pushSpinner = Logger.spinner('Pushing to GitHub...');
  try {
    const git = gitHelper.getGit('stg');
    await git.push('origin', 'stg');
    pushSpinner.succeed('Pushed to GitHub');
  } catch (error) {
    pushSpinner.fail('Failed to push');
    Logger.error(error.message);
    process.exit(1);
  }

  Logger.divider();
  Logger.box(
    `✅ Merged to staging successfully!

🧪 Test on staging environment:
  cd ${path.join(workspacePath, 'stg')}
  npx wrangler dev --port 8788

📝 After testing, run:
  tc-be merge-main`,
    { borderColor: 'green' }
  );
}

module.exports = mergeToStg;