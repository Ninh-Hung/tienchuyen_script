const path = require('path');
const fs = require('fs-extra');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Logger = require('../../shared/logger');

async function mergeToMain() {
  const workspacePath = Utils.getWorkspacePath('fe');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-fe setup');
    process.exit(1);
  }

  Logger.header('🔀 Merging stg → main (PRODUCTION)');
  Logger.warning('⚠️  This will update production!');
  console.log('');

  // First confirmation
  const testResponse = await prompt({
    type: 'confirm',
    name: 'tested',
    message: 'Have you tested on staging?',
    initial: false
  });

  if (!testResponse.tested) {
    Logger.warning('Cancelled. Please test on staging first.');
    process.exit(0);
  }

  const merger = await Utils.getGitUser();
  const gitHelper = new GitHelper(workspacePath);

  // Check if stg is clean
  const stgSpinner = Logger.spinner('Checking stg branch...');
  try {
    const git = gitHelper.getGit('stg');
    const status = await git.status();
    
    if (!status.isClean()) {
      stgSpinner.fail('Stg branch has uncommitted changes');
      Logger.error('Please commit or stash changes in stg branch first');
      process.exit(1);
    }
    
    stgSpinner.succeed('Stg branch is clean');
  } catch (error) {
    stgSpinner.fail('Failed to check stg branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Update main branch
  const updateSpinner = Logger.spinner('Updating main branch...');
  try {
    const git = gitHelper.getGit('main');
    await git.pull('origin', 'main');
    updateSpinner.succeed('Main branch updated');
  } catch (error) {
    updateSpinner.fail('Failed to update main branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Fetch stg
  const fetchSpinner = Logger.spinner('Fetching stg branch...');
  try {
    const git = gitHelper.getGit('main');
    await git.fetch('origin', 'stg');
    fetchSpinner.succeed('Stg branch fetched');
  } catch (error) {
    fetchSpinner.fail('Failed to fetch stg branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Show what will be merged
  Logger.info('Changes to be merged:');
  try {
    const git = gitHelper.getGit('main');
    const log = await git.log({
      from: 'HEAD',
      to: 'origin/stg'
    });
    
    log.all.slice(0, 15).forEach(commit => {
      console.log(`  • ${commit.message} (${commit.author_name})`);
    });
    
    if (log.all.length > 15) {
      console.log(`  ... and ${log.all.length - 15} more commits`);
    }
  } catch (error) {
    // Ignore if can't show log
  }
  
  Logger.divider();

  // Final confirmation
  const finalResponse = await prompt({
    type: 'input',
    name: 'confirm',
    message: 'Type "DEPLOY" to proceed with production merge:',
    validate: (value) => value === 'DEPLOY' || 'You must type DEPLOY to confirm'
  });

  if (finalResponse.confirm !== 'DEPLOY') {
    Logger.warning('Merge cancelled');
    process.exit(0);
  }

  // Merge
  const mergeSpinner = Logger.spinner('Merging to production...');
  try {
    const git = gitHelper.getGit('main');
    await git.merge([
      'origin/stg',
      '--no-ff',
      '-m',
      'Release: Merge stg into main'
    ]);
    mergeSpinner.succeed('Merge successful');
  } catch (error) {
    mergeSpinner.fail('Merge conflict detected!');
    Logger.error('Please resolve conflicts manually:');
    console.log(`  cd ${path.join(workspacePath, 'main')}`);
    console.log(`  git status`);
    console.log(`  # Resolve conflicts`);
    console.log(`  git add .`);
    console.log(`  git commit`);
    console.log(`  git push origin main`);
    process.exit(1);
  }

  // Ask for release tag
  const tagResponse = await prompt({
    type: 'input',
    name: 'tag',
    message: 'Create release tag? (e.g., v1.0.0, leave empty to skip):',
  });

  if (tagResponse.tag) {
    const tagSpinner = Logger.spinner(`Creating tag ${tagResponse.tag}...`);
    try {
      const git = gitHelper.getGit('main');
      await git.addTag(tagResponse.tag);
      await git.pushTags('origin');
      tagSpinner.succeed(`Tag ${tagResponse.tag} created`);
    } catch (error) {
      tagSpinner.warn('Failed to create tag');
    }
  }

  // Push to remote
  const pushSpinner = Logger.spinner('Pushing to GitHub...');
  try {
    const git = gitHelper.getGit('main');
    await git.push('origin', 'main');
    pushSpinner.succeed('Pushed to GitHub');
  } catch (error) {
    pushSpinner.fail('Failed to push');
    Logger.error(error.message);
    process.exit(1);
  }

  Logger.divider();
  Logger.box(
    `🎉 PRODUCTION DEPLOYED!

🚀 Main branch updated successfully
${tagResponse.tag ? `🏷️  Release tag: ${tagResponse.tag}` : ''}
👤 Deployed by: ${merger}

⚠️  Monitor production for any issues`,
    { borderColor: 'green' }
  );
}

module.exports = mergeToMain;