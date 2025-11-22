const path = require('path');
const fs = require('fs-extra');
const { execSync } = require('child_process');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Changelog = require('../../shared/changelog');
const Logger = require('../../shared/logger');

async function createFeature(featureName, options) {
  const workspacePath = Utils.getWorkspacePath('fe');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-fe setup');
    process.exit(1);
  }

  Logger.header(`🌿 Creating Frontend Feature: ${featureName}`);

  // Get backend port
  let backendPort = options.backendPort;
  if (!backendPort) {
    const response = await prompt({
      type: 'input',
      name: 'backendPort',
      message: 'Backend port (ask backend team):',
      initial: '8790',
      validate: (value) => !isNaN(value) || 'Must be a number'
    });
    backendPort = parseInt(response.backendPort);
  }

  const developer = await Utils.getGitUser();
  const gitHelper = new GitHelper(workspacePath);

  Logger.info(`Developer: ${developer}`);
  Logger.info(`Backend Port: ${backendPort}`);

  // Update dev branch
  const spinner = Logger.spinner('Updating dev branch...');
  try {
    const git = gitHelper.getGit('dev');
    await git.pull('origin', 'dev');
    spinner.succeed('Dev branch updated');
  } catch (error) {
    spinner.fail('Failed to update dev branch');
    Logger.error(error.message);
    process.exit(1);
  }

  // Check if feature already exists
  const featureWorktree = `feature-${featureName}`;
  const featureWorktreePath = path.join(workspacePath, featureWorktree);
  
  if (fs.existsSync(featureWorktreePath)) {
    Logger.error('Feature worktree already exists!');
    process.exit(1);
  }

  // Create worktree
  const createSpinner = Logger.spinner('Creating worktree...');
  try {
    await gitHelper.addWorktree(featureWorktree, `feature/${featureName}`);
    createSpinner.succeed('Worktree created');
  } catch (error) {
    createSpinner.fail('Failed to create worktree');
    Logger.error(error.message);
    process.exit(1);
  }

  // Install dependencies
  const installSpinner = Logger.spinner('Installing dependencies...');
  try {
    execSync('npm install', { cwd: featureWorktreePath, stdio: 'pipe' });
    installSpinner.succeed('Dependencies installed');
  } catch (error) {
    installSpinner.warn('Failed to install dependencies');
  }

  // Create .env.local
  const envContent = `# Feature: ${featureName}
# Developer: ${developer}
API_URL=http://localhost:${backendPort}
FEATURE_NAME=${featureName}
`;
  await fs.writeFile(path.join(featureWorktreePath, '.env.local'), envContent);

  // Create dev.js script
  const devScriptContent = `#!/usr/bin/env node
console.log('━'.repeat(50));
console.log('📱 Frontend Feature: ${featureName}');
console.log('🔗 Backend: http://localhost:${backendPort}');
console.log('👤 Developer: ${developer}');
console.log('━'.repeat(50));

const { spawn } = require('child_process');
const proc = spawn('npx', ['react-native', 'start', '--reset-cache'], {
  stdio: 'inherit',
  shell: true
});

proc.on('error', (err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
`;
  await fs.writeFile(path.join(featureWorktreePath, 'dev.js'), devScriptContent);

  // Create ios.js script
  const iosScriptContent = `#!/usr/bin/env node
console.log('🍎 Starting iOS Simulator...');

const { spawn } = require('child_process');
const proc = spawn('npx', ['react-native', 'run-ios', '--simulator=iPhone 15 Pro'], {
  stdio: 'inherit',
  shell: true
});

proc.on('error', (err) => {
  console.error('Failed to start iOS simulator:', err);
  process.exit(1);
});
`;
  await fs.writeFile(path.join(featureWorktreePath, 'ios.js'), iosScriptContent);

  // Create android.js script
  const androidScriptContent = `#!/usr/bin/env node
console.log('🤖 Starting Android Emulator...');

const { spawn } = require('child_process');
const proc = spawn('npx', ['react-native', 'run-android'], {
  stdio: 'inherit',
  shell: true
});

proc.on('error', (err) => {
  console.error('Failed to start Android emulator:', err);
  process.exit(1);
});
`;
  await fs.writeFile(path.join(featureWorktreePath, 'android.js'), androidScriptContent);

  // Make scripts executable on Unix
  if (process.platform !== 'win32') {
    await fs.chmod(path.join(featureWorktreePath, 'dev.js'), '755');
    await fs.chmod(path.join(featureWorktreePath, 'ios.js'), '755');
    await fs.chmod(path.join(featureWorktreePath, 'android.js'), '755');
  }

  // Log to CHANGELOG
  const logSpinner = Logger.spinner('Logging to CHANGELOG...');
  try {
    const changelog = new Changelog(workspacePath);
    await changelog.logFeatureCreated(featureName, developer, backendPort);
    
    const git = gitHelper.getGit('dev');
    await git.add('CHANGELOG.md');
    await git.commit(`chore: log feature/${featureName} created by ${developer}`);
    await git.push('origin', 'dev');
    
    logSpinner.succeed('Logged to CHANGELOG.md');
  } catch (error) {
    logSpinner.warn('Failed to log to CHANGELOG');
  }

  // Update API_CONFIG.md
  const apiConfigFile = path.join(workspacePath, 'API_CONFIG.md');
  if (!fs.existsSync(apiConfigFile)) {
    const apiConfigContent = `# API Configuration

## Backend URLs

### Production
- URL: https://api.tienchuyen.com

### Staging
- URL: https://stg-api.tienchuyen.com

### Development
- URL: http://localhost:8789

## Features
| Feature | Backend Port | Developer | Status |
|---------|--------------|-----------|--------|

`;
    await fs.writeFile(apiConfigFile, apiConfigContent);
  }

  let apiConfigContent = await fs.readFile(apiConfigFile, 'utf-8');
  const newRow = `| ${featureName} | ${backendPort} | ${developer} | Active |`;
  apiConfigContent = apiConfigContent.replace(
    /(\|---------|--------------|-----------|--------|)\n/,
    `$1\n${newRow}\n`
  );
  await fs.writeFile(apiConfigFile, apiConfigContent);

  Logger.divider();
  Logger.box(
    `✅ Frontend feature created!

📂 Location: ${featureWorktreePath}
🔗 Backend: http://localhost:${backendPort}
📝 Logged to: dev/CHANGELOG.md

🚀 Start development:
  cd ${featureWorktreePath}
  
  Terminal 1 - Metro:
    node dev.js
  
  Terminal 2 - Simulator:
    node ios.js      # iOS
    node android.js  # Android

💻 Or open in VSCode:
  code ${featureWorktreePath}`,
    { borderColor: 'green' }
  );
}

module.exports = createFeature;