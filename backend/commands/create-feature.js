const path = require('path');
const fs = require('fs-extra');
const { execSync } = require('child_process');
const { prompt } = require('enquirer');
const Utils = require('../../shared/utils');
const GitHelper = require('../../shared/git');
const Changelog = require('../../shared/changelog');
const Logger = require('../../shared/logger');

async function createFeature(featureName, options) {
  const workspacePath = Utils.getWorkspacePath('be');
  
  if (!fs.existsSync(workspacePath)) {
    Logger.error('Workspace not found. Run: tc-be setup');
    process.exit(1);
  }

  Logger.header(`🌿 Creating Backend Feature: ${featureName}`);

  // Get port
  let port = options.port;
  if (!port) {
    port = Utils.getNextPort(workspacePath);
    const response = await prompt({
      type: 'confirm',
      name: 'useDefaultPort',
      message: `Use port ${port}?`,
      initial: true
    });
    
    if (!response.useDefaultPort) {
      const portResponse = await prompt({
        type: 'input',
        name: 'port',
        message: 'Enter port number:',
        initial: port
      });
      port = parseInt(portResponse.port);
    }
  }

  // Check if port is available
  const portAvailable = await Utils.isPortAvailable(port);
  if (!portAvailable) {
    Logger.warning(`Port ${port} is in use!`);
    const response = await prompt({
      type: 'confirm',
      name: 'continue',
      message: 'Continue anyway?',
      initial: false
    });
    if (!response.continue) {
      process.exit(0);
    }
  }

  const developer = await Utils.getGitUser();
  const gitHelper = new GitHelper(workspacePath);

  Logger.info(`Developer: ${developer}`);
  Logger.info(`Port: ${port}`);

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
PORT=${port}
NODE_ENV=development
`;
  await fs.writeFile(path.join(featureWorktreePath, '.env.local'), envContent);

  // Create dev script (cross-platform)
  const devScriptContent = `#!/usr/bin/env node
console.log('━'.repeat(50));
console.log('🚀 Backend Feature: ${featureName}');
console.log('🔌 Port: ${port}');
console.log('👤 Developer: ${developer}');
console.log('━'.repeat(50));

const { spawn } = require('child_process');
const proc = spawn('npx', ['wrangler', 'dev', '--port', '${port}'], {
  stdio: 'inherit',
  shell: true
});

proc.on('error', (err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
`;
  const devScriptPath = path.join(featureWorktreePath, 'dev.js');
  await fs.writeFile(devScriptPath, devScriptContent);
  
  // Make executable on Unix
  if (process.platform !== 'win32') {
    await fs.chmod(devScriptPath, '755');
  }

  // Log to CHANGELOG
  const logSpinner = Logger.spinner('Logging to CHANGELOG...');
  try {
    const changelog = new Changelog(workspacePath);
    await changelog.logFeatureCreated(featureName, developer);
    
    // Commit CHANGELOG
    const git = gitHelper.getGit('dev');
    await git.add('CHANGELOG.md');
    await git.commit(`chore: log feature/${featureName} created by ${developer}`);
    await git.push('origin', 'dev');
    
    logSpinner.succeed('Logged to CHANGELOG.md');
  } catch (error) {
    logSpinner.warn('Failed to log to CHANGELOG');
  }

  // Update PORTS.md
  const portsFile = path.join(workspacePath, 'PORTS.md');
  if (fs.existsSync(portsFile)) {
    let portsContent = await fs.readFile(portsFile, 'utf-8');
    const timestamp = Utils.getTimestamp();
    const newRow = `| ${featureName} | ${port} | ${developer} | Active | ${timestamp} |`;
    portsContent = portsContent.replace(
      /(\|---------|------|-----------|--------|---------|)\n/,
      `$1\n${newRow}\n`
    );
    portsContent = portsContent.replace(
      /Next Available Port: \d+/,
      `Next Available Port: ${port + 1}`
    );
    await fs.writeFile(portsFile, portsContent);
  }

  Logger.divider();
  Logger.box(
    `✅ Backend feature created!

📂 Location: ${featureWorktreePath}
🔌 Port: ${port}
📝 Logged to: dev/CHANGELOG.md

🚀 Start development:
  cd ${featureWorktreePath}
  node dev.js

💻 Or open in VSCode:
  code ${featureWorktreePath}`,
    { borderColor: 'green' }
  );
}

module.exports = createFeature;